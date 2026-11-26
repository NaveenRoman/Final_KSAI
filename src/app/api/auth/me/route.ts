import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { parseSessionToken } from "@/lib/auth-cookie";

export async function GET(req: Request) {
  try {
    // Single source of truth: Better Auth's cryptographic session resolution
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    let u = session?.user as any;

    if (!u) {
      const cookieStore = await cookies();
      const sessionTokenRaw =
        cookieStore.get("better-auth.session_token")?.value ||
        cookieStore.get("sessionToken")?.value;
      if (sessionTokenRaw) {
        const rawToken = parseSessionToken(sessionTokenRaw);
        const dbSession = await db.session.findUnique({
          where: { token: rawToken },
          include: { user: true },
        });
        if (dbSession && new Date() < dbSession.expiresAt) {
          u = dbSession.user;
        }
      }
    }

    if (!u) {
      // Purge any invalid/unsigned/zombie session cookies from client browser
      const response = NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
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

    return NextResponse.json({
      user: {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        country: u.country,
        college: u.college,
        department: u.department,
        currentYear: u.currentYear,
        provider: u.provider,
        googleId: u.googleId,
        emailVerified: u.emailVerified,
      },
    });
  } catch (error) {
    console.error("Auth me error:", error);

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}