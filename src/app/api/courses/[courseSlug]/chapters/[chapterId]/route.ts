import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { parseSessionToken } from "@/lib/auth-cookie";
import { getAuthoritativeProgression } from "@/lib/progression";
import { getChapterUnlockStatus } from "@/lib/adaptive/unlock-service";
import { loadChapterMarkdown } from "@/lib/course-content-loader";
import { getCachedCurriculum } from "@/lib/curriculum-cache";
import { isActiveDemoQaUser } from "@/lib/demo-entitlement";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ courseSlug: string; chapterId: string }> }
) {
  try {
    const { courseSlug, chapterId } = await params;
    
    // 1. Primary check: Resolve user via Better Auth session API
    const sessionData = await auth.api.getSession({ headers: req.headers });
    let user = sessionData?.user ?? null;

    // 2. Fallback check: Resolve user via cookie session token lookup in DB
    if (!user) {
      const cookieStore = await cookies();
      const sessionToken =
        cookieStore.get("better-auth.session_token")?.value ||
        cookieStore.get("sessionToken")?.value;

      if (sessionToken) {
        const rawToken = parseSessionToken(sessionToken);
        const session = await db.session.findUnique({
          where: { token: rawToken },
          include: { user: true },
        });
        if (session && new Date() < session.expiresAt) {
          user = session.user;
        }
      }
    }

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Find course and its chapters using in-memory curriculum cache
    let course = await getCachedCurriculum(
      `course_with_chapters_${courseSlug.toLowerCase()}`,
      async () => {
        return db.course.findFirst({
          where: { language: courseSlug.toLowerCase() },
          include: {
            chapters: {
              orderBy: { orderNumber: "asc" },
            },
          },
        });
      },
      60000
    );

    if (!course) {
      // Trigger course re-seeding via internal API endpoint if missing
      try {
        const reqUrl = new URL(req.url);
        await fetch(`${reqUrl.origin}/api/courses`, { cache: "no-store" });
        course = await db.course.findFirst({
          where: { language: courseSlug.toLowerCase() },
          include: {
            chapters: {
              orderBy: { orderNumber: "asc" },
            },
          },
        });
      } catch (e) {
        console.error("Auto-seed trigger error:", e);
      }
    }

    if (!course) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    // Chapters from course
    const chapters = course.chapters || [];

    const cleanChapterId = chapterId.replace(/\/+$/, "").trim();
    const parsed = parseInt(cleanChapterId.replace(/[^0-9]/g, ""), 10);
    const orderNum = isNaN(parsed) ? 0 : parsed;
    const currentChapter =
      chapters.find(
        (c: { orderNumber: number; id: string }) =>
          c.orderNumber === orderNum ||
          c.id === cleanChapterId ||
          c.id === chapterId
      ) || chapters[0];

    if (!currentChapter) {
      return NextResponse.json({ error: "Chapter not found" }, { status: 404 });
    }

    // Parallelize enrollment check, demo QA check, progresses lookup, and unlock verification
    const [enrollment, isDemoQa, progresses, unlockStatus] = await Promise.all([
      db.enrollment.findFirst({
        where: {
          userId: user.id,
          courseId: course.id,
        },
      }),
      isActiveDemoQaUser(user.id),
      db.chapterProgress.findMany({
        where: {
          userId: user.id,
          chapterId: { in: chapters.map((c: { id: string }) => c.id) },
        },
      }),
      getChapterUnlockStatus({
        userId: user.id,
        courseSlug,
        chapterOrderOrId: currentChapter.orderNumber,
      }),
    ]);

    const hasCourseEntitlement = Boolean(enrollment) || isDemoQa;

    if (!unlockStatus.isUnlocked) {
      return NextResponse.json(
        {
          success: false,
          locked: true,
          isUnlocked: false,
          lockReason: unlockStatus.lockReason,
          chapterTitle: currentChapter.title,
          orderNumber: currentChapter.orderNumber,
          previousChapter: unlockStatus.previousChapter,
          requirements: unlockStatus.requirements,
          quizStatus: unlockStatus.quizStatus,
          message:
            unlockStatus.lockReason === "SUBSCRIPTION_EXPIRED"
              ? "Your subscription has expired. Please renew your plan to continue learning."
              : unlockStatus.lockReason === "SUBJECT_NOT_INCLUDED"
              ? `Your current subscription does not cover ${course.title}. Upgrade your plan to access all courses.`
              : unlockStatus.lockReason === "ENROLLMENT_REQUIRED"
              ? `Enrollment in ${course.title} is required.`
              : unlockStatus.previousChapter
              ? `Chapter ${currentChapter.orderNumber} is locked. Complete Chapter ${unlockStatus.previousChapter.orderNumber} and pass its required assessment to continue.`
              : `Chapter ${currentChapter.orderNumber} is locked. Complete previous chapter requirements first.`,
          courseTitle: course.title,
          courseSlug: course.language || courseSlug,
          courseId: course.id,
          isEnrolled: hasCourseEntitlement,
          isDemoQa,
          userEmail: user.email,
          chapters: chapters.map((c: { id: string; title: string; orderNumber: number }) => ({
            id: c.id,
            title: c.title,
            orderNumber: c.orderNumber,
          })),
          progresses: progresses.map((p: { chapterId: string; isCompleted: boolean; quizScore: number }) => ({
            chapterId: p.chapterId,
            isCompleted: p.isCompleted,
            quizScore: p.quizScore,
          })),
        },
        { status: 403 }
      );
    }

    // Extract raw markdown explanation using authoritative loader
    const notesContent = loadChapterMarkdown(
      courseSlug,
      currentChapter.orderNumber,
      currentChapter.explanation
    );

    // Metadata defaults
    const estimatedTime = currentChapter.orderNumber === 0 ? "15 mins" : "30 mins";
    const difficulty = currentChapter.orderNumber === 0 ? "Beginner" : "Intermediate";

    // Authoritative progression computation
    const progressionData = await getAuthoritativeProgression(
      user.id,
      courseSlug,
      currentChapter.orderNumber
    );

    // Extract quiz questions if configured directly on the chapter
    let quizQuestions: any[] = [];
    if (currentChapter.quizData && currentChapter.quizData !== "[]") {
      try {
        quizQuestions = JSON.parse(currentChapter.quizData);
      } catch {}
    }

    return NextResponse.json({
      success: true,
      courseTitle: course.title,
      courseSlug: course.language || courseSlug,
      courseId: course.id,
      coursePrice: course.price,
      isEnrolled: hasCourseEntitlement,
      isDemoQa,
      userEmail: user.email,
      hasQuiz: quizQuestions.length > 0,
      quizQuestions,
      currentChapter: {
        id: currentChapter.id,
        title: currentChapter.title,
        orderNumber: currentChapter.orderNumber,
        content: notesContent,
        estimatedTime,
        difficulty,
      },
      chapter: {
        id: currentChapter.id,
        title: currentChapter.title,
        orderNumber: currentChapter.orderNumber,
        content: notesContent,
        estimatedTime,
        difficulty,
      },
      course: {
        id: course.id,
        title: course.title,
        price: course.price,
      },
      chapters: chapters.map((c: { id: string; title: string; orderNumber: number }) => ({
        id: c.id,
        title: c.title,
        orderNumber: c.orderNumber,
      })),
      progresses: progresses.map((p: { chapterId: string; isCompleted: boolean; quizScore: number }) => ({
        chapterId: p.chapterId,
        isCompleted: p.isCompleted,
        quizScore: p.quizScore,
      })),
      progression: progressionData,
      requirements: unlockStatus.requirements,
      isChapterCompleted: unlockStatus.isCompleted,
      chapterRecapCompleted: unlockStatus.requirements.chapterRecapCompleted,
    });
  } catch (error) {
    console.error("GET Chapter Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
