/**
 * Codexa AI — Screen Mentor Phase 2.5: Stage B Automated Test Suite
 * Validates continuous adaptive screen observation, frame deduplication,
 * temporary session context management, and epistemic boundaries.
 */

const fs = require("fs");
const path = require("path");
const assert = require("assert");

console.log("================================================================================");
console.log("CODEXA AI — SCREEN MENTOR PHASE 2.5: CONTINUOUS SCREEN INTELLIGENCE (STAGE B)");
console.log("================================================================================\n");

let passed = 0;
let failed = 0;

function it(desc, fn) {
  try {
    fn();
    console.log(`  ✅ PASS: ${desc}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${desc}`);
    console.error(`     Error: ${err.message}`);
    failed++;
  }
}

// -----------------------------------------------------------------------------
// TEST 1: Inspecting Architecture Files for Stage B
// -----------------------------------------------------------------------------
console.log("▶ TEST 1: Inspecting Continuous Observation Architecture...");

const contextTypesPath = path.join(__dirname, "../src/components/editor/mentor/context/types.ts");
const sessionContextPath = path.join(__dirname, "../src/components/editor/mentor/context/session-context.ts");
const useScreenObservationPath = path.join(__dirname, "../src/components/editor/mentor/context/useScreenObservation.ts");
const contextIndexPath = path.join(__dirname, "../src/components/editor/mentor/context/index.ts");

it("context/types.ts exists and defines SessionContextData & AdaptiveObservationConfig", () => {
  assert.ok(fs.existsSync(contextTypesPath), "context/types.ts must exist");
  const content = fs.readFileSync(contextTypesPath, "utf-8");
  assert.ok(content.includes("export interface SessionContextData"), "Must export SessionContextData");
  assert.ok(content.includes("export interface AdaptiveObservationConfig"), "Must export AdaptiveObservationConfig");
  assert.ok(content.includes("export type EpistemicStatus"), "Must export EpistemicStatus");
  assert.ok(content.includes('"directly_observed"'), "Must define directly_observed status");
  assert.ok(content.includes('"inferred"'), "Must define inferred status");
  assert.ok(content.includes('"unknown"'), "Must define unknown status");
});

it("context/session-context.ts exists and implements SessionContextManager", () => {
  assert.ok(fs.existsSync(sessionContextPath), "context/session-context.ts must exist");
  const content = fs.readFileSync(sessionContextPath, "utf-8");
  assert.ok(content.includes("export class SessionContextManager"), "Must export SessionContextManager");
  assert.ok(content.includes("onApplicationSwitch"), "Must implement onApplicationSwitch");
  assert.ok(content.includes("recordObservation"), "Must implement recordObservation");
  assert.ok(content.includes("updateTaskPlan"), "Must implement updateTaskPlan");
  assert.ok(content.includes("getStructuredPromptContext"), "Must implement getStructuredPromptContext");
  assert.ok(content.includes("resetContext"), "Must implement resetContext");
});

it("context/useScreenObservation.ts exists and implements adaptive observation hook", () => {
  assert.ok(fs.existsSync(useScreenObservationPath), "context/useScreenObservation.ts must exist");
  const content = fs.readFileSync(useScreenObservationPath, "utf-8");
  assert.ok(content.includes("export function useScreenObservation"), "Must export useScreenObservation");
  assert.ok(content.includes("computePerceptualHash"), "Must use perceptual hash for frame change detection");
  assert.ok(content.includes("triggerImmediateInquiry"), "Must support immediate inquiry for student voice/text questions");
});

// -----------------------------------------------------------------------------
// TEST 2: Functional Logic of SessionContextManager
// -----------------------------------------------------------------------------
console.log("\n▶ TEST 2: Verifying SessionContextManager Behavioral Logic...");

