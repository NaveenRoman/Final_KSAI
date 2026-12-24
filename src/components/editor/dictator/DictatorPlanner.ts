import { synthesizeUniversalProgram } from "./DictatorTokenizer";
import { buildChallengeDictatorPlan } from "@/lib/challenges/challenge-dictator-builder";
import { normalizeCourseSlug } from "@/lib/challenges/challenge-bank";
import {
    buildDictatorProgramId,
    getDefaultFileNameForLanguage,
    resolveDictatorMode,
    type DictatorModeKey,
} from "@/lib/ai/dictator-modes";

export class DictatorRequestError extends Error {
    status: number;
    retryable: boolean;
    constructor(message: string, status: number = 0, retryable: boolean = false) {
        super(message);
        this.name = "DictatorRequestError";
        this.status = status;
        this.retryable = retryable;
    }
}

export interface DictatorStep {
    step: number;
    title: string;
    concept: string;
    instruction: string;
    explanation: string;
    why: string;
    example: string;
    code?: string;        // full accumulated program code up to this step
    stepCode?: string;    // specific snippet introduced in this step
    hint: string;
    speech: string;
    expected: string;
    type: "keyword" | "identifier" | "symbol" | "method" | "statement" | "structure";
}

export interface DictatorPlanResponse {
    success: boolean;
    language: string;
    project: string;
    requirements: string[];
    steps: DictatorStep[];
    totalSteps: number;
}

/**
 * Creates sequential pedagogical teaching steps directly from the validated program units.
 */
export function createDictatorPlan(
    project: string,
    language: string = "python",
    level: string = "beginner",
    studentCategory?: string,
    practiceLevel?: string | number,
    challengeMetadata?: {
        id?: string;
        title?: string;
        objective?: string;
        description?: string;
        starterCode?: string;
        referenceSolution?: string;
        constraints?: string[];
        course?: string;
        chapterOrder?: number;
    }
): DictatorStep[] {
    if (challengeMetadata?.id && challengeMetadata?.referenceSolution) {
        const plan = buildChallengeDictatorPlan({
            id: challengeMetadata.id,
            course: normalizeCourseSlug(challengeMetadata.course || language),
            chapterOrder: challengeMetadata.chapterOrder || 1,
            programIndex: 0,
            title: challengeMetadata.title || project,
            difficulty: "EASY",
            objective: challengeMetadata.objective || project,
            description: challengeMetadata.description || project,
            starterCode: challengeMetadata.starterCode || "",
            constraints: challengeMetadata.constraints || [],
            examples: [],
            testCases: [],
            referenceSolution: challengeMetadata.referenceSolution,
            hints: [],
        });
        return plan.steps;
    }

    const units = synthesizeUniversalProgram(project, language, level, studentCategory, practiceLevel);
    return units.map((u, idx) => ({
        step: u.partOfStep || idx + 1,
        title: u.title || `Step ${idx + 1}`,
        concept: u.stepTitle || u.title || "Core Logic",
        instruction: u.instruction,
        explanation: u.explanation,
        why: u.why,
        example: u.insertSnippet,
        code: u.fullAccumulatedCode,
        stepCode: u.insertSnippet,
        hint: u.hint,
        speech: u.speech,
        expected: u.expectedToken,
        type: (u.category as any) || "statement",
    }));
}

/**
 * Remote fetch with automatic verification fallback and session tracking.
 */
