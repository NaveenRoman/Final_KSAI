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
    hasJavaImportAfterClassInSteps,
    normalizeAndValidateDictatorPlan,
    normalizeDictatorCategory,
    normalizeDictatorPracticeLevel,
    normalizeJavaImportOrder,
    normalizeJavaSingleFilePublicTypes,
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

// 9. Java prompt explicitly enforces single-file Main.java with Main as only public top-level type
await test("Java prompt requires single Main.java file and only Main as public top-level type", () => {
    const mode = resolveDictatorMode({ studentCategory: "advanced", practiceLevel: "1" });
    const prompt = buildDictatorGenerationPrompt({
        language: "java",
        project: "Java Queue",
        mode,
        activeFileName: "Main.java",
    });
    assert.ok(prompt.includes("single `Main.java` file"));
    assert.ok(prompt.includes("ONLY `public` top-level type"));
    assert.ok(prompt.includes("package-private"));
    assert.ok(prompt.includes("public interface Foo"));
    assert.ok(prompt.includes("public enum Status"));
    assert.ok(prompt.includes("public record Pair"));
});

// 10. normalizeJavaSingleFilePublicTypes strips accidental public on non-Main top-level types
await test("normalizeJavaSingleFilePublicTypes handles interface, class, enum, record, @interface, generics, and annotations", () => {
    const input = [
        "import java.util.*;",
        "",
        '// public interface CommentedOut {}',
        '/* public class BlockCommented {} */',
        '@SuppressWarnings("public class InAnnotation")',
        'public interface IQueue<T extends Comparable<T>> {',
        "    public void enqueue(T item);",
        "    public T dequeue();",
        "}",
        "",
        "public /* keep */ abstract class BaseQueue<T> implements IQueue<T> {",
        "    public BaseQueue() {}",
        "    public int size() { return 0; }",
        "}",
        "",
        "public final class HelperQueue<T extends Comparable<T>> extends BaseQueue<T> {",
        "    public static class NestedNode<E> {",
        "        public final E value;",
        "        public NestedNode(E value) { this.value = value; }",
        "    }",
        "    public enum NestedKind { FAST, SAFE }",
        "    public interface NestedCallback { public void onDone(); }",
        "    public record NestedPair<A, B>(A a, B b) {}",
        "    public void enqueue(T item) {}",
        "    public T dequeue() { return null; }",
        "}",
        "",
        "public enum QueueStatus { EMPTY, READY, FULL }",
        "",
        "public record QueueItem<T>(int id, T payload) {}",
        "",
        "public @interface QueueTag { String value() default \"ok\"; }",
        "",
        "public class Main {",
        "    public static class MainNested {",
        "        public void greet() {",
        '            String s = "public class FakeInString {}";',
        '            String tb = """',
        "                public enum FakeInTextBlock {}",
        '                """;',
        "            char brace = '{';",
        "            System.out.println(s + tb + brace);",
        "        }",
        "    }",
        "    public static void main(String[] args) {",
        "        new MainNested().greet();",
        "    }",
        "}",
    ].join("\n");

    const out = normalizeJavaSingleFilePublicTypes(input);

    // Stripped top-level non-Main declarations
    assert.ok(out.includes("\ninterface IQueue<T extends Comparable<T>> {"), "public interface must be normalized");
    assert.ok(!out.includes("\npublic interface IQueue"), "public interface IQueue must not remain");
    assert.ok(out.includes("\n/* keep */ abstract class BaseQueue<T>"), "public abstract class must be normalized preserving comment");
    assert.ok(out.includes("\nfinal class HelperQueue<T extends Comparable<T>>"), "public final class must be normalized");
    assert.ok(out.includes("\nenum QueueStatus { EMPTY, READY, FULL }"), "public enum must be normalized");
    assert.ok(out.includes("\nrecord QueueItem<T>(int id, T payload) {}"), "public record must be normalized");
    assert.ok(out.includes("\n@interface QueueTag {"), "public @interface must be normalized");

    // Preserved Main, annotations, comments, strings, text blocks, methods, constructors, and nested types
    assert.ok(out.includes("\npublic class Main {"), "public class Main must remain public");
    assert.ok(out.includes('@SuppressWarnings("public class InAnnotation")'), "annotation string must be preserved");
    assert.ok(out.includes("// public interface CommentedOut {}"), "line comment must be preserved");
    assert.ok(out.includes("/* public class BlockCommented {} */"), "block comment must be preserved");
    assert.ok(out.includes('String s = "public class FakeInString {}";'), "string literal must be preserved");
    assert.ok(out.includes("public enum FakeInTextBlock {}"), "text block content must be preserved");
    assert.ok(out.includes("public void enqueue(T item);"), "interface method must stay public");
    assert.ok(out.includes("public BaseQueue() {}"), "constructor must stay public");
    assert.ok(out.includes("public int size() { return 0; }"), "method must stay public");
    assert.ok(out.includes("public static class NestedNode<E> {"), "nested class must stay public");
    assert.ok(out.includes("public final E value;"), "nested field must stay public");
    assert.ok(out.includes("public enum NestedKind { FAST, SAFE }"), "nested enum must stay public");
    assert.ok(out.includes("public interface NestedCallback"), "nested interface must stay public");
    assert.ok(out.includes("public record NestedPair<A, B>(A a, B b) {}"), "nested record must stay public");
    assert.ok(out.includes("public static class MainNested {"), "nested class inside Main must stay public");
    assert.ok(out.includes("public static void main(String[] args) {"), "main method must stay public");
});

// 11. normalizeAndValidateDictatorPlan tracks braceDepth across stepCode chunks
await test("normalizeAndValidateDictatorPlan normalizes top-level public interface step while keeping nested public class", () => {
    const mode = resolveDictatorMode({ studentCategory: "advanced", practiceLevel: "1" });
    const raw = {
        primaryFile: "Main.java",
        steps: [
            {
                step: 1,
                title: "Define Queue Interface",
                stepCode: "public interface IQueue<T> {\n    public void enqueue(T item);\n}\n\n",
                code: "public interface IQueue<T> {\n    public void enqueue(T item);\n}\n\n",
                expected: "public interface IQueue<T> {",
                example: "public interface IQueue<T> {",
                hint: "Type public interface IQueue<T> {",
                instruction: "Declare public interface IQueue<T> {",
            },
            {
                step: 2,
                title: "Open Main Class",
                stepCode: "public class Main {\n",
                code: "public interface IQueue<T> {\n    public void enqueue(T item);\n}\n\npublic class Main {\n",
                expected: "public class Main {",
            },
            {
                step: 3,
                title: "Add Nested Helper",
                stepCode: "    public static class Node<T> {\n        public T val;\n    }\n",
                code: "public interface IQueue<T> {\n    public void enqueue(T item);\n}\n\npublic class Main {\n    public static class Node<T> {\n        public T val;\n    }\n",
                expected: "public static class Node<T> {",
            },
            {
                step: 4,
                title: "Add Main Method",
                stepCode: "    public static void main(String[] args) {\n        System.out.println(\"OK\");\n    }\n}\n",
                code: "public interface IQueue<T> {\n    public void enqueue(T item);\n}\n\npublic class Main {\n    public static class Node<T> {\n        public T val;\n    }\n    public static void main(String[] args) {\n        System.out.println(\"OK\");\n    }\n}\n",
                expected: "public static void main(String[] args) {",
            },
        ],
    };

    const res = normalizeAndValidateDictatorPlan(raw, mode, "java", "Java Queue");
    assert.equal(res.valid, true, res.reason);
    const { steps, files } = res.plan;

    // Step 1 stripped everywhere including expected/hint/instruction/example
    assert.ok(steps[0].stepCode.startsWith("interface IQueue<T> {"));
    assert.ok(steps[0].stepCode.includes("public void enqueue(T item);"));
    assert.equal(steps[0].expected, "interface IQueue<T> {");
    assert.equal(steps[0].example, "interface IQueue<T> {");
    assert.ok(!steps[0].hint.includes("public interface IQueue"));
    assert.ok(!steps[0].instruction.includes("public interface IQueue"));

    // Step 2 keeps public class Main
    assert.ok(steps[1].stepCode.includes("public class Main {"));

    // Step 3 keeps public on nested class inside Main even though stepCode starts inside braceDepth 1
    assert.ok(steps[2].stepCode.includes("public static class Node<T> {"));
    assert.equal(steps[2].expected, "public static class Node<T> {");

    // Final file content also normalized
    assert.ok(files[0].content.startsWith("interface IQueue<T> {"));
    assert.ok(files[0].content.includes("public class Main {"));
    assert.ok(files[0].content.includes("public static class Node<T> {"));
});

// 12. Issue 3 — Java prompt enforces strict 6-part teaching order
await test("Java prompt enforces strict import-before-class teaching order", () => {
    const mode = resolveDictatorMode({ studentCategory: "beginner", practiceLevel: "1" });
    const prompt = buildDictatorGenerationPrompt({
        language: "java",
        project: "Java Queue",
        mode,
        activeFileName: "Main.java",
    });
    assert.ok(prompt.includes("STRICT TEACHING ORDER"));
    assert.ok(prompt.includes("ALL `import` statements MUST be placed in Step 1"));
    assert.ok(prompt.includes("NEVER place an `import` after a top-level class declaration"));
});

// 13. Issue 3 — normalizeJavaImportOrder hoists stray imports above classes cleanly
await test("normalizeJavaImportOrder hoists stray top-level imports and preserves comments/strings/package", () => {
    const badJava = [
        "package demo.app;",
        "",
        "public class Main {",
        "    public static void main(String[] args) {",
        '        String fake = "import java.fake.*;";',
        "        // import java.commented.*;",
        "        Queue<String> q = new LinkedList<>();",
        "        System.out.println(q + fake);",
        "    }",
        "}",
        "import java.util.*;",
        "import static java.lang.System.out;",
        "import java.util.*;",
    ].join("\n");

    const fixed = normalizeJavaImportOrder(badJava);
    const pkgIdx = fixed.indexOf("package demo.app;");
    const impUtilIdx = fixed.indexOf("import java.util.*;");
    const impStaticIdx = fixed.indexOf("import static java.lang.System.out;");
    const classIdx = fixed.indexOf("public class Main {");

    assert.ok(pkgIdx >= 0 && pkgIdx < impUtilIdx, "package must come before imports");
    assert.ok(impUtilIdx < classIdx, "import java.util.* must come before public class Main");
    assert.ok(impStaticIdx < classIdx, "static import must come before public class Main");
    assert.equal(fixed.split("import java.util.*;").length - 1, 1, "duplicate imports must be deduplicated");
    assert.ok(fixed.includes('String fake = "import java.fake.*;";'), "string literal must be preserved");
    assert.ok(fixed.includes("// import java.commented.*;"), "comment must be preserved");
    assert.equal(normalizeJavaImportOrder(fixed), fixed, "normalizeJavaImportOrder must be idempotent");
});

// 14. Issue 3 — normalizeAndValidateDictatorPlan detects & fixes import-after-class step order
await test("normalizeAndValidateDictatorPlan reorders steps when AI places import after class declaration", () => {
    const mode = resolveDictatorMode({ studentCategory: "beginner", practiceLevel: "1" });
    const badPlan = {
        primaryFile: "Main.java",
        steps: [
            {
                step: 1,
                title: "Setup Main Class",
                stepCode: "public class Main {\n    public static void main(String[] args) {\n",
                code: "public class Main {\n    public static void main(String[] args) {\n",
                expected: "public class Main {",
            },
            {
                step: 2,
                title: "Import Queue and Initialize",
                stepCode: "import java.util.*;\n        Queue<String> q = new LinkedList<>();\n        q.add(\"A\");\n        System.out.println(q);\n    }\n}\n",
                code: "public class Main {\n    public static void main(String[] args) {\nimport java.util.*;\n        Queue<String> q = new LinkedList<>();\n        q.add(\"A\");\n        System.out.println(q);\n    }\n}\n",
                expected: "import java.util.*;",
            },
        ],
    };

    assert.equal(hasJavaImportAfterClassInSteps(badPlan.steps), true, "detector must catch import after class");

    const res = normalizeAndValidateDictatorPlan(badPlan, mode, "java", "Java Queue");
    assert.equal(res.valid, true, res.reason);
    assert.equal(hasJavaImportAfterClassInSteps(res.plan.steps), false, "normalized steps must have zero imports after class");

    const finalCode = res.plan.steps[res.plan.steps.length - 1].code;
    assert.ok(
        finalCode.indexOf("import java.util.*;") < finalCode.indexOf("public class Main"),
        "final code must place import before public class Main"
    );
    assert.ok(res.plan.steps[0].stepCode.includes("import java.util.*;"), "Step 1 must include import java.util.*");
});

// 15. Issues 1 & 2 — Static behavioral contract verification for Next validation, Finish & Verify, and session preservation
await test("AIResultPanel, DictatorEngine, and DictatorPlanner enforce validation blocking and session preservation", () => {
    const engineSrc = fs.readFileSync(path.join(root, "src/components/editor/dictator/DictatorEngine.ts"), "utf8");
    assert.ok(engineSrc.includes("The editor is empty. Complete all teaching units before clicking Finish & Verify."), "validateCompleteProgram must reject empty editor");
    assert.ok(engineSrc.includes("finalExpectedTokens.length"), "validateCompleteProgram must verify final unit tokens");

    const plannerSrc = fs.readFileSync(path.join(root, "src/components/editor/dictator/DictatorPlanner.ts"), "utf8");
    assert.ok(plannerSrc.includes("export class DictatorRequestError"), "Planner must export DictatorRequestError");
    assert.ok(plannerSrc.includes("res.status === 429 ||"), "Planner must classify 429/502/503/504/timeouts as retryable");

    const panelSrc = fs.readFileSync(path.join(root, "src/components/editor/AIResultPanel.tsx"), "utf8");
    assert.ok(panelSrc.includes("if (!currentCode.trim())"), "nextDictatorStep must explicitly block empty editor");
    assert.ok(panelSrc.includes("if (!validation.correct)"), "nextDictatorStep must block both error and incomplete/typing states");
    assert.ok(!panelSrc.includes("if (!validation.correct && validation.status === \"error\")"), "old bypass check must be gone");
    assert.ok(panelSrc.includes("Click 'Finish & Verify' to run final verification before completing."), "final Insert Step Code must require Finish & Verify");
    assert.ok(panelSrc.includes("isMidSessionSwitch"), "startDictatorSession must preserve active session on mid-session switch");
    assert.ok(panelSrc.includes("Could not switch mode — current session preserved"), "UI must show preserved-session retry banner on switch failure");
    assert.ok(panelSrc.includes("dictatorSwitching && dictatorPendingModeKey === modeSpec.modeKey"), "duplicate switch clicks must be guarded");
    assert.ok(panelSrc.includes("prevDictatorStep"), "Previous navigation must remain available");
});

console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
if (failed > 0) process.exit(1);