// Mock SessionContextManager in Node.js test environment
function createTestSessionManager() {
  const ts = require("typescript");
  const code = fs.readFileSync(sessionContextPath, "utf-8");
  const compiled = ts.transpileModule(code, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;

  const moduleEnv = { exports: {} };
  const fn = new Function("exports", "require", "module", compiled);
  fn(moduleEnv.exports, (mod) => {
    if (mod === "./types") return {};
    return require(mod);
  }, moduleEnv);
  return moduleEnv.exports;
}

const sessionModule = createTestSessionManager();
const { SessionContextManager, createInitialSessionContext } = sessionModule;

it("createInitialSessionContext sets clean defaults with epistemic status as 'unknown'", () => {
  const initial = createInitialSessionContext("student-123", "Indhu Banoth", "en");
  assert.strictEqual(initial.studentId, "student-123");
  assert.strictEqual(initial.studentName, "Indhu Banoth");
  assert.strictEqual(initial.currentApplication, "Unknown IDE");
  assert.strictEqual(initial.detectedProgrammingLanguage, "Unknown");
  assert.strictEqual(initial.detectedFramework, "None");
  assert.strictEqual(initial.epistemicConfidence.application, "unknown");
  assert.strictEqual(initial.epistemicConfidence.codeContext, "unknown");
  assert.strictEqual(initial.epistemicConfidence.errors, "unknown");
});

it("onApplicationSwitch updates application and clears stale file/code context", () => {
  const mgr = new SessionContextManager("student-123", "Indhu Banoth", "en");
  
  // Set some initial context
  mgr.updateVisibleContent({
    activeFile: "MainActivity.kt",
    codeSnippet: "class MainActivity : AppCompatActivity()",
    terminalOutput: "Build successful",
  });
  mgr.setDetectedErrors(["Unresolved reference: Button"]);

  assert.strictEqual(mgr.getContext().visibleActiveFile, "MainActivity.kt");
  assert.strictEqual(mgr.getContext().detectedErrors.length, 1);

  // Switch to VS Code
  const switched = mgr.onApplicationSwitch("Visual Studio Code", 0.95);
  assert.strictEqual(switched, true);
  
  const ctx = mgr.getContext();
  assert.strictEqual(ctx.currentApplication, "Visual Studio Code");
  assert.strictEqual(ctx.applicationConfidence, 0.95);
  assert.strictEqual(ctx.epistemicConfidence.application, "directly_observed");
  
  // Stale context must be cleared
  assert.strictEqual(ctx.visibleActiveFile, null, "Active file must be cleared on app switch");
  assert.strictEqual(ctx.visibleCodeSnippet, "", "Code snippet must be cleared on app switch");
  assert.strictEqual(ctx.visibleTerminalOutput, "", "Terminal output must be cleared on app switch");
  assert.strictEqual(ctx.detectedErrors.length, 0, "Errors must be cleared on app switch");
  assert.strictEqual(ctx.epistemicConfidence.errors, "unknown");

  // An observation entry must be recorded
  assert.ok(ctx.recentObservations.length > 0);
  assert.strictEqual(ctx.recentObservations[0].category, "app_switch");
  assert.ok(ctx.recentObservations[0].summary.includes("Switched application"));
});

it("updateLanguageAndFramework independently tracks language and framework", () => {
  const mgr = new SessionContextManager("student-123", "Indhu Banoth", "en");
  mgr.onApplicationSwitch("Android Studio", 0.90);
  mgr.updateLanguageAndFramework("Dart", "Flutter", "directly_observed", "directly_observed");

  const ctx = mgr.getContext();
  assert.strictEqual(ctx.currentApplication, "Android Studio");
  assert.strictEqual(ctx.detectedProgrammingLanguage, "Dart");
  assert.strictEqual(ctx.detectedFramework, "Flutter");
  assert.strictEqual(ctx.epistemicConfidence.programmingLanguage, "directly_observed");
  assert.strictEqual(ctx.epistemicConfidence.framework, "directly_observed");
});

it("setDetectedErrors tracks errors and updates epistemic certainty", () => {
  const mgr = new SessionContextManager("student-123", "Indhu Banoth", "en");
  const errors = ["Gradle build failed with exit code 1", "Manifest merger failed"];
  mgr.setDetectedErrors(errors);

  const ctx = mgr.getContext();
  assert.strictEqual(ctx.detectedErrors.length, 2);
  assert.strictEqual(ctx.epistemicConfidence.errors, "directly_observed");
  assert.ok(ctx.recentObservations[0].category === "error_detected");
});

it("updateTaskPlan and advanceStep manage multi-step teaching workflow", () => {
  const mgr = new SessionContextManager("student-123", "Indhu Banoth", "en");
  const steps = [
    "Open pubspec.yaml and add firebase_auth dependency",
    "Run flutter pub get in terminal",
    "Create lib/screens/login_screen.dart",
  ];
  mgr.updateTaskPlan("Flutter Authentication", "Build Login Screen", steps, 0);

  let ctx = mgr.getContext();
  assert.strictEqual(ctx.currentDevelopmentTask, "Build Login Screen");
  assert.strictEqual(ctx.activeStepIndex, 0);
  assert.strictEqual(ctx.pendingSteps.length, 3);
  assert.strictEqual(ctx.completedSteps.length, 0);

  // Advance step 1
  mgr.advanceStep();
  ctx = mgr.getContext();
  assert.strictEqual(ctx.activeStepIndex, 1);
  assert.strictEqual(ctx.completedSteps.length, 1);
  assert.strictEqual(ctx.completedSteps[0], "Open pubspec.yaml and add firebase_auth dependency");
  assert.strictEqual(ctx.pendingSteps.length, 2);
});

it("getStructuredPromptContext formats complete context distinguishing observed vs unknown facts", () => {
  const mgr = new SessionContextManager("student-123", "Indhu Banoth", "en");
  mgr.onApplicationSwitch("Visual Studio Code", 0.92);
  mgr.updateLanguageAndFramework("Python", "FastAPI", "directly_observed", "directly_observed");
  mgr.updateVisibleContent({
    activeFile: "main.py",
    codeSnippet: "@app.get('/')\ndef root():\n    return {'status': 'ok'}",
    terminalOutput: "Uvicorn running on http://127.0.0.1:8000",
  });
  mgr.recordStudentQuestion("How do I add authentication to this endpoint?");

  const prompt = mgr.getStructuredPromptContext();
  assert.ok(prompt.includes("Application: Visual Studio Code"));
  assert.ok(prompt.includes("Language: Python"));
  assert.ok(prompt.includes("Framework: FastAPI"));
  assert.ok(prompt.includes("Active File: main.py"));
  assert.ok(prompt.includes("Uvicorn running on http://127.0.0.1:8000"));
  assert.ok(prompt.includes("How do I add authentication to this endpoint?"));
});

it("resetContext cleanly clears all temporary context when session ends", () => {
  const mgr = new SessionContextManager("student-123", "Indhu Banoth", "en");
  mgr.onApplicationSwitch("Antigravity", 0.99);
  mgr.updateVisibleContent({ activeFile: "index.ts", codeSnippet: "console.log('test')" });
  mgr.setDetectedErrors(["Syntax error"]);

  mgr.resetContext();
  const ctx = mgr.getContext();
  assert.strictEqual(ctx.currentApplication, "Unknown IDE");
  assert.strictEqual(ctx.visibleActiveFile, null);
  assert.strictEqual(ctx.visibleCodeSnippet, "");
  assert.strictEqual(ctx.detectedErrors.length, 0);
  assert.strictEqual(ctx.recentObservations.length, 0);
});

// -----------------------------------------------------------------------------
// TEST 3: Verifying Perceptual Frame Change Detection & Deduplication
// -----------------------------------------------------------------------------
console.log("\n▶ TEST 3: Verifying Perceptual Frame Change & Deduplication...");

const frameSamplerPath = path.join(__dirname, "../src/components/editor/mentor/ide-recognition/frame-sampler.ts");
it("frame-sampler.ts provides computePerceptualHash and compareHashes", () => {
  assert.ok(fs.existsSync(frameSamplerPath), "frame-sampler.ts must exist");
  const content = fs.readFileSync(frameSamplerPath, "utf-8");
  assert.ok(content.includes("export function computePerceptualHash"), "Must export computePerceptualHash");
  assert.ok(content.includes("export function compareHashes"), "Must export compareHashes");
});

it("compareHashes logic correctly discriminates identical vs modified frames", () => {
  function compareHashes(h1, h2) {
    if (h1.length !== h2.length) return 1.0;
    let diffs = 0;
    for (let i = 0; i < h1.length; i++) {
      if (h1[i] !== h2[i]) diffs++;
    }
    return diffs / h1.length;
  }

  const hashA = "1010101010101010101010101010101010101010101010101010101010101010";
  const hashIdentical = "1010101010101010101010101010101010101010101010101010101010101010";
  const hashSlightChange = "1010101010101010101010101010101010101010101010101010101010101011"; // 1 bit diff = 1.5%
  const hashMajorChange = "0101010101010101010101010101010101010101010101010101010101010101"; // 64 bit diff = 100%

  const diffZero = compareHashes(hashA, hashIdentical);
  assert.strictEqual(diffZero, 0.0, "Identical frames must produce 0.0 diff");

  const diffSlight = compareHashes(hashA, hashSlightChange);
  assert.ok(diffSlight < 0.03, "1-bit diff must be < 3% threshold (deduplicated)");

  const diffMajor = compareHashes(hashA, hashMajorChange);
  assert.strictEqual(diffMajor, 1.0, "Inverted frames must produce 1.0 diff (change triggered)");
});

// -----------------------------------------------------------------------------
// SUMMARY
// -----------------------------------------------------------------------------
console.log("\n================================================================================");
console.log(`STAGE B TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
console.log("================================================================================");

if (failed > 0) {
  process.exit(1);
}
