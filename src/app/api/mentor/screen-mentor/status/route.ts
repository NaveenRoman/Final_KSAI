import { NextRequest, NextResponse } from "next/server";
import { verifyScreenMentorAccess, isScreenMentorGloballyEnabled } from "@/lib/mentor/screen-mentor-guard";

export const dynamic = "force-dynamic";

/**
 * GET /api/mentor/screen-mentor/status
 * Returns current feature status, phase, and tester authorization for the requesting user.
 */
export async function GET(req: NextRequest) {
  try {
    const gateResult = await verifyScreenMentorAccess(req);

    return NextResponse.json({
      success: true,
      globallyEnabled: isScreenMentorGloballyEnabled(),
      allowed: gateResult.allowed,
      reason: gateResult.reason || null,
      message: gateResult.message || null,
      phase: "2.4",
      userRole: gateResult.user?.role || null,
      userName: gateResult.user?.name || null,
      user: gateResult.user
        ? {
            id: gateResult.user.id,
            name: gateResult.user.name,
            email: gateResult.user.email,
            role: gateResult.user.role,
          }
        : null,
      features: {
        screenCapture: true, // Phase 2.1
        ideRecognition: true, // Phase 2.2
        aiVisionEngine: true, // Phase 2.3
        voiceIntegration: true, // Phase 2.4
        errorDetection: true, // Phase 2.5
        interactiveTeaching: true, // Phase 2.5
        visualOverlays: true, // Phase 2.5
      },
    });
  } catch (error: any) {
    console.error("[ScreenMentor Status API Error]:", error);
    return NextResponse.json(
      {
        success: false,
        error: "INTERNAL_ERROR",
        message: "Failed to verify Screen Mentor access status.",
      },
      { status: 500 }
    );
  }
}