export async function fetchDictatorPlan(
    project: string,
    language: string = "python",
    level: string = "beginner",
    sessionId?: string,
    activeFileName?: string,
    activeFilePath?: string,
    activeFileContent?: string,
    projectFiles?: Array<{ name: string; path: string; language?: string }>,
    studentCategory?: string,
    practiceLevel?: string | number,
    iteration?: number,
    challengeMetadata?: {
        id?: string;
        title?: string;
        objective?: string;
        description?: string;
        starterCode?: string;
        referenceSolution?: string;
        constraints?: string[];
        course?: string;
        chapterOrder?: number;
    },
    signal?: AbortSignal
): Promise<{
    steps: DictatorStep[];
    requirements: string[];
    primaryFile?: string;
    files?: Array<{ name: string; path?: string; content: string; language: string; isPrimary?: boolean }>;
    modeKey: DictatorModeKey;
    studentCategory: string;
    learningGroup: string;
    practiceLevel: string;
    practiceLevelNumber: "1" | "2" | "3";
    programId: string;
    provider?: string;
    model?: string;
}> {
    const modeSpec = resolveDictatorMode({
        studentCategory,
        practiceLevel,
        level,
    });
    const defaultFile = activeFileName || getDefaultFileNameForLanguage(language);

    const payload = {
        project,
        topic: project,
        language,
        level: modeSpec.modeKey,
        learningLevel: modeSpec.modeKey,
        modeKey: modeSpec.modeKey,
        studentCategory: modeSpec.category,
        learningGroup: modeSpec.category.toUpperCase(),
        practiceLevel: modeSpec.practiceLevel,
        iteration: iteration || 1,
        sessionId,
        challengeId: challengeMetadata?.id,
        challengeObjective: challengeMetadata?.objective,
        challengeDescription: challengeMetadata?.description,
        starterCode: challengeMetadata?.starterCode,
        referenceSolution: challengeMetadata?.referenceSolution,
        constraints: challengeMetadata?.constraints,
        activeFileName: defaultFile,
        activeFilePath: activeFilePath || defaultFile,
        // Never leak the previous tier's editor contents into a fresh generation request
        activeFileContent: "",
        projectFiles: projectFiles || [],
    };

    console.log("[DICTATOR FRONTEND] Sending API Request:", {
        Language: payload.language,
        Topic: payload.topic,
        ChallengeId: payload.challengeId,
        LearningGroup: payload.learningGroup,
        PracticeLevel: payload.practiceLevel,
        ModeKey: payload.modeKey,
    });

    const res = await fetch("/api/ai/dictator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal,
    });

    let data: any = null;
    try {
        data = await res.json();
    } catch {
        data = null;
    }

    if (!res.ok || !data || data.success === false) {
        const message =
            data?.message ||
            `Failed to generate Dictator plan for ${modeSpec.categoryLabel} ${modeSpec.levelLabel} (HTTP ${res.status}).`;
        const retryable =
            res.status === 429 ||
            res.status === 502 ||
            res.status === 503 ||
            res.status === 504 ||
            /timed?\s*out/i.test(message);
        throw new DictatorRequestError(message, res.status, retryable);
    }

    const rawSteps = data?.steps || data?.data?.steps || [];
    const reqs = data?.requirements || data?.data?.requirements || [];
    const primaryFile = data?.primaryFile || data?.data?.primaryFile || defaultFile;
    const files = data?.files || data?.data?.files || [];

    // Guard against stale or mismatched difficulty/level responses from backend
    const returnedMode = resolveDictatorMode({
        studentCategory: data?.studentCategory || data?.data?.studentCategory,
        learningGroup: data?.learningGroup || data?.data?.learningGroup,
        practiceLevel: data?.practiceLevelNumber || data?.practiceLevel || data?.data?.practiceLevel,
        modeKey: data?.modeKey || data?.data?.modeKey,
    });
    if (returnedMode.modeKey !== modeSpec.modeKey && !challengeMetadata?.id) {
        throw new Error(
            `Backend returned mismatched mode (${returnedMode.modeKey}) instead of requested ${modeSpec.modeKey}.`
        );
    }

    if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
        throw new Error(
            `No teaching steps were returned for ${modeSpec.categoryLabel} ${modeSpec.levelLabel}.`
        );
    }

    const steps: DictatorStep[] = rawSteps.map((s: any, idx: number) => ({
        step: s.step || idx + 1,
        title: s.title || `Step ${idx + 1}`,
        concept: s.concept || "Programming Step",
        instruction: s.instruction || "Follow the step instructions.",
        explanation: s.explanation || "",
        why: s.why || "",
        example: s.example || "",
        code: s.code || "",
        stepCode: s.stepCode || s.code || "",
        hint: s.hint || "",
        speech: s.speech || s.instruction || "",
        expected: s.expected || "",
        type: s.type || "statement",
    }));

    return {
        steps,
        requirements: Array.isArray(reqs) && reqs.length > 0 ? reqs : [
            "Program structure & headers",
            "Data declarations",
            "Core algorithm & logic",
            "Output formatting"
        ],
        primaryFile,
        files,
        modeKey: modeSpec.modeKey,
        studentCategory: modeSpec.category.toUpperCase(),
        learningGroup: modeSpec.category.toUpperCase(),
        practiceLevel: `LEVEL ${modeSpec.practiceLevel}`,
        practiceLevelNumber: modeSpec.practiceLevel,
        programId:
            data?.programId ||
            data?.data?.programId ||
            buildDictatorProgramId(language, project, modeSpec.category, modeSpec.practiceLevel),
        provider: data?.provider || data?.data?.provider || "unknown",
        model: data?.model || data?.data?.model,
    };
}
