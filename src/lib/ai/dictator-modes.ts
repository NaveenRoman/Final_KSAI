/**
 * Canonical 9-Mode Specification & Helpers for Codenthra AI Dictator.
 * Single source of truth for Difficulty (beginner | intermediate | advanced)
 * x Practice Level (1 | 2 | 3) across frontend, Next.js API, and tests.
 */

export type DictatorCategory = "beginner" | "intermediate" | "advanced";
export type DictatorPracticeLevel = "1" | "2" | "3";
export type DictatorModeKey = `${DictatorCategory}_l${DictatorPracticeLevel}`;

export interface DictatorModeSpec {
    category: DictatorCategory;
    practiceLevel: DictatorPracticeLevel;
    modeKey: DictatorModeKey;
    categoryLabel: string;
    levelLabel: string;
    shortDesc: string;
    targetLines: string;
    architecture: string;
    complexityGoal: string;
    exampleAngle: string;
    challengeRule: string;
}

export interface DictatorStepData {
    step: number;
    title: string;
    concept: string;
    instruction: string;
    explanation: string;
    why: string;
    example: string;
    code: string;
    stepCode: string;
    hint: string;
    speech: string;
    expected: string;
    type: "keyword" | "identifier" | "symbol" | "method" | "statement" | "structure";
}

export const DICTATOR_CATEGORIES: readonly DictatorCategory[] = [
    "beginner",
    "intermediate",
    "advanced",
] as const;

export const DICTATOR_PRACTICE_LEVELS: readonly DictatorPracticeLevel[] = [
    "1",
    "2",
    "3",
] as const;

export const DICTATOR_MODE_SPECS: Record<DictatorModeKey, DictatorModeSpec> = {
    beginner_l1: {
        category: "beginner",
        practiceLevel: "1",
        modeKey: "beginner_l1",
        categoryLabel: "Beginner",
        levelLabel: "Level 1",
        shortDesc: "Foundations",
        targetLines: "10-20 lines",
        architecture: "Single entry-point program (e.g., public class Main with main method only) using simple built-in types and clear sequential statements.",
        complexityGoal: "Introductory syntax and core operation mechanics only.",
        exampleAngle: "Most direct textbook demonstration of the topic using small, easy-to-trace values.",
        challengeRule: "Keep it minimal, linear, and easy for a first-time learner to type and trace. Do NOT introduce helper classes, generics, recursion unless requested, or advanced error handling.",
    },
    beginner_l2: {
        category: "beginner",
        practiceLevel: "2",
        modeKey: "beginner_l2",
        categoryLabel: "Beginner",
        levelLabel: "Level 2",
        shortDesc: "Logic Shift",
        targetLines: "16-28 lines",
        architecture: "Single entry-point program with simple conditional checks, inspection/query operations, or a short loop over sample items.",
        complexityGoal: "State inspection, basic branching, and non-destructive queries.",
        exampleAngle: "Practical everyday scenario (e.g., undo history, student marks, task queue, inventory check) that extends L1 with inspection methods (size, empty/contains, peek/display).",
        challengeRule: "Must use a clearly DIFFERENT scenario and sample data than Beginner Level 1 and add state checks or branching logic.",
    },
    beginner_l3: {
        category: "beginner",
        practiceLevel: "3",
        modeKey: "beginner_l3",
        categoryLabel: "Beginner",
        levelLabel: "Level 3",
        shortDesc: "Challenge",
        targetLines: "22-38 lines",
        architecture: "Entry-point class with one dedicated static/helper function implementing a small algorithmic task.",
        complexityGoal: "Combining the core concept with a loop/helper method to solve a mini-challenge.",
        exampleAngle: "Concrete mini-problem (e.g., reversing a string/sequence, filtering values, computing summary statistics, checking a property).",
        challengeRule: "Must include a reusable helper method/function solving a concrete problem, not just printing inline operations.",
    },
    intermediate_l1: {
        category: "intermediate",
        practiceLevel: "1",
        modeKey: "intermediate_l1",
        categoryLabel: "Intermediate",
        levelLabel: "Level 1",
        shortDesc: "Foundations",
        targetLines: "28-48 lines",
        architecture: "Modular OOP design: define a dedicated domain/data-structure class (separate from Main) encapsulating fields, constructor, and clean public methods.",
        complexityGoal: "Building or wrapping the concept cleanly from first principles with modular methods.",
        exampleAngle: "Custom implementation or structured model (e.g., array-backed structure, dedicated service/processor class) demonstrating internal state management.",
        challengeRule: "Do NOT rely purely on trivial inline code inside main(). Include proper encapsulation and method boundaries.",
    },
    intermediate_l2: {
        category: "intermediate",
        practiceLevel: "2",
        modeKey: "intermediate_l2",
        categoryLabel: "Intermediate",
        levelLabel: "Level 2",
        shortDesc: "Logic Shift",
        targetLines: "35-58 lines",
        architecture: "Multi-operation modular code with explicit parameter validation, boundary/edge-case guards, and exception or error-state handling.",
        complexityGoal: "Input validation, overflow/underflow/null/empty safety, and multiple interacting operations.",
        exampleAngle: "Stateful validation or multi-rule workflow (e.g., balanced delimiter checker, validated transaction processor, bounded buffer with full/empty checks, search/update with error handling).",
        challengeRule: "Must demonstrate at least two edge-case guards and test BOTH a valid case and an invalid/boundary case in main().",
    },
    intermediate_l3: {
        category: "intermediate",
        practiceLevel: "3",
        modeKey: "intermediate_l3",
        categoryLabel: "Intermediate",
        levelLabel: "Level 3",
        shortDesc: "Challenge",
        targetLines: "42-68 lines",
        architecture: "Applied algorithmic workflow combining the target topic with a second complementary concept (e.g., parsing, sorting, grouping, multi-step transformation).",
        complexityGoal: "Real-world problem solving, multi-step algorithmic thinking, and clean decomposition.",
        exampleAngle: "Classic intermediate engineering task (e.g., RPN/expression evaluation, LRU-style simulation, priority scheduling, grouping/ranking pipeline).",
        challengeRule: "Must solve a multi-step algorithmic or real-world problem clearly more sophisticated than Intermediate L1/L2.",
    },
    advanced_l1: {
        category: "advanced",
        practiceLevel: "1",
        modeKey: "advanced_l1",
        categoryLabel: "Advanced",
        levelLabel: "Level 1",
        shortDesc: "Foundations",
        targetLines: "48-75 lines",
        architecture: "Reusable generic/parameterized or interface-driven architecture (e.g., generics <T>, Strategy/Provider interface, or dual-structure invariant design).",
        complexityGoal: "Strong abstraction, type safety, or optimal time-complexity invariants (e.g., O(1) auxiliary tracking).",
        exampleAngle: "Generic reusable component or optimal data-structure variant (e.g., generic container, MinStack O(1), interface-backed strategy engine).",
        challengeRule: "Must use generics/interfaces/templates OR maintain a non-trivial algorithmic invariant with documented time complexity.",
    },
    advanced_l2: {
        category: "advanced",
        practiceLevel: "2",
        modeKey: "advanced_l2",
        categoryLabel: "Advanced",
        levelLabel: "Level 2",
        shortDesc: "Logic Shift",
        targetLines: "58-90 lines",
        architecture: "Performance-conscious, defensive algorithmic design with custom domain exception or comparator/precedence engine and thorough edge-case coverage.",
        complexityGoal: "Algorithmic optimization, defensive contracts, and handling tricky/degenerate inputs.",
        exampleAngle: "Harder classic CS problem (e.g., Shunting-Yard infix-to-postfix, monotonic stack/queue, optimized divide-and-conquer, bounded retry/validation engine).",
        challengeRule: "Must include algorithmic complexity reasoning in comments/explanations and verify multiple test cases including edge cases.",
    },
    advanced_l3: {
        category: "advanced",
        practiceLevel: "3",
        modeKey: "advanced_l3",
        categoryLabel: "Advanced",
        levelLabel: "Level 3",
        shortDesc: "Challenge",
        targetLines: "68-110 lines",
        architecture: "Production-grade architecture combining interfaces/custom exceptions/generics with concurrency/thread-safety, synchronization, or multi-component orchestration.",
        complexityGoal: "Thread safety, fault-tolerant contracts, or enterprise multi-class collaboration.",
        exampleAngle: "Concurrent/production pattern (e.g., synchronized/thread-safe worker structure, producer-consumer simulation, strategy+audit pipeline with custom exceptions).",
        challengeRule: "Must demonstrate production engineering rigor (concurrency, custom exceptions, or decoupled multi-component design) AND remain 100% self-contained and compilable in a single entry file.",
    },
};

