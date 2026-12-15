import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { calculateLevelFromLifetimeXp } from "@/lib/xp-config";

export async function GET() {
  try {
    // Single source of truth: Better Auth's cryptographic session resolution
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    const u = session?.user as any;

    if (!u) {
      // Purge any invalid/unsigned/zombie session cookies from client browser
      const response = NextResponse.json(
        { error: "Not authenticated" },
        { status: 401, headers: { "Cache-Control": "private, no-store" } }
      );

      const staleCookieNames = [
        "better-auth.session_token",
        "__Secure-better-auth.session_token",
        "better-auth.session-token",
        "__Secure-better-auth.session-token",
        "better-auth.session_data",
        "sessionToken",
        "session_token",
        "ksai_session",
      ];

      for (const name of staleCookieNames) {
        response.cookies.set(name, "", {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          expires: new Date(0),
          maxAge: 0,
          path: "/",
        });
      }

      return response;
    }

    const dbUser = await db.user.findUnique({
      where: { id: u.id },
      select: {
        phone: true,
        image: true,
        xp: true,
        level: true,
        college: true,
        department: true,
        currentYear: true,
        country: true,
        role: true,
        name: true,
      },
    });

    const lifetimeXp = dbUser?.xp ?? 0;
    const levelInfo = calculateLevelFromLifetimeXp(lifetimeXp);

    return NextResponse.json(
      {
        user: {
          id: u.id,
          name: dbUser?.name ?? u.name,
          email: u.email,
          role: dbUser?.role ?? u.role,
          country: dbUser?.country ?? u.country,
          college: dbUser?.college ?? u.college,
          department: dbUser?.department ?? u.department,
          currentYear: dbUser?.currentYear ?? u.currentYear,
          phone: dbUser?.phone ?? u.phone ?? "",
          image: dbUser?.image ?? u.image ?? null,
          xp: lifetimeXp,
          level: levelInfo.level,
          levelProgressXp: levelInfo.levelProgressXp,
          targetXp: levelInfo.targetXp,
          provider: u.provider,
          googleId: u.googleId,
          emailVerified: u.emailVerified,
        },
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Auth me error:", error);

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500, headers: { "Cache-Control": "private, no-store" } }
    );
  }
}