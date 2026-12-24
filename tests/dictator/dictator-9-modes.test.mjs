/**
 * Codenthra AI Dictator — 9-Mode Unit, Contract & Progression Test Suite
 * Run with: node --experimental-strip-types tests/dictator/dictator-9-modes.test.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../..");

const {
    DICTATOR_CATEGORIES,
    DICTATOR_PRACTICE_LEVELS,
    DICTATOR_MODE_SPECS,
    buildDictatorGenerationPrompt,
    buildDictatorProgramId,
    normalizeAndValidateDictatorPlan,
    normalizeDictatorCategory,
    normalizeDictatorPracticeLevel,
    parseDictatorAiJson,
    resolveDictatorMode,
    splitCodeIntoProgressiveSteps,
} = await import(new URL("../../src/lib/ai/dictator-modes.ts", import.meta.url).href);

let passed = 0;
let failed = 0;

async function test(name, fn) {
    try {
        await fn();
        passed++;
        console.log(`  PASS  ${name}`);
    } catch (err) {
        failed++;
        console.error(`  FAIL  ${name}`);
        console.error(`        ${err.message}`);
    }
}

console.log("\n=== Codenthra AI Dictator — 9-Mode Unit & Contract Tests ===");

// 1. All 9 modes defined & distinct
await test("All 9 Difficulty x Level combinations exist and have distinct rules", () => {
    const expectedKeys = [];
    for (const c of DICTATOR_CATEGORIES) {
        for (const l of DICTATOR_PRACTICE_LEVELS) {
            expectedKeys.push(`${c}_l${l}`);
        }
    }
    assert.equal(expectedKeys.length, 9);
    assert.equal(Object.keys(DICTATOR_MODE_SPECS).length, 9);

    const archSet = new Set();
    const angleSet = new Set();
    const ruleSet = new Set();
    for (const key of expectedKeys) {
        const spec = DICTATOR_MODE_SPECS[key];
        assert.ok(spec, `Missing spec for ${key}`);
        assert.equal(spec.modeKey, key);
        archSet.add(spec.architecture);
        angleSet.add(spec.exampleAngle);
        ruleSet.add(spec.challengeRule);
    }
    assert.equal(archSet.size, 9, "All 9 architectures must be unique");
    assert.equal(angleSet.size, 9, "All 9 example angles must be unique");
    assert.equal(ruleSet.size, 9, "All 9 challenge rules must be unique");
});

// 2. Normalization edge cases (including "LEVEL 2" never falling into Level 3)
await test("normalizeDictatorCategory and normalizeDictatorPracticeLevel handle messy inputs", () => {
    assert.equal(normalizeDictatorCategory("BEGINNER"), "beginner");
    assert.equal(normalizeDictatorCategory(" Intermediate "), "intermediate");
    assert.equal(normalizeDictatorCategory("ADV"), "advanced");
    assert.equal(normalizeDictatorCategory("", "intermediate_l2"), "intermediate");
    assert.equal(normalizeDictatorCategory("", "advanced_l3"), "advanced");

    assert.equal(normalizeDictatorPracticeLevel("1"), "1");
    assert.equal(normalizeDictatorPracticeLevel("2"), "2");
    assert.equal(normalizeDictatorPracticeLevel("3"), "3");
    assert.equal(normalizeDictatorPracticeLevel("LEVEL 2"), "2");
    assert.equal(normalizeDictatorPracticeLevel("L2"), "2");
    assert.equal(normalizeDictatorPracticeLevel(" 2 "), "2");
    assert.equal(normalizeDictatorPracticeLevel(3), "3");
    assert.equal(normalizeDictatorPracticeLevel("LEVEL 1"), "1");
    assert.equal(normalizeDictatorPracticeLevel("", "intermediate_l2"), "2");
    assert.equal(normalizeDictatorPracticeLevel(undefined, "advanced_l3"), "3");
    assert.equal(normalizeDictatorPracticeLevel("invalid"), "1");
});

// 3. resolveDictatorMode for every combination
await test("resolveDictatorMode maps all 9 combinations accurately", () => {
    for (const c of DICTATOR_CATEGORIES) {
        for (const l of DICTATOR_PRACTICE_LEVELS) {
            const m1 = resolveDictatorMode({ studentCategory: c, practiceLevel: l });
            assert.equal(m1.category, c);
            assert.equal(m1.practiceLevel, l);
            assert.equal(m1.modeKey, `${c}_l${l}`);

            const m2 = resolveDictatorMode({ learningGroup: c.toUpperCase(), practiceLevel: `LEVEL ${l}` });
            assert.equal(m2.modeKey, `${c}_l${l}`);

            const m3 = resolveDictatorMode({ level: `${c}_l${l}` });
            assert.equal(m3.modeKey, `${c}_l${l}`);
        }
    }
});

// 4. All 9 prompts are distinct and carry exact mode contract
await test("buildDictatorGenerationPrompt produces 9 distinct prompts for Java Queue", () => {
    const prompts = new Map();
    for (const c of DICTATOR_CATEGORIES) {
        for (const l of DICTATOR_PRACTICE_LEVELS) {
            const mode = resolveDictatorMode({ studentCategory: c, practiceLevel: l });
            const p = buildDictatorGenerationPrompt({
                language: "java",
                project: "Java Queue",
                mode,
                activeFileName: "Main.java",
            });
            assert.ok(p.includes(`Mode Key: ${mode.modeKey}`));
            assert.ok(p.includes(`Student Category: ${c.toUpperCase()}`));
            assert.ok(p.includes(`Practice Level: LEVEL ${l}`));
            assert.ok(p.includes("public class Main"));
            assert.ok(p.includes(mode.architecture));
            assert.ok(!prompts.has(p), `Duplicate prompt detected for ${mode.modeKey}`);
            prompts.set(p, mode.modeKey);
        }
    }
    assert.equal(prompts.size, 9);
});

// 5. Progressive splitter creates multi-step cumulative units with real code expected tokens
await test("splitCodeIntoProgressiveSteps builds multi-step cumulative units with real code tokens", () => {
    const javaSample = [
        "import java.util.Stack;",
        "",
        "public class Main {",
        "    public static void main(String[] args) {",
        "        Stack<Integer> stack = new Stack<>();",
        "        stack.push(10);",
        "        stack.push(20);",
        "        System.out.println(stack.pop());",
        "    }",
        "}",
    ].join("\n");

    const mode = resolveDictatorMode({ studentCategory: "beginner", practiceLevel: "1" });
    const steps = splitCodeIntoProgressiveSteps(javaSample, "java", "Stack Basics", mode);
    assert.ok(steps.length >= 2, `Expected >=2 steps, got ${steps.length}`);

    const lastCode = steps[steps.length - 1].code;
    assert.ok(lastCode.includes("import java.util.Stack;"));
    assert.ok(lastCode.includes("public class Main"));
    assert.ok(lastCode.includes("stack.push(20);"));
    assert.equal(steps.map((s) => s.stepCode).join(""), lastCode, "stepCode chunks must concatenate to final code");

    for (const s of steps) {
        assert.ok(s.expected.length > 0);
        assert.ok(s.stepCode.includes(s.expected) || /[;{}()=.]/.test(s.expected), `Expected token should be real code, got: ${s.expected}`);
    }
});

// 6. Validator auto-splits single-step plans and rejects placeholders/wrong language
await test("normalizeAndValidateDictatorPlan auto-splits 1-step plans and rejects dummy placeholders", () => {
    const mode = resolveDictatorMode({ studentCategory: "intermediate", practiceLevel: "2" });
    const singleStep = {
        steps: [
            {
                step: 1,
                title: "Stack Initialization",
                stepCode: "import java.util.Stack;\n\npublic class Main {\n    public static void main(String[] args) {\n        Stack<Integer> s = new Stack<>();\n        s.push(5);\n        System.out.println(s.peek());\n    }\n}\n",
                expected: "Stack Initialization",
            },
        ],
    };
    const okRes = normalizeAndValidateDictatorPlan(singleStep, mode, "java", "Stack");
    assert.equal(okRes.valid, true);
    assert.ok(okRes.plan.steps.length >= 2, "Single-step plan must be auto-split");
    assert.equal(okRes.plan.modeKey, "intermediate_l2");
    assert.equal(okRes.plan.studentCategory, "INTERMEDIATE");
    assert.equal(okRes.plan.practiceLevel, "LEVEL 2");
    assert.equal(okRes.plan.practiceLevelNumber, "2");
    assert.equal(okRes.plan.programId, buildDictatorProgramId("java", "Stack", "intermediate", "2"));

    const dummyRes = normalizeAndValidateDictatorPlan(
        {
            steps: [
                {
                    stepCode: 'public class Main { public static void main(String[] args) { System.out.println("Executing Queue solution"); } }',
                },
            ],
        },
        mode,
        "java",
        "Queue"
    );
    assert.equal(dummyRes.valid, false, "Placeholder boilerplate must be rejected");

    const noMainRes = normalizeAndValidateDictatorPlan(
        {
            steps: [
                { stepCode: "class Helper { int value = 1; void show() { System.out.println(value); } }" },
            ],
        },
        mode,
        "java",
        "Helper"
    );
    assert.equal(noMainRes.valid, false, "Java program without class Main must be rejected");
});

// 7. JSON parser strips markdown fences
await test("parseDictatorAiJson handles plain and fenced JSON", () => {
    const plain = parseDictatorAiJson('{"steps":[{"step":1}]}');
    assert.equal(plain.steps.length, 1);

    const fenced = parseDictatorAiJson('```json\n{"modeKey":"advanced_l3","steps":[]}\n```');
    assert.equal(fenced.modeKey, "advanced_l3");

    assert.equal(parseDictatorAiJson("not json at all"), null);
});

// 8. Static wiring audit across route, context, planner, panel, and MonacoEditor
await test("Frontend & API files wire canonical 9-mode state, abort, stale guards, and progression", () => {
    const routeSrc = fs.readFileSync(path.join(root, "src/app/api/ai/dictator/route.ts"), "utf8");
    assert.ok(routeSrc.includes("hasExplicitCategory"), "route.ts must guard against DB overriding explicit category");
    assert.ok(routeSrc.includes("hasExplicitPracticeLevel"), "route.ts must guard against DB overriding explicit practice level");
    assert.ok(routeSrc.includes("callGeminiWithResilience"), "route.ts must invoke genuine Gemini when Django unavailable");
    assert.ok(routeSrc.includes("modeMatches"), "route.ts must verify Django returned mode matches requested mode");
    assert.ok(routeSrc.includes("activeFileContent: \"\""), "route.ts must clear old code on fresh plan request");

    const ctxSrc = fs.readFileSync(path.join(root, "src/components/editor/AIResultContext.tsx"), "utf8");
    assert.ok(ctxSrc.includes("dictatorCategory"), "Context must own dictatorCategory");
    assert.ok(ctxSrc.includes("dictatorPracticeLevel"), "Context must own dictatorPracticeLevel");
    assert.ok(ctxSrc.includes("dictatorActiveModeKey"), "Context must own dictatorActiveModeKey");
    assert.ok(ctxSrc.includes("dictatorError"), "Context must own dictatorError");

    const plannerSrc = fs.readFileSync(path.join(root, "src/components/editor/dictator/DictatorPlanner.ts"), "utf8");
    assert.ok(plannerSrc.includes("signal,"), "Planner must pass AbortSignal to fetch");
    assert.ok(plannerSrc.includes("returnedMode.modeKey !== modeSpec.modeKey"), "Planner must reject mismatched backend mode");
    assert.ok(!plannerSrc.includes("const fallbackSteps = createDictatorPlan"), "Planner must not silently fake success on API failure");

    const panelSrc = fs.readFileSync(path.join(root, "src/components/editor/AIResultPanel.tsx"), "utf8");
    assert.ok(!panelSrc.includes("const [dictatorLevel"), "Dead dictatorLevel state must be removed");
    assert.ok(panelSrc.includes("dictatorAbortRef.current.abort()"), "Panel must abort in-flight request when switching");
    assert.ok(panelSrc.includes("Finish & Verify"), "Panel must not show Program Finished before final unit is verified");
    assert.ok(panelSrc.includes("setDictatorUnits([])"), "Panel must clear stale units before loading new combination");

    const monacoSrc = fs.readFileSync(path.join(root, "src/components/editor/MonacoEditor.tsx"), "utf8");
    assert.ok(monacoSrc.includes("scheduledSessionId !== latestSessionIdRef.current"), "Monaco debounce timer must guard against stale session");
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