export function normalizeDictatorCategory(
    input?: string | null,
    fallbackLevel?: string | null
): DictatorCategory {
    const raw = (input || "").toString().toLowerCase().trim();
    if (raw.includes("adv")) return "advanced";
    if (raw.includes("int")) return "intermediate";
    if (raw.includes("beg")) return "beginner";

    const fb = (fallbackLevel || "").toString().toLowerCase().trim();
    if (fb.includes("adv")) return "advanced";
    if (fb.includes("int")) return "intermediate";
    return "beginner";
}

export function normalizeDictatorPracticeLevel(
    input?: string | number | null,
    fallbackLevel?: string | null
): DictatorPracticeLevel {
    const check = (val: string): DictatorPracticeLevel | null => {
        const s = val.toLowerCase().trim();
        if (!s || s === "undefined" || s === "null") return null;
        if (/(?:^|[\s_-])(?:level\s*|l)?3(?:$|[\s_-])/.test(s) || s === "3") return "3";
        if (/(?:^|[\s_-])(?:level\s*|l)?2(?:$|[\s_-])/.test(s) || s === "2") return "2";
        if (/(?:^|[\s_-])(?:level\s*|l)?1(?:$|[\s_-])/.test(s) || s === "1") return "1";
        return null;
    };

    const explicit = check(input !== undefined && input !== null ? String(input) : "");
    if (explicit) return explicit;

    const fromFallback = check(fallbackLevel || "");
    if (fromFallback) return fromFallback;

    return "1";
}

export function getDictatorModeSpec(
    category: DictatorCategory,
    practiceLevel: DictatorPracticeLevel
): DictatorModeSpec {
    const key = `${category}_l${practiceLevel}` as DictatorModeKey;
    return DICTATOR_MODE_SPECS[key];
}

export function resolveDictatorMode(opts: {
    studentCategory?: string | null;
    learningGroup?: string | null;
    practiceLevel?: string | number | null;
    level?: string | null;
    modeKey?: string | null;
}): DictatorModeSpec {
    const fallback = opts.modeKey || opts.level || "";
    const category = normalizeDictatorCategory(
        opts.studentCategory || opts.learningGroup,
        fallback
    );
    const practiceLevel = normalizeDictatorPracticeLevel(
        opts.practiceLevel,
        fallback
    );
    return getDictatorModeSpec(category, practiceLevel);
}

