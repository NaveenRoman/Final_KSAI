import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "../..");
const { default: ts } = await import(
  pathToFileURL(path.join(ROOT, "node_modules/typescript/lib/typescript.js")).href
);

function transpileToTemp(relPath) {
  const src = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  const compiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const tmpFile = path.join(
    os.tmpdir(),
    `ksai-teach-test-${path.basename(relPath, ".ts")}-${Date.now()}-${Math.random().toString(16).slice(2)}.mjs`
  );
  fs.writeFileSync(tmpFile, compiled, "utf8");
  return tmpFile;
}

let passed = 0;
function check(cond, name, detail = "") {
  assert.ok(cond, `Assertion failed: ${name}${detail ? ` (${detail})` : ""}`);
  console.log(`  [PASS] ${name}`);
  passed++;
}

async function runTests() {
  console.log("=== Live Teaching Quality Unit & Pipeline Regression Suite (MOCK/STATIC ONLY) ===");
  const tmpMod = transpileToTemp("src/lib/ai/teaching-prompt.ts");

  try {
    const tp = await import(pathToFileURL(tmpMod).href);

    // 1. History normalization across mixed frontend shapes
    const mixedHistory = [
      { sender: "user", text: "Explain operating system" },
      { sender: "ai", text: "1. Process Management: schedules CPU.\n\n2. Memory Management: allocates RAM." },
      { role: "user", content: "Tell me more" },
      { role: "model", content: "Here is deeper coverage of virtual memory and paging." },
      { role: "user", content: "   " },
      null,
    ];
    const norm = tp.normalizeHistory(mixedHistory);
    check(norm.length === 4, "normalizeHistory handles both {sender,text} and {role,content} and drops empties");
    check(
      norm[0].role === "user" && norm[1].role === "model" && norm[2].role === "user" && norm[3].role === "model",
      "normalizeHistory maps sender='ai' and role='model' cleanly"
    );

    // 2. Intent classification covering scenarios A-H
    const osHistory = [
      { role: "user", content: "Explain operating system" },
      {
        role: "model",
        content:
          "1. Process Management: The OS creates, schedules, and terminates processes on the CPU.\n\n2. Memory Management: The OS tracks free and allocated RAM, handles paging, and protects process address spaces.\n\n3. File System Management: Organizes files and directories on storage.",
      },
    ];

    check(tp.classifyTeachingIntent("Explain operating system", "chat", []) === "conceptual", "Scenario A classified as conceptual");
    check(tp.classifyTeachingIntent("Explain TCP/IP architecture", "chat", []) === "conceptual", "Scenario B classified as conceptual");
    check(tp.classifyTeachingIntent("Explain binary search with a program", "chat", []) === "programming", "Scenario C classified as programming");
    check(tp.classifyTeachingIntent("Explain Ohm's law with a numerical example", "chat", []) === "numerical", "Scenario D classified as numerical");
    check(tp.classifyTeachingIntent("Explain more", "chat", osHistory) === "continuation", "Scenario E ('Explain more') classified as continuation");
    check(tp.classifyTeachingIntent("Explain operating system", "chat", osHistory) === "repeat_question", "Scenario F (repeated question) classified as repeat_question");
    check(tp.classifyTeachingIntent("Explain that second point again", "chat", osHistory) === "clarification", "Scenario G ('Explain that second point again') classified as clarification");
    check(tp.classifyTeachingIntent("How does virtual memory prevent crashes?", "chat", osHistory) === "conceptual", "Scenario H (follow-up) keeps conceptual intent with history");

    // 3. Numbered point extraction for clarification
    const points = tp.extractNumberedPoints(osHistory[1].content);
    check(points.length === 3 && points[1].number === 2 && points[1].text.includes("Memory Management"), "extractNumberedPoints isolates Point #2 accurately");
    check(tp.extractReferencedPointNumber("Explain that second point again") === 2, "extractReferencedPointNumber extracts ordinal 2");
    check(tp.extractReferencedPointNumber("Clarify point 3 please") === 3, "extractReferencedPointNumber extracts numeric 3");

    // 4. Prompt quality & anti-truncation checks
    const pA = tp.buildDetailedTeachingPrompt({
      course: "Operating Systems",
      chapter: "Introduction",
      topic: "Operating System",
      question: "Explain operating system",
      mode: "chat",
      history: [],
    });
    check(
      pA.prompt.includes("Clear Definition") &&
        pA.prompt.includes("Real-World Applications") &&
        pA.prompt.includes("Advantages and Disadvantages") &&
        !pA.prompt.includes("2-4 clear paragraphs"),
      "Conceptual prompt requests full engineering-grade depth without 2-4 paragraph cap"
    );

    const pC = tp.buildDetailedTeachingPrompt({
      course: "DSA",
      chapter: "Searching",
      topic: "Binary Search",
      question: "Explain binary search with a program",
      mode: "chat",
    });
    check(
      pC.prompt.includes("Complete Working Code Example") &&
        pC.prompt.includes("Expected Output") &&
        pC.prompt.includes("Line-by-Line Explanation") &&
        pC.prompt.includes("Common Mistakes"),
      "Programming prompt requires code, expected output, line-by-line trace, and common mistakes"
    );

    const pD = tp.buildDetailedTeachingPrompt({
      course: "Electrical Engineering",
      chapter: "DC Circuits",
      topic: "Ohm's Law",
      question: "Explain Ohm's law with a numerical example",
      mode: "chat",
    });
    check(
      pD.prompt.includes("Given Data") &&
        pD.prompt.includes("Formula") &&
        pD.prompt.includes("Substitution") &&
        pD.prompt.includes("Step-by-Step Calculation") &&
        pD.prompt.includes("Final Answer (with Units)"),
      "Numerical prompt requires given data, formula, substitution, calculation, and final answer with units"
    );

    const pE = tp.buildDetailedTeachingPrompt({
      course: "Operating Systems",
      chapter: "Introduction",
      topic: "Operating System",
      question: "Explain more",
      mode: "chat",
      history: osHistory,
    });
    check(
      pE.intent === "continuation" &&
        pE.prompt.includes("Memory Management") &&
        pE.prompt.includes("Do NOT restart the introduction") &&
        pE.prompt.includes("Foundation → Core Concepts → Detailed Working"),
      "Continuation prompt embeds full history, lists prior points, and forbids restarting"
    );

    const pG = tp.buildDetailedTeachingPrompt({
      course: "Operating Systems",
      chapter: "Introduction",
      topic: "Operating System",
      question: "Explain that second point again",
      mode: "chat",
      history: osHistory,
    });
    check(
      pG.intent === "clarification" &&
        pG.prompt.includes("IDENTIFIED POINT #2") &&
        pG.prompt.includes("Memory Management") &&
        pG.prompt.includes("DO NOT RESTART THE ENTIRE LESSON"),
      "Clarification prompt targets exact Point #2 and forbids restarting the lesson"
    );

    const pLive = tp.buildDetailedTeachingPrompt({
      course: "Python",
      chapter: "Functions",
      topic: "Parameters",
      content: "Parameters allow functions to accept inputs.",
      mode: "live-teaching",
      alreadyTaught: ["Introduction to Functions", "Defining a Function"],
    });
    check(
      pLive.prompt.includes("Introduction to Functions") &&
        pLive.prompt.includes("PREVIOUSLY COVERED IN THIS SESSION"),
      "live-teaching prompt passes previously taught units to prevent repeated intros"
    );

    // 5. Repetition detector check
    const prev = ["An operating system is system software that manages computer hardware and software resources and provides common services for computer programs."];
    const dupCheck = tp.measureRepetitionOverlap(prev, prev[0]);
    const freshCheck = tp.measureRepetitionOverlap(
      prev,
      "Preemptive scheduling interrupts a running process after its time quantum expires so waiting processes receive fair processor time."
    );
    check(dupCheck.repeatedParagraphs === 1 && freshCheck.repeatedParagraphs === 0, "measureRepetitionOverlap distinguishes duplicate vs fresh paragraphs");

    // 6. Static pipeline regression guards
    const teachRoute = fs.readFileSync(path.join(ROOT, "src/app/api/teach/route.ts"), "utf8");
    check(
      teachRoute.includes("buildDetailedTeachingPrompt") &&
        !teachRoute.includes("2-4 clear paragraphs") &&
        teachRoute.includes("4096") &&
        teachRoute.includes("finishReason") &&
        teachRoute.includes("GEMINI_LITE_MODEL"),
      "/api/teach uses shared detailed prompt builder, 4096 output tokens, fast non-thinking primary model, and reports finishReason"
    );

    const chatRoute = fs.readFileSync(path.join(ROOT, "src/app/api/ai/chat/route.ts"), "utf8");
    check(
      chatRoute.includes("formatHistoryForPrompt") && chatRoute.includes("2500"),
      "/api/ai/chat includes normalized history and raises maxOutputTokens to 2500"
    );

    const geminiClient = fs.readFileSync(path.join(ROOT, "src/lib/ai/gemini-client.ts"), "utf8");
    check(
      geminiClient.includes("!part?.thought") && geminiClient.includes("finishReason") && geminiClient.includes("truncated"),
      "gemini-client concatenates all non-thought text parts and returns finishReason/truncated metadata"
    );

    const liveTeacher = fs.readFileSync(path.join(ROOT, "src/components/learning/LiveTeacher.tsx"), "utf8");
    check(
      !liveTeacher.includes("currentUnitSentences.slice(0, activeSentenceIndex + 1)") &&
        liveTeacher.includes("alreadyTaughtUnits") &&
        liveTeacher.includes("whitespace-pre-wrap"),
      "LiveTeacher renders full explanation immediately, preserves formatting, and tracks alreadyTaughtUnits"
    );

    const qwenPy = fs.readFileSync(path.join(ROOT, "backend/providers/qwen.py"), "utf8");
    check(
      !qwenPy.includes("220") && qwenPy.includes('OLLAMA_NUM_PREDICT", "2048"'),
      "backend/providers/qwen.py removes 220-token truncation cap"
    );

    const pyTeach = fs.readFileSync(path.join(ROOT, "backend/prompts/teach.py"), "utf8");
    const evalKeyMatches = pyTeach.match(/^\s*"evaluate-checkpoint":/gm) || [];
    check(
      evalKeyMatches.length === 1 && pyTeach.includes('message.get("role") or message.get("sender")'),
      "backend/prompts/teach.py fixes duplicate evaluate-checkpoint key and accepts {role,content} history"
    );

    const orchPy = fs.readFileSync(path.join(ROOT, "backend/orchestrator/orchestrator.py"), "utf8");
    check(
      !orchPy.includes("LESS ANSWERING") && orchPy.includes("ZERO REPETITION"),
      "backend/orchestrator/orchestrator.py removes concise/less-answering constraints"
    );

    // 7. All 5 chapter pages normalize history consistently
    for (const rel of [
      "src/app/courses/c/chapter/[id]/page.tsx",
      "src/app/courses/cpp/chapter/[id]/page.tsx",
      "src/app/courses/java/chapter/[id]/page.tsx",
      "src/app/courses/python/chapter/[id]/page.tsx",
      "src/app/courses/[courseSlug]/chapter/[id]/page.tsx",
    ]) {
      const src = fs.readFileSync(path.join(ROOT, rel), "utf8");
      check(
        src.includes("chatMessages.slice(-12)") && !src.includes("Concise classroom voice") && !src.includes("Do not dump large amounts of information"),
        `${rel} sends last 12 turns and removes short-answer constraints`
      );
    }

    console.log(`\nLIVE_TEACHING_UNIT_TESTS_PASSED=${passed}`);
  } finally {
    try { fs.unlinkSync(tmpMod); } catch {}
  }
}

runTests().catch((err) => {
  console.error("LIVE TEACHING UNIT TEST FAILED:", err);
  process.exit(1);
});
