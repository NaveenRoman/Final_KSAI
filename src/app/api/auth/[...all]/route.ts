import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

const handler = toNextJsHandler(auth);

function isDirectEmailSignInPath(urlStr: string): boolean {
  try {
    const pathname = new URL(urlStr).pathname.replace(/\/+$/, "").toLowerCase();
    return pathname.endsWith("/sign-in/email");
  } catch {
    return urlStr.toLowerCase().includes("/sign-in/email");
  }
}

export const GET = handler.GET;

export async function POST(req: Request) {
  // Security safeguard: Prevent bypassing login rate limiting via Better Auth's direct catch-all endpoint.
  // Normal logins use POST /api/auth/login, which calls auth.api.signInEmail in-process after rate limiting.
  if (isDirectEmailSignInPath(req.url)) {
    return NextResponse.json(
      { error: "Direct sign-in via this endpoint is disabled. Please use /api/auth/login." },
      { status: 403 }
    );
  }
  return handler.POST(req);
}