export function buildDictatorProgramId(
    language: string,
    project: string,
    category: DictatorCategory,
    practiceLevel: DictatorPracticeLevel
): string {
    const normLang = (language || "java").toUpperCase().replace(/[^A-Z0-9]+/g, "_");
    const normProj = (project || "PROGRAM")
        .toUpperCase()
        .trim()
        .replace(/[^A-Z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || "PROGRAM";
    return `${normLang}_${normProj}_${category.toUpperCase()}_${practiceLevel}`;
}

export function getDefaultFileNameForLanguage(language: string): string {
    const l = (language || "java").toLowerCase().trim();
    if (l === "python" || l === "py" || l === "python3") return "main.py";
    if (l === "c") return "main.c";
    if (l === "cpp" || l === "c++") return "main.cpp";
    if (l === "javascript" || l === "js") return "main.js";
    if (l === "typescript" || l === "ts") return "main.ts";
    return "Main.java";
}

export function getDisplayLanguageName(language: string): string {
    const l = (language || "java").toLowerCase().trim();
    if (l === "python" || l === "py" || l === "python3") return "Python";
    if (l === "c") return "C";
    if (l === "cpp" || l === "c++") return "C++";
    if (l === "javascript" || l === "js") return "JavaScript";
    if (l === "typescript" || l === "ts") return "TypeScript";
    return "Java";
}

/**
 * Builds the strict 9-mode generation prompt sent to Gemini.
 * Guarantees each (Category x Practice Level) combination maps to distinct rules.
 */
export function buildDictatorGenerationPrompt(params: {
    language: string;
    project: string;
    mode: DictatorModeSpec;
    activeFileName?: string;
    learningMemory?: string;
    iteration?: number;
}): string {
    const displayLang = getDisplayLanguageName(params.language);
    const targetFile = params.activeFileName || getDefaultFileNameForLanguage(params.language);
    const { mode } = params;

    const memorySection = params.learningMemory?.trim()
        ? `\nSTUDENT LEARNING MEMORY:\n${params.learningMemory.trim()}\n`
        : "";

    const variationSection =
        params.iteration && params.iteration > 1
            ? `\nREPEAT ATTEMPT #${params.iteration}: Choose a fresh concrete scenario and variable names while keeping the exact ${mode.categoryLabel} ${mode.levelLabel} complexity contract.\n`
            : "";

    const languageRules =
        displayLang === "Java"
            ? "- Java: MUST compile cleanly as a single `Main.java` file via `javac Main.java`. `Main` MUST be the ONLY `public` top-level type (`public class Main` with `public static void main(String[] args)`). All other top-level helper classes, abstract classes, interfaces, enums, records, and annotations MUST be package-private (NO `public` modifier — never write `public interface Foo`, `public class Helper`, `public enum Status`, or `public record Pair` at top level). No package declarations. Only standard JDK imports (`java.util.*`, `java.io.*`, `java.util.concurrent.*`). Nested types, methods, and constructors inside `Main` or helper types may remain `public`. STRICT TEACHING ORDER: (1) package declaration if any (none here), (2) ALL `import` statements MUST be placed in Step 1 before ANY class/interface/enum/record declaration — NEVER place an `import` after a top-level class declaration, (3) class/type declarations, (4) fields and constructors, (5) methods and implementation, (6) `main` execution and verification."
            : displayLang === "Python"
            ? "- Python 3: Clean idiomatic Python with `def main():` and `if __name__ == '__main__': main()`. Use only standard library modules."
            : displayLang === "C++"
            ? "- C++17: Self-contained `#include <iostream>` etc. with `int main()`. Use standard library only."
            : displayLang === "C"
            ? "- C11: Self-contained `#include <stdio.h>` etc. with `int main(void)`. No undefined behavior."
            : displayLang === "TypeScript"
            ? "- TypeScript: Strong typing, interfaces/generics where appropriate, runnable standalone."
            : "- JavaScript: Clean ES6+, runnable standalone with `node`.";

    return `You are Codenthra AI Dictator inside KnowledgeStream AI.
Generate a COMPLETE, COMPILABLE, STEP-BY-STEP guided coding lesson matching the exact student selection below.

=== EXACT REQUEST CONTRACT ===
- Language: ${displayLang}
- Topic / Program: ${params.project}
- Student Category: ${mode.categoryLabel.toUpperCase()}
- Practice Level: ${mode.levelLabel.toUpperCase()} (${mode.shortDesc})
- Mode Key: ${mode.modeKey}
- Target File: ${targetFile}${memorySection}${variationSection}

=== MANDATORY RULES FOR ${mode.categoryLabel.toUpperCase()} — ${mode.levelLabel.toUpperCase()} ===
- Target Size: ${mode.targetLines}
- Architecture: ${mode.architecture}
- Complexity Goal: ${mode.complexityGoal}
- Problem Angle: ${mode.exampleAngle}
- Differentiation Rule: ${mode.challengeRule}

=== CRITICAL QUALITY RULES ===
1. STRICT TOPIC FIDELITY: Implement an actual working "${params.project}" program in ${displayLang}.
   NEVER generate generic placeholder classes like "EntityModel" or dummy prints like "Executing ${params.project} solution".
2. STRICT MODE DIFFERENTIATION:
   A student switching between any of the 9 combinations (Beginner/Intermediate/Advanced x Level 1/2/3) MUST receive a genuinely different program, algorithm, or architecture matching THIS exact contract (${mode.modeKey}).
   Include a clear header print inside main() that states the real program purpose and tier, e.g., "=== <Real Title> (${mode.categoryLabel} ${mode.levelLabel}) ===".
3. COMPILABILITY & ZERO BUGS:
   ${languageRules}
   Do NOT use interactive blocking stdin unless the topic explicitly asks for user input (use deterministic sample data so clicking Run immediately displays meaningful output).
4. PROGRESSIVE TEACHING STEPS (CRITICAL):
   Return between 4 and 8 sequential teaching steps that build the FULL program from line 1 to the final closing line.
   - Each step's "stepCode" is ONLY the new lines added in this step.
   - Each step's "code" is the FULL cumulative code from line 1 through this step (concatenating all "stepCode" chunks from step 1..N must produce the complete compilable file).
   - Always format code cleanly across multiple indented lines using \\n newlines (NEVER return single-line minified code).
   - Each step's "expected" MUST be a short, REAL code line/token from that step (NEVER an English label like "Stack Initialization").
   - Give every step a clear title, concept, instruction, explanation, why, and hint appropriate for ${mode.categoryLabel} ${mode.levelLabel}.

Return ONLY valid JSON (no markdown fences, no commentary outside JSON):
{
  "language": "${displayLang}",
  "project": "${params.project}",
  "studentCategory": "${mode.category.toUpperCase()}",
  "learningGroup": "${mode.category.toUpperCase()}",
  "practiceLevel": "LEVEL ${mode.practiceLevel}",
  "modeKey": "${mode.modeKey}",
  "primaryFile": "${targetFile}",
  "requirements": [
    "Requirement 1",
    "Requirement 2",
    "Requirement 3",
    "Requirement 4"
  ],
  "totalSteps": 5,
  "steps": [
    {
      "step": 1,
      "title": "Step Title",
      "concept": "Core Concept",
      "instruction": "What the student should type in this step",
      "explanation": "Why this works and what it does",
      "why": "Architectural purpose",
      "example": "Key code line",
      "code": "Cumulative code from line 1 to end of this step",
      "stepCode": "Only new lines introduced in this step",
      "hint": "Concise typing hint",
      "speech": "Short spoken guidance",
      "expected": "Short real code snippet or keyword from stepCode",
      "type": "structure"
    }
  ]
}`;
}

/**
 * Safely parses JSON returned by an LLM (handles accidental markdown fences).
 */
export function parseDictatorAiJson(raw: string): any | null {
    if (!raw || typeof raw !== "string") return null;
    let cleaned = raw.trim();
    if (cleaned.startsWith("```")) {
        cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
    }
    try {
        return JSON.parse(cleaned);
    } catch {
        const start = cleaned.indexOf("{");
        const end = cleaned.lastIndexOf("}");
        if (start >= 0 && end > start) {
            try {
                return JSON.parse(cleaned.slice(start, end + 1));
            } catch {
                return null;
            }
        }
        return null;
    }
}

function classifyLineType(line: string): DictatorStepData["type"] {
    const t = line.trim();
    if (/^(import|from|#include|package)\b/.test(t)) return "keyword";
    if (/^(public\s+class|class|interface|abstract\s+class|struct|record|enum|template)\b/.test(t)) return "structure";
    if (/\b(main\s*\(|def\s+|function\s+)\b/.test(t) || /^(public|private|protected|static).*\(.*\)\s*\{?$/.test(t)) return "method";
    if (t === "}" || t === "};" || t === "{") return "symbol";
    return "statement";
}

function pickExpectedToken(chunk: string): string {
    const lines = chunk
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0 && !l.startsWith("//") && !l.startsWith("/*") && !l.startsWith("*") && !l.startsWith("# "));
    if (lines.length === 0) return chunk.trim().split("\n")[0]?.trim() || "";
    // Prefer a signature/import/declaration line over a lone brace
    const substantive = lines.find((l) => l !== "}" && l !== "{" && l !== "};");
    return (substantive || lines[0]).slice(0, 80);
}

/**
 * Deterministic logical-block splitter that converts any complete source program
 * into progressive multi-step teaching units with real cumulative `code` and real
 * code `expected` tokens (never English placeholder labels and never a 1-blob step).
 */
export function splitCodeIntoProgressiveSteps(
    code: string,
    language: string,
    title: string,
    mode: DictatorModeSpec,
    requirements?: string[]
): DictatorStepData[] {
    const normalized = (code || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trimEnd() + "\n";
    const lines = normalized.split("\n");
    if (lines.length <= 1 || !normalized.trim()) return [];

    // Group lines into logical blocks aiming for 4–8 teaching units
    const nonEmptyCount = lines.filter((l) => l.trim().length > 0).length;
    const targetUnits = nonEmptyCount <= 12 ? 4 : nonEmptyCount <= 28 ? 5 : nonEmptyCount <= 50 ? 6 : 7;
    const minLinesPerChunk = Math.max(2, Math.floor(lines.length / targetUnits));

    const chunks: string[] = [];
    let current: string[] = [];
    let braceDepth = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();
        current.push(line);

        // Update brace depth outside simple string literals
        const scrubbed = trimmed.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");
        for (const ch of scrubbed) {
            if (ch === "{") braceDepth++;
            else if (ch === "}") braceDepth = Math.max(0, braceDepth - 1);
        }

        const isLast = i === lines.length - 1;
        const isImportEnd =
            /^(import|#include|from)\b/.test(trimmed) &&
            i + 1 < lines.length &&
            lines[i + 1].trim() === "";
        const isNaturalBoundary =
            (braceDepth === 0 && trimmed === "}") ||
            (trimmed === "" && current.filter((l) => l.trim()).length >= minLinesPerChunk) ||
            (current.length >= minLinesPerChunk + 2 && (trimmed.endsWith(";") || trimmed.endsWith("}") || trimmed.endsWith(":")));

        if (!isLast && (isImportEnd || isNaturalBoundary) && current.some((l) => l.trim().length > 0)) {
            chunks.push(current.join("\n"));
            current = [];
        }
    }
    if (current.some((l) => l.trim().length > 0)) {
        chunks.push(current.join("\n"));
    }

    // Ensure at least 2 units whenever the program has 2+ non-empty lines
    if (chunks.length === 1 && nonEmptyCount >= 2) {
        const nonTrailing = lines.filter((_, idx) => idx < lines.length - 1 || lines[idx].trim() !== "");
        const mid = Math.max(1, Math.floor(nonTrailing.length / 2));
        chunks.length = 0;
        chunks.push(nonTrailing.slice(0, mid).join("\n"));
        chunks.push(nonTrailing.slice(mid).join("\n"));
    }

    // Cap at 8 chunks by merging trailing small chunks
    while (chunks.length > 8) {
        const last = chunks.pop()!;
        chunks[chunks.length - 1] = chunks[chunks.length - 1] + "\n" + last;
    }

    const displayLang = getDisplayLanguageName(language);
    let accum = "";

    return chunks.map((chunk, idx) => {
        const stepCode = chunk.endsWith("\n") ? chunk : chunk + "\n";
        accum += stepCode;
        const expected = pickExpectedToken(stepCode);
        const firstSubstantive =
            stepCode
                .split("\n")
                .map((l) => l.trim())
                .find((l) => l.length > 0 && !l.startsWith("//") && !l.startsWith("# ")) || expected;

        let stepTitle = requirements?.[idx] || `Part ${idx + 1}`;
        let stepConcept = stepTitle;

        if (/^(import|from|#include)\b/.test(firstSubstantive)) {
            stepTitle = "Imports & Setup";
            stepConcept = "Library Dependencies";
        } else if (/^(public\s+class\s+Main|int\s+main|def\s+main)/.test(firstSubstantive)) {
            stepTitle = idx === chunks.length - 1 ? "Main Execution & Output" : "Main Entry Point";
            stepConcept = "Program Entry Point";
        } else if (/^(class|interface|abstract\s+class|struct|record)\b/.test(firstSubstantive)) {
            const match = firstSubstantive.match(/^(?:public\s+)?(?:abstract\s+)?(?:class|interface|struct|record)\s+([A-Za-z0-9_]+)/);
            stepTitle = match ? `Define ${match[1]}` : "Core Structure";
            stepConcept = "Data Structure / Type Definition";
        } else if (idx === chunks.length - 1) {
            stepTitle = "Execution & Output Verification";
            stepConcept = "Final Driver & Output";
        }

        const stepNum = idx + 1;
        return {
            step: stepNum,
            title: `${stepTitle} (${mode.categoryLabel} ${mode.levelLabel})`,
            concept: stepConcept,
            instruction: `Type step ${stepNum} of ${title} (${mode.categoryLabel} ${mode.levelLabel}), starting with: ${expected}`,
            explanation: `${stepConcept} for ${title} in ${displayLang} (${mode.categoryLabel} — ${mode.levelLabel}: ${mode.shortDesc}). ${mode.complexityGoal}`,
            why: mode.architecture,
            example: expected,
            code: accum,
            stepCode,
            hint: `Begin with: ${expected}`,
            speech: `Step ${stepNum}: ${stepTitle}. Start with ${expected}.`,
            expected,
            type: classifyLineType(firstSubstantive),
        };
    });
}

const DUMMY_PLACEHOLDER_PATTERNS = [
    /Executing\s+.+\s+solution/i,
    /Executing\s+.+\s+domain\s+logic/i,
    /class\s+\w*Model\s*\{\s*private\s+String\s+name;\s*private\s+int\s+priority;/i,
];

interface JavaScanState {
    braceDepth: number;
    parenDepth: number;
    inLineComment: boolean;
    inBlockComment: boolean;
    inString: boolean;
    inTextBlock: boolean;
    inChar: boolean;
    inModifierHeader: boolean;
    expectingAnnotationName: boolean;
    awaitingTypeName: boolean;
    pendingPublicSpan: { start: number; end: number } | null;
    prevToken: string;
}

function createJavaScanState(): JavaScanState {
    return {
        braceDepth: 0,
        parenDepth: 0,
        inLineComment: false,
        inBlockComment: false,
        inString: false,
        inTextBlock: false,
        inChar: false,
        inModifierHeader: true,
        expectingAnnotationName: false,
        awaitingTypeName: false,
        pendingPublicSpan: null,
        prevToken: "",
    };
}

const JAVA_TYPE_KEYWORDS = new Set(["class", "interface", "enum", "record"]);
const JAVA_TYPE_MODIFIERS = new Set([
    "public",
    "protected",
    "private",
    "abstract",
    "final",
    "static",
    "strictfp",
    "sealed",
    "non-sealed",
]);

function isIdentStart(ch: string): boolean {
    return /[A-Za-z_$]/.test(ch);
}

function isIdentPart(ch: string): boolean {
    return /[A-Za-z0-9_$]/.test(ch);
}

/**
 * Safely strips accidental `public` modifiers from top-level Java type declarations
 * whose name is not `Main` (class, interface, @interface, enum, record).
 * Preserves methods, constructors, fields, nested types (braceDepth > 0), generics,
 * annotations, comments, char literals, string literals, and text blocks.
 */
function normalizeJavaSingleFilePublicTypesWithState(
    code: string,
    initialState?: JavaScanState
): {
    code: string;
    state: JavaScanState;
    strippedTypes: Array<{ keyword: string; name: string }>;
} {
    const state: JavaScanState = initialState ? { ...initialState } : createJavaScanState();
    const removals: Array<{ start: number; end: number }> = [];
    const strippedTypes: Array<{ keyword: string; name: string }> = [];
    let lastTypeKeyword = "";
    let i = 0;
    const len = code.length;

    while (i < len) {
        const ch = code[i];
        const next = i + 1 < len ? code[i + 1] : "";
        const next2 = i + 2 < len ? code[i + 2] : "";

        // Inside line comment
        if (state.inLineComment) {
            if (ch === "\n") state.inLineComment = false;
            i++;
            continue;
        }
        // Inside block comment
        if (state.inBlockComment) {
            if (ch === "*" && next === "/") {
                state.inBlockComment = false;
                i += 2;
                continue;
            }
            i++;
            continue;
        }
        // Inside text block """..."""
        if (state.inTextBlock) {
            if (ch === "\\") {
                i += 2;
                continue;
            }
            if (ch === '"' && next === '"' && next2 === '"') {
                state.inTextBlock = false;
                i += 3;
                continue;
            }
            i++;
            continue;
        }
        // Inside string literal "..."
        if (state.inString) {
            if (ch === "\\") {
                i += 2;
                continue;
            }
            if (ch === '"') state.inString = false;
            i++;
            continue;
        }
        // Inside char literal '...'
        if (state.inChar) {
            if (ch === "\\") {
                i += 2;
                continue;
            }
            if (ch === "'") state.inChar = false;
            i++;
            continue;
        }

        // Start of comments / literals
        if (ch === "/" && next === "/") {
            state.inLineComment = true;
            i += 2;
            continue;
        }
        if (ch === "/" && next === "*") {
            state.inBlockComment = true;
            i += 2;
            continue;
        }
        if (ch === '"' && next === '"' && next2 === '"') {
            state.inTextBlock = true;
            i += 3;
            continue;
        }
        if (ch === '"') {
            state.inString = true;
            i++;
            continue;
        }
        if (ch === "'") {
            state.inChar = true;
            i++;
            continue;
        }

        // Track parentheses (e.g., annotation arguments, record headers)
        if (ch === "(") {
            state.parenDepth++;
            state.expectingAnnotationName = false;
            i++;
            continue;
        }
        if (ch === ")") {
            state.parenDepth = Math.max(0, state.parenDepth - 1);
            i++;
            continue;
        }

        // Track braces (only top-level depth 0 declarations are normalized)
        if (ch === "{") {
            state.braceDepth++;
            state.inModifierHeader = false;
            state.awaitingTypeName = false;
            state.expectingAnnotationName = false;
            state.pendingPublicSpan = null;
            state.prevToken = "{";
            i++;
            continue;
        }
        if (ch === "}") {
            state.braceDepth = Math.max(0, state.braceDepth - 1);
            if (state.braceDepth === 0 && state.parenDepth === 0) {
                state.inModifierHeader = true;
                state.awaitingTypeName = false;
                state.expectingAnnotationName = false;
                state.pendingPublicSpan = null;
            }
            state.prevToken = "}";
            i++;
            continue;
        }
        if (ch === ";") {
            if (state.braceDepth === 0 && state.parenDepth === 0) {
                state.inModifierHeader = true;
                state.awaitingTypeName = false;
                state.expectingAnnotationName = false;
                state.pendingPublicSpan = null;
            }
            state.prevToken = ";";
            i++;
            continue;
        }

        // Whitespace
        if (/\s/.test(ch)) {
            i++;
            continue;
        }

        // Only analyze top-level declaration tokens when outside braces and parens
        if (state.braceDepth === 0 && state.parenDepth === 0) {
            if (ch === "@") {
                // Distinguish `@interface` annotation type declaration from `@Annotation`
                const afterAt = code.slice(i + 1);
                const kwMatch = afterAt.match(/^interface\b/);
                if (kwMatch && state.inModifierHeader) {
                    state.awaitingTypeName = true;
                    lastTypeKeyword = "@interface";
                    state.prevToken = "@interface";
                    i += 1 + "interface".length;
                    continue;
                }
                state.expectingAnnotationName = true;
                state.prevToken = "@";
                i++;
                continue;
            }

            if (isIdentStart(ch)) {
                const start = i;
                i++;
                while (i < len && isIdentPart(code[i])) i++;
                // Support hyphenated `non-sealed` modifier token
                let token = code.slice(start, i);
                if (token === "non" && code.slice(i, i + 7) === "-sealed" && !isIdentPart(code[i + 7] || "")) {
                    i += 7;
                    token = "non-sealed";
                }

                if (state.expectingAnnotationName) {
                    // Dotted annotation names like `@java.lang.Deprecated` stay in annotation name mode
                    if (code[i] === ".") {
                        state.prevToken = token;
                        continue;
                    }
                    state.expectingAnnotationName = false;
                    state.prevToken = token;
                    continue;
                }

                if (state.awaitingTypeName) {
                    if (token !== "Main" && state.pendingPublicSpan) {
                        removals.push(state.pendingPublicSpan);
                        strippedTypes.push({ keyword: lastTypeKeyword, name: token });
                    }
                    state.awaitingTypeName = false;
                    state.inModifierHeader = false;
                    state.pendingPublicSpan = null;
                    state.prevToken = token;
                    continue;
                }

                if (state.inModifierHeader) {
                    if (token === "public") {
                        // Capture trailing horizontal spaces/tabs so we leave clean formatting
                        let end = i;
                        while (end < len && (code[end] === " " || code[end] === "\t")) {
                            end++;
                        }
                        if (!state.pendingPublicSpan) {
                            state.pendingPublicSpan = { start, end };
                        }
                    } else if (JAVA_TYPE_KEYWORDS.has(token)) {
                        state.awaitingTypeName = true;
                        lastTypeKeyword = token;
                    } else if (!JAVA_TYPE_MODIFIERS.has(token)) {
                        // Hit `import`, `package`, `module`, etc. — not a type modifier header
                        state.inModifierHeader = false;
                        state.pendingPublicSpan = null;
                    }
                }

                state.prevToken = token;
                continue;
            }
        }

        i++;
    }

    if (removals.length === 0) {
        return { code, state, strippedTypes };
    }

    let result = "";
    let cursor = 0;
    for (const span of removals) {
        result += code.slice(cursor, span.start);
        cursor = span.end;
    }
    result += code.slice(cursor);

    return { code: result, state, strippedTypes };
}

export function normalizeJavaSingleFilePublicTypes(code: string): string {
    return normalizeJavaSingleFilePublicTypesWithState(code).code;
}

function replaceStrippedPublicTypeText(
    text: string,
    strippedTypes: Array<{ keyword: string; name: string }>
): string {
    let out = text;
    for (const { keyword, name } of strippedTypes) {
        const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const pattern = new RegExp(`\\bpublic[ \\t]+((?:(?:abstract|final|sealed|non-sealed|strictfp|static)[ \\t]+)*${escapedKeyword}[ \\t]+${escapedName}\\b)`, "g");
        out = out.replace(pattern, "$1");
    }
    return out;
}

/**
 * Checks whether a single Java code line (outside comments/strings/text blocks) is an import statement.
 * Java never permits `import` inside classes or methods, so any real import line found after a type
 * declaration is misplaced and must be hoisted to the top.
 */
function lineHasJavaImport(line: string): boolean {
    return /^\s*import\s+(?:static\s+)?[A-Za-z_$][A-Za-z0-9_$.]*\s*(?:\.\s*\*)?\s*;\s*(?:\/\/.*)?$/.test(line);
}

function lineHasTopLevelJavaTypeDecl(line: string, braceDepth: number): boolean {
    if (braceDepth !== 0) return false;
    const stripped = line.replace(/^\s*(?:(?:public|abstract|final|sealed|non-sealed|strictfp|static)\s+)*/, "");
    return /^(?:@interface|interface|class|enum|record)\s+[A-Za-z_$][A-Za-z0-9_$]*/.test(stripped);
}

/**
 * Moves any stray top-level `import` statements above the first top-level type declaration
 * while keeping any `package` declaration at the very top. Ignores comments, strings,
 * text blocks, and nested lines (braceDepth > 0).
 */
export function normalizeJavaImportOrder(code: string): string {
    const normalized = (code || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const lines = normalized.split("\n");
    const packageLines: string[] = [];
    const importLines: string[] = [];
    const restLines: string[] = [];
    const seenImports = new Set<string>();

    let braceDepth = 0;
    let inBlockComment = false;
    let inTextBlock = false;
    let sawTypeDecl = false;
    let importAfterType = false;

    for (const line of lines) {
        const trimmed = line.trim();

        // Update block/textblock/brace state for subsequent lines
        let startsAtTopLevel = braceDepth === 0 && !inBlockComment && !inTextBlock;

        if (startsAtTopLevel && /^\s*package\s+[A-Za-z_$][A-Za-z0-9_$.]*\s*;/.test(line)) {
            packageLines.push(line);
        } else if (!inBlockComment && !inTextBlock && lineHasJavaImport(line)) {
            if (sawTypeDecl) importAfterType = true;
            const key = trimmed.replace(/\s+/g, " ");
            if (!seenImports.has(key)) {
                seenImports.add(key);
                importLines.push(trimmed);
            }
        } else {
            if (startsAtTopLevel && lineHasTopLevelJavaTypeDecl(line, 0)) {
                sawTypeDecl = true;
            }
            restLines.push(line);
        }

        // Advance lexer state across characters of this line
        let inString = false;
        let inChar = false;
        for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            const next = i + 1 < line.length ? line[i + 1] : "";
            const next2 = i + 2 < line.length ? line[i + 2] : "";

            if (inBlockComment) {
                if (ch === "*" && next === "/") {
                    inBlockComment = false;
                    i++;
                }
                continue;
            }
            if (inTextBlock) {
                if (ch === "\\") {
                    i++;
                    continue;
                }
                if (ch === '"' && next === '"' && next2 === '"') {
                    inTextBlock = false;
                    i += 2;
                }
                continue;
            }
            if (inString) {
                if (ch === "\\") {
                    i++;
                    continue;
                }
                if (ch === '"') inString = false;
                continue;
            }
            if (inChar) {
                if (ch === "\\") {
                    i++;
                    continue;
                }
                if (ch === "'") inChar = false;
                continue;
            }
            if (ch === "/" && next === "/") break;
            if (ch === "/" && next === "*") {
                inBlockComment = true;
                i++;
                continue;
            }
            if (ch === '"' && next === '"' && next2 === '"') {
                inTextBlock = true;
                i += 2;
                continue;
            }
            if (ch === '"') {
                inString = true;
                continue;
            }
            if (ch === "'") {
                inChar = true;
                continue;
            }
            if (ch === "{") braceDepth++;
            else if (ch === "}") braceDepth = Math.max(0, braceDepth - 1);
        }
    }

    if (!importAfterType) {
        return normalized;
    }

    // Trim leading blank lines from restLines so spacing stays clean
    while (restLines.length > 0 && restLines[0].trim() === "") {
        restLines.shift();
    }

    const sections: string[] = [];
    if (packageLines.length > 0) sections.push(packageLines.join("\n"));
    if (importLines.length > 0) sections.push(importLines.join("\n"));
    if (restLines.length > 0) sections.push(restLines.join("\n"));
    return sections.join("\n\n");
}

/**
 * Returns true if any step places a top-level Java `import` statement after
 * a top-level type declaration (class, interface, @interface, enum, record).
 */
export function hasJavaImportAfterClassInSteps(
    steps: Array<{ stepCode?: string; code?: string }>
): boolean {
    let sawTopLevelType = false;
    let braceDepth = 0;

    for (const step of steps) {
        const chunk = typeof step.stepCode === "string" && step.stepCode.length > 0
            ? step.stepCode
            : typeof step.code === "string"
            ? step.code
            : "";
        const lines = chunk.replace(/\r\n/g, "\n").split("\n");
        for (const line of lines) {
            if (lineHasJavaImport(line) && sawTopLevelType) {
                return true;
            }
            if (lineHasTopLevelJavaTypeDecl(line, braceDepth)) {
                sawTopLevelType = true;
            }
            const scrubbed = line
                .replace(/\/\/.*$/, "")
                .replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g, "");
            for (const ch of scrubbed) {
                if (ch === "{") braceDepth++;
                else if (ch === "}") braceDepth = Math.max(0, braceDepth - 1);
            }
        }
    }
    return false;
}

/**
 * Validates and normalizes a Dictator plan payload returned by Django or Gemini.
 */
export function normalizeAndValidateDictatorPlan(
    raw: any,
    mode: DictatorModeSpec,
    language: string,
    project: string
): {
    valid: boolean;
    reason?: string;
    plan?: {
        programId: string;
        language: string;
        project: string;
        studentCategory: string;
        learningGroup: string;
        practiceLevel: string;
        practiceLevelNumber: DictatorPracticeLevel;
        modeKey: DictatorModeKey;
        primaryFile: string;
        files: Array<{ name: string; content: string; language?: string }>;
        requirements: string[];
        totalSteps: number;
        steps: DictatorStepData[];
    };
} {
    if (!raw || typeof raw !== "object") {
        return { valid: false, reason: "Response is not a JSON object." };
    }

    const rawSteps = Array.isArray(raw.steps) ? raw.steps : [];
    const primaryFile = raw.primaryFile || getDefaultFileNameForLanguage(language);
    const displayLang = getDisplayLanguageName(language);
    const requirements =
        Array.isArray(raw.requirements) && raw.requirements.length > 0
            ? raw.requirements.map((r: any) => String(r).trim()).filter(Boolean)
            : [
                  `${mode.categoryLabel} ${mode.levelLabel} structure`,
                  mode.complexityGoal,
                  "Core algorithm implementation",
                  "Verified runnable output",
              ];

    // Recover full code from either final step or files[]
    let finalCode = "";
    if (rawSteps.length > 0) {
        const last = rawSteps[rawSteps.length - 1];
        if (typeof last?.code === "string" && last.code.trim().length > 0) {
            finalCode = last.code;
        } else {
            finalCode = rawSteps
                .map((s: any) => (typeof s?.stepCode === "string" ? s.stepCode : s?.code || ""))
                .join("\n");
        }
    }
    if (!finalCode.trim() && Array.isArray(raw.files) && raw.files[0]?.content) {
        finalCode = String(raw.files[0].content);
    }

    if (!finalCode.trim() || finalCode.trim().length < 25) {
        return { valid: false, reason: "Generated program code is empty or too short." };
    }

    // Reject obvious placeholder/fake code
    for (const pattern of DUMMY_PLACEHOLDER_PATTERNS) {
        if (pattern.test(finalCode)) {
            return { valid: false, reason: "Generated code contained placeholder boilerplate." };
        }
    }

    // Basic language sanity check for Java + normalize public top-level types & import ordering
    if (displayLang === "Java") {
        finalCode = normalizeJavaImportOrder(normalizeJavaSingleFilePublicTypes(finalCode));
        if (!/\bclass\s+Main\b/.test(finalCode)) {
            return { valid: false, reason: "Generated Java code is missing class Main." };
        }
    }

    // Build normalized progressive steps
    let steps: DictatorStepData[] = [];
    if (rawSteps.length >= 2) {
        let accum = "";
        let javaStepState: JavaScanState | undefined = displayLang === "Java" ? createJavaScanState() : undefined;
        for (let i = 0; i < rawSteps.length; i++) {
            const s = rawSteps[i] || {};
            let rawStepCode = typeof s.stepCode === "string" ? s.stepCode : "";
            let rawCumCode = typeof s.code === "string" ? s.code : "";
            let strippedForStep: Array<{ keyword: string; name: string }> = [];

            if (displayLang === "Java") {
                if (rawStepCode) {
                    const normChunk = normalizeJavaSingleFilePublicTypesWithState(rawStepCode, javaStepState);
                    rawStepCode = normChunk.code;
                    javaStepState = normChunk.state;
                    strippedForStep = normChunk.strippedTypes;
                }
                if (rawCumCode) {
                    const normCum = normalizeJavaSingleFilePublicTypesWithState(rawCumCode);
                    rawCumCode = normCum.code;
                    if (!rawStepCode) {
                        javaStepState = normCum.state;
                        strippedForStep = normCum.strippedTypes;
                    }
                }
            }

            if (rawCumCode && rawCumCode.includes("\n") && rawCumCode.length >= accum.length) {
                accum = rawCumCode;
            } else if (rawStepCode) {
                accum += (accum && !accum.endsWith("\n") ? "\n" : "") + rawStepCode;
            } else if (rawCumCode && rawCumCode.length >= accum.length) {
                accum = rawCumCode;
            }
            const stepCode = rawStepCode || rawCumCode;
            const rawExpected = typeof s.expected === "string" ? s.expected.trim() : "";
            const normExpected =
                displayLang === "Java" && strippedForStep.length > 0
                    ? replaceStrippedPublicTypeText(rawExpected, strippedForStep)
                    : rawExpected;
            // Replace English-only expected labels with actual code line from stepCode
            const looksLikeCode = normExpected.length > 0 && (
                /[;{}()=.<>[\]:+\-*/]/.test(normExpected) ||
                stepCode.includes(normExpected)
            );
            const expected = looksLikeCode ? normExpected : pickExpectedToken(stepCode);

            const applyStripped = (val: string) =>
                displayLang === "Java" && strippedForStep.length > 0
                    ? replaceStrippedPublicTypeText(val, strippedForStep)
                    : val;

            steps.push({
                step: i + 1,
                title: String(s.title || `Step ${i + 1}`),
                concept: String(s.concept || s.title || `Step ${i + 1}`),
                instruction: applyStripped(String(s.instruction || `Type step ${i + 1}: ${expected}`)),
                explanation: String(s.explanation || `${mode.categoryLabel} ${mode.levelLabel} implementation step.`),
                why: String(s.why || mode.architecture),
                example: applyStripped(String(s.example || expected)),
                code: accum,
                stepCode,
                hint: applyStripped(String(s.hint || `Start with: ${expected}`)),
                speech: applyStripped(String(s.speech || `Step ${i + 1}. ${s.title || expected}`)),
                expected,
                type: (["keyword", "identifier", "symbol", "method", "statement", "structure"].includes(s.type)
                    ? s.type
                    : classifyLineType(expected)) as DictatorStepData["type"],
            });
        }
    } else {
        // If backend or AI returned a single giant step, deterministically split it into progressive units
        steps = splitCodeIntoProgressiveSteps(finalCode, language, project, mode, requirements);
    }

    if (steps.length === 0) {
        return { valid: false, reason: "Unable to build teaching steps from generated code." };
    }

    // Issue 3: Never allow Java `import` statements after a top-level class/type declaration
    if (displayLang === "Java") {
        const stepLastCode = steps[steps.length - 1].code || finalCode;
        const orderedCode = normalizeJavaImportOrder(normalizeJavaSingleFilePublicTypes(stepLastCode));
        if (hasJavaImportAfterClassInSteps(steps) || orderedCode !== stepLastCode) {
            finalCode = orderedCode;
            steps = splitCodeIntoProgressiveSteps(orderedCode, language, project, mode, requirements);
            if (steps.length === 0) {
                return { valid: false, reason: "Unable to re-order Java teaching steps." };
            }
        }
    }

    const completeCode = steps[steps.length - 1].code || finalCode;
    const files =
        Array.isArray(raw.files) && raw.files.length > 0
            ? raw.files.map((f: any, idx: number) => {
                  let content = idx === 0 && !f?.content ? completeCode : String(f?.content || "");
                  if (displayLang === "Java" && (idx === 0 || String(f?.name || "") === "Main.java")) {
                      content = normalizeJavaImportOrder(normalizeJavaSingleFilePublicTypes(content));
                  }
                  return {
                      name: String(f?.name || (idx === 0 ? primaryFile : `file_${idx + 1}.txt`)),
                      content,
                      language: f?.language ? String(f.language) : language,
                  };
              })
            : [{ name: primaryFile, content: completeCode, language }];

    const programId = buildDictatorProgramId(language, project, mode.category, mode.practiceLevel);

    return {
        valid: true,
        plan: {
            programId,
            language: displayLang,
            project,
            studentCategory: mode.category.toUpperCase(),
            learningGroup: mode.category.toUpperCase(),
            practiceLevel: `LEVEL ${mode.practiceLevel}`,
            practiceLevelNumber: mode.practiceLevel,
            modeKey: mode.modeKey,
            primaryFile,
            files,
            requirements,
            totalSteps: steps.length,
            steps,
        },
    };
}
