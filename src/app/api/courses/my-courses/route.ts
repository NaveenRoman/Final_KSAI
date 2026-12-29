import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { parseSessionToken } from "@/lib/auth-cookie";
import { getUserActiveSubscription } from "@/lib/subscription-service";
import { FREE_COURSE_TEST_MODE } from "@/lib/course-config";
import { normalizeUserRole } from "@/lib/roles";
import { isDemoAccountDisabled } from "@/lib/demo-accounts";
import { isActiveDemoQaUserRecord } from "@/lib/demo-entitlement";

export const dynamic = "force-dynamic";

function normalizeSlug(slugOrId: string): string {
  const s = (slugOrId || "").toLowerCase().trim();
  if (s.includes("python")) return "python";
  if (s.includes("java")) return "java";
  if (s === "c" || s.startsWith("c_") || s.startsWith("c-")) return "c";
  if (s.includes("cpp") || s.includes("c++")) return "cpp";
  return s;
}

export async function GET(req: Request) {
  try {
    // 1. Authenticate user strictly from server session
    const sessionData = await auth.api.getSession({
      headers: await headers().catch(() => req.headers),
    });
    let user = sessionData?.user ?? null;

    if (!user) {
      const cookieStore = await cookies();
      const sessionTokenRaw =
        cookieStore.get("better-auth.session_token")?.value ||
        cookieStore.get("__Secure-better-auth.session_token")?.value ||
        cookieStore.get("better-auth.session-token")?.value ||
        cookieStore.get("sessionToken")?.value;

      if (sessionTokenRaw) {
        const rawToken = parseSessionToken(sessionTokenRaw);
        const dbSession = await db.session.findUnique({
          where: { token: rawToken },
          include: { user: true },
        });
        if (dbSession && new Date() < dbSession.expiresAt) {
          user = dbSession.user;
        }
      }
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Not authenticated", enrollments: [] },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    // Prevent parameter spoofing: if client supplied email query param, verify it matches
    const { searchParams } = new URL(req.url);
    const requestedEmail = searchParams.get("email");
    if (requestedEmail && user.email && requestedEmail.toLowerCase().trim() !== user.email.toLowerCase().trim()) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Cannot access courses of another user.", enrollments: [] },
        { status: 403, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    // Parallelize user role lookup, active subscription, and enrollments (eliminates N+1 checkCourseAccess queries)
    const [dbUser, activeSub, enrollments] = await Promise.all([
      db.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          role: true,
          email: true,
          provider: true,
          emailVerified: true,
          collegeId: true,
          departmentId: true,
        },
      }),
      getUserActiveSubscription(user.id),
      db.enrollment.findMany({
        where: { userId: user.id },
        include: { course: true },
        orderBy: { createdAt: "desc" },
      }),
    ]);

    if (!dbUser || isDemoAccountDisabled(dbUser)) {
      return NextResponse.json(
        { success: false, error: "Not authenticated", enrollments: [] },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      );
    }

    const isAdmin = normalizeUserRole(dbUser.role) === "SUPER_ADMIN";
    const isDemoQa = !isAdmin && (await isActiveDemoQaUserRecord(dbUser));

    // Resolve BASIC 1-month subject/course scope ONCE instead of per enrollment
    let trustedSubject: string | null = null;
    let trustedCourseIds: string[] = [];

    if (!isAdmin && !isDemoQa && !FREE_COURSE_TEST_MODE && activeSub && activeSub.plan !== "PRO" && activeSub.durationMonths !== 4) {
      if (activeSub.orderId || activeSub.paymentId) {
        const paymentOrder = await db.paymentOrder.findFirst({
          where: {
            OR: [
              ...(activeSub.orderId ? [{ orderId: activeSub.orderId }] : []),
              ...(activeSub.paymentId ? [{ paymentId: activeSub.paymentId }] : []),
            ],
          },
          select: { metadata: true },
        });
        if (paymentOrder?.metadata) {
          try {
            const meta = JSON.parse(paymentOrder.metadata);
            if (meta.subject) trustedSubject = normalizeSlug(meta.subject);
            if (Array.isArray(meta.courseIds)) trustedCourseIds = meta.courseIds;
          } catch {}
        }
      }

      if (!trustedSubject && trustedCourseIds.length === 0) {
        const actLog = await db.activityLog.findFirst({
          where: {
            userId: user.id,
            actionType: "SUBSCRIPTION_ACTIVATED",
            metadata: { contains: activeSub.id },
          },
          orderBy: { createdAt: "desc" },
          select: { metadata: true },
        });
        if (actLog?.metadata) {
          try {
            const meta = JSON.parse(actLog.metadata);
            if (meta.subject) trustedSubject = normalizeSlug(meta.subject);
            if (Array.isArray(meta.enrolledCourseIds)) trustedCourseIds = meta.enrolledCourseIds;
          } catch {}
        }
      }
    }

    const enrichedEnrollments = enrollments.map((enr) => {
      let hasCourseAccess = false;
      let accessReason: string | null = null;

      if (isAdmin || isDemoQa || FREE_COURSE_TEST_MODE || enr.paidAmount > 0) {
        hasCourseAccess = true;
      } else if (!activeSub) {
        hasCourseAccess = false;
        accessReason = "SUBSCRIPTION_EXPIRED";
      } else if (activeSub.plan === "PRO" || activeSub.durationMonths === 4) {
        hasCourseAccess = true;
      } else if (trustedCourseIds.length > 0) {
        hasCourseAccess = trustedCourseIds.includes(enr.course.id);
        if (!hasCourseAccess) accessReason = "SUBJECT_NOT_INCLUDED";
      } else if (trustedSubject) {
        hasCourseAccess = normalizeSlug(enr.course.language || enr.course.id) === trustedSubject;
        if (!hasCourseAccess) accessReason = "SUBJECT_NOT_INCLUDED";
      } else if (activeSub.paymentId && enr.paymentId !== activeSub.paymentId) {
        hasCourseAccess = false;
        accessReason = "SUBJECT_NOT_INCLUDED";
      } else {
        hasCourseAccess = true;
      }

      return {
        ...enr,
        hasCourseAccess,
        accessReason,
        isDemoQa,
        isSubscriptionActive: isDemoQa || !!activeSub,
        daysRemaining: isDemoQa ? 9999 : activeSub?.daysRemaining ?? 0,
        subscriptionStatus: isDemoQa ? "DEMO_QA" : activeSub ? "ACTIVE" : "EXPIRED",
        planTier: isDemoQa ? "PRO" : activeSub?.plan ?? null,
      };
    });

    return NextResponse.json(
      {
        success: true,
        isDemoQa,
        allCoursesUnlocked: isAdmin || isDemoQa || FREE_COURSE_TEST_MODE,
        enrollments: enrichedEnrollments,
        subscription: isDemoQa
          ? {
              plan: "PRO",
              status: "DEMO_QA",
              durationMonths: 0,
              daysRemaining: 9999,
              endDate: null,
            }
          : activeSub
          ? {
              plan: activeSub.plan,
              status: activeSub.status,
              durationMonths: activeSub.durationMonths,
              daysRemaining: activeSub.daysRemaining,
              endDate: activeSub.endDate,
            }
          : null,
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("My Courses API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch enrolled courses." },
      { status: 500 }
    );
  }
}
