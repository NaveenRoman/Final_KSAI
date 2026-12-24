import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { parseSessionToken } from "@/lib/auth-cookie";
import { db } from "@/lib/db";
import { callGeminiWithResilience, logAiTelemetry } from "@/lib/ai/gemini-client";
import { GEMINI_FALLBACK_MODELS, GEMINI_LITE_MODEL } from "@/lib/ai/gemini-config";
import {
  buildDictatorGenerationPrompt,
  getDefaultFileNameForLanguage,
  normalizeAndValidateDictatorPlan,
  parseDictatorAiJson,
  resolveDictatorMode,
} from "@/lib/ai/dictator-modes";
import { getChallengeById } from "@/lib/challenges/challenge-bank";
import { buildChallengeDictatorPlan } from "@/lib/challenges/challenge-dictator-builder";

export async function POST(request: Request) {
  const startTime = Date.now();
  let studentId = "anonymous";
  let isGuest = true;
  let telemetryLogged = false;

  try {
    const body = await request.json();
    const project = String(
      body.project || body.topic || body.task || body.requestedProgram || ""
    ).trim();
    const language = String(body.language || "java").trim().toLowerCase();

    if (!project) {
      return NextResponse.json(
        {
          success: false,
          message: "Project or topic description is required.",
        },
        { status: 400 }
      );
    }

    // Track whether the caller explicitly selected difficulty/level so DB defaults never override user choices
    const hasExplicitCategory = Boolean(
      (typeof body.studentCategory === "string" && body.studentCategory.trim()) ||
      (typeof body.learningGroup === "string" && body.learningGroup.trim()) ||
      (typeof body.category === "string" && body.category.trim())
    );
    const hasExplicitPracticeLevel = Boolean(
      body.practiceLevel !== undefined &&
      body.practiceLevel !== null &&
      String(body.practiceLevel).trim() !== ""
    );

    // 0. Authoritative Programming Challenge Check (explicit challengeId first)
    const explicitChallengeId = body.challengeId || body.challenge_id || "";
    const fallbackChallengeId =
      !explicitChallengeId && typeof body.project === "string" && /^[a-z0-9]+_[a-z0-9_]+$/i.test(body.project.trim())
        ? body.project.trim()
        : "";
    const challengeLookupId = explicitChallengeId || fallbackChallengeId;

    const challenge = challengeLookupId ? getChallengeById(challengeLookupId) : null;
    if (challenge) {
      const challengePlan = buildChallengeDictatorPlan(challenge);
      const modeSpec = resolveDictatorMode({
        studentCategory: body.studentCategory,
        learningGroup: body.learningGroup,
        practiceLevel: body.practiceLevel,
        level: body.level || body.learningLevel,
        modeKey: body.modeKey,
      });
      return NextResponse.json({
        success: true,
        provider: "challenge_bank",
        modeKey: modeSpec.modeKey,
        studentCategory: modeSpec.category.toUpperCase(),
        learningGroup: modeSpec.category.toUpperCase(),
        practiceLevel: `LEVEL ${modeSpec.practiceLevel}`,
        practiceLevelNumber: modeSpec.practiceLevel,
        data: {
          ...challengePlan,
          modeKey: modeSpec.modeKey,
          studentCategory: modeSpec.category.toUpperCase(),
          learningGroup: modeSpec.category.toUpperCase(),
          practiceLevel: `LEVEL ${modeSpec.practiceLevel}`,
          practiceLevelNumber: modeSpec.practiceLevel,
        },
        ...challengePlan,
      });
    }

    // 1. Optional auth + learning memory enrichment (NEVER overrides explicit user mode selection)
    try {
      const cookieStore = await cookies();
      const sessionTokenRaw =
        cookieStore.get("better-auth.session_token")?.value ||
        cookieStore.get("sessionToken")?.value;

      const session = await auth.api.getSession({
        headers: await headers(),
      });

      let user = session?.user as any;
      if (!user && sessionTokenRaw) {
        const rawToken = parseSessionToken(sessionTokenRaw);
        const dbSession = await db.session.findUnique({
          where: { token: rawToken },
          include: { user: true },
        });
        if (dbSession && new Date() < dbSession.expiresAt) {
          user = dbSession.user;
        }
      }

      if (user) {
        studentId = user.id;
        isGuest = false;

        if (!hasExplicitCategory || !hasExplicitPracticeLevel) {
          const topicProfile = await db.topicProgress.findFirst({
            where: {
              userId: user.id,
              courseId: language,
              topic: { contains: project.replace(/^[\d\.\-\s:]+/, "").trim() },
            },
            orderBy: { updatedAt: "desc" },
          });

          if (topicProfile?.recommendedDifficulty) {
            if (!hasExplicitCategory) {
              body.studentCategory = topicProfile.recommendedDifficulty;
              body.learningGroup = topicProfile.recommendedDifficulty.toUpperCase();
            }
            if (!hasExplicitPracticeLevel) {
              body.practiceLevel =
                topicProfile.recommendedDifficulty === "ADVANCED"
                  ? "3"
                  : topicProfile.recommendedDifficulty === "INTERMEDIATE"
                  ? "2"
                  : "1";
            }
          }
        }

        if (!body.learningMemory) {
          const progress = await db.topicProgress.findMany({
            where: { userId: user.id },
            take: 5,
            orderBy: { updatedAt: "desc" },
          });
          if (progress && progress.length > 0) {
            const struggles = progress
              .filter((p) => p.status === "NEEDS_REVIEW" || p.status === "STRUGGLING")
              .map((p) => p.topic)
              .join(", ");
            if (struggles) {
              body.learningMemory = `Recent struggle topics: ${struggles}. Provide gentle support on these.`;
            }
          }
        }
      }
    } catch {
      // Non-blocking enrichment
    }

    // 2. Canonicalize the exact 9-mode selection
    const modeSpec = resolveDictatorMode({
      studentCategory: body.studentCategory || body.category,
      learningGroup: body.learningGroup,
      practiceLevel: body.practiceLevel,
      level: body.level || body.learningLevel,
      modeKey: body.modeKey,
    });

    const activeFileName =
      typeof body.activeFileName === "string" && body.activeFileName.trim()
        ? body.activeFileName.trim()
        : getDefaultFileNameForLanguage(language);

    const normalizedPayload = {
      ...body,
      project,
      topic: project,
      language,
      level: modeSpec.modeKey,
      learningLevel: modeSpec.modeKey,
      modeKey: modeSpec.modeKey,
      studentCategory: modeSpec.category,
      learningGroup: modeSpec.category.toUpperCase(),
      practiceLevel: modeSpec.practiceLevel,
      activeFileName,
      // Do not pass previous tier's code when requesting a fresh plan
      activeFileContent: "",
    };

    // 3. Try Django backend if explicitly configured, or quick probe on localhost:8000
    const explicitDjangoUrl =
      process.env.DJANGO_DICTATE_URL ||
      (process.env.DJANGO_TEACH_URL
        ? process.env.DJANGO_TEACH_URL.replace(/\/ai\/teach\/?$/, "/ai/dictate/")
        : "");
    const dictateUrl = explicitDjangoUrl || "http://127.0.0.1:8000/api/ai/dictate/";
    const djangoTimeoutMs = explicitDjangoUrl ? 12000 : 1200;

    let djangoFailureReason = "";

    try {
      const backendHeaders: Record<string, string> = { "Content-Type": "application/json" };
      if (process.env.INTERNAL_API_SECRET) {
        backendHeaders["X-Internal-Secret"] = process.env.INTERNAL_API_SECRET;
      }

      const djangoRes = await fetch(dictateUrl, {
        method: "POST",
        headers: backendHeaders,
        body: JSON.stringify(normalizedPayload),
        signal: AbortSignal.timeout(djangoTimeoutMs),
      });

      const contentType = djangoRes.headers.get("content-type") || "";
      if (djangoRes.ok && contentType.includes("application/json")) {
        const djangoJson = await djangoRes.json();
        const candidate = djangoJson?.data || djangoJson;

        // Verify returned category/level matches requested mode (prevent stale/mismatched reuse)
        const returnedMode = resolveDictatorMode({
          studentCategory: candidate?.studentCategory || djangoJson?.studentCategory,
          learningGroup: candidate?.learningGroup || djangoJson?.learningGroup,
          practiceLevel: candidate?.practiceLevel || djangoJson?.practiceLevel,
          modeKey: candidate?.modeKey || djangoJson?.modeKey,
        });

        const modeMatches = returnedMode.modeKey === modeSpec.modeKey;
        const validated = modeMatches
          ? normalizeAndValidateDictatorPlan(candidate, modeSpec, language, project)
          : { valid: false, reason: `Django returned mismatched mode ${returnedMode.modeKey} for ${modeSpec.modeKey}.` };

        if (validated.valid && validated.plan) {
          const latencyMs = Date.now() - startTime;
          const provider = candidate?.provider || djangoJson?.provider || "django";
          const model = candidate?.model || djangoJson?.model || "django-dictator";

          if (!telemetryLogged) {
            telemetryLogged = true;
            logAiTelemetry({
              timestamp: new Date().toISOString(),
              service: "dictate",
              studentId,
              provider,
              model,
              attempt: 1,
              latencyMs,
              status: 200,
              inputTokens: null,
              outputTokens: null,
            });
          }

          return NextResponse.json({
            success: true,
            provider,
            model,
            data: { ...validated.plan, provider, model },
            ...validated.plan,
          });
        }

        djangoFailureReason = validated.reason || "Invalid Django Dictator plan.";
      } else {
        djangoFailureReason = `Django returned HTTP ${djangoRes.status}.`;
      }
    } catch (djangoErr: any) {
      djangoFailureReason = djangoErr?.message || "Django backend unreachable.";
    }

    // 4. Genuine Gemini generation using the exact 9-mode contract (works on Vercel & local without Django)
    const prompt = buildDictatorGenerationPrompt({
      language,
      project,
      mode: modeSpec,
      activeFileName,
      learningMemory: typeof body.learningMemory === "string" ? body.learningMemory : undefined,
      iteration: Number.isFinite(Number(body.iteration)) ? Number(body.iteration) : 1,
    });

    const systemInstruction =
      "You are Codenthra AI Dictator inside KnowledgeStream AI. " +
      "You teach programming step-by-step with 100% compilable, mode-appropriate programs. " +
      "Output ONLY a valid JSON object matching the requested schema with no markdown formatting.";

    const dictateFallbackModels: string[] = GEMINI_FALLBACK_MODELS.filter(
      (m: string) => m !== GEMINI_LITE_MODEL
    );

    const geminiResult = await callGeminiWithResilience({
      service: "dictate",
      studentId,
      isGuest,
      prompt,
      systemInstruction,
      model: GEMINI_LITE_MODEL,
      fallbackModels: dictateFallbackModels,
      responseMimeType: "application/json",
      temperature: 0.35,
      maxOutputTokens: 4000,
      timeoutMs: 25000,
    });

    if (geminiResult.success && geminiResult.text) {
      const parsed = parseDictatorAiJson(geminiResult.text);
      const validated = normalizeAndValidateDictatorPlan(parsed, modeSpec, language, project);

      if (validated.valid && validated.plan) {
        return NextResponse.json({
          success: true,
          provider: "gemini_direct",
          model: geminiResult.model || GEMINI_LITE_MODEL,
          data: {
            ...validated.plan,
            provider: "gemini_direct",
            model: geminiResult.model || GEMINI_LITE_MODEL,
          },
          ...validated.plan,
        });
      }

      return NextResponse.json(
        {
          success: false,
          modeKey: modeSpec.modeKey,
          message: `AI returned an invalid Dictator plan for ${modeSpec.categoryLabel} ${modeSpec.levelLabel}: ${validated.reason || "validation failed"}`,
        },
        { status: 502 }
      );
    }

    const latencyMs = Date.now() - startTime;
    if (!telemetryLogged) {
      telemetryLogged = true;
      logAiTelemetry({
        timestamp: new Date().toISOString(),
        service: "dictate",
        studentId,
        provider: "gemini_direct",
        model: geminiResult.model || GEMINI_LITE_MODEL,
        attempt: 1,
        latencyMs,
        status: geminiResult.status || 502,
        inputTokens: geminiResult.inputTokens ?? null,
        outputTokens: geminiResult.outputTokens ?? null,
        error: geminiResult.error || djangoFailureReason || "Unable to generate Dictator plan.",
      });
    }

    return NextResponse.json(
      {
        success: false,
        modeKey: modeSpec.modeKey,
        message:
          geminiResult.error ||
          `Unable to generate Dictator plan for ${modeSpec.categoryLabel} ${modeSpec.levelLabel}.`,
      },
      { status: geminiResult.status === 429 ? 429 : 502 }
    );
  } catch (error: any) {
    const latencyMs = Date.now() - startTime;
    console.error("Next Dictator API Error:", error);

    if (!telemetryLogged) {
      telemetryLogged = true;
      logAiTelemetry({
        timestamp: new Date().toISOString(),
        service: "dictate",
        studentId,
        provider: "dictator",
        model: "dictator-api",
        attempt: 1,
        latencyMs,
        status: 502,
        inputTokens: null,
        outputTokens: null,
        error: error.message || "Unable to connect to Dictator backend.",
      });
    }

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Unable to generate Dictator plan.",
      },
      { status: 502 }
    );
  }
}
