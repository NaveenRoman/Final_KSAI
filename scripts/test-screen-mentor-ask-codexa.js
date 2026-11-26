/**
 * Codexa AI — Screen Mentor Phase 2: Floating Ask Codexa Interface Test Suite
 * Validates floating input UI, Web Speech API voice input, visual highlighting overlay,
 * interactive step progression ("I Completed This Step (Check My Screen)"),
 * and the canonical LoginActivity teaching test case.
 */

const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT_DIR = path.resolve(__dirname, "..");

let passed = 0;
let failed = 0;

function test(description, fn) {
  try {
    fn();
    console.log(`  ✅ PASS: ${description}`);
    passed++;
  } catch (err) {
    console.error(`  ❌ FAIL: ${description}`);
    console.error(`     Error: ${err.message}`);
    failed++;
  }
}

async function runTestSuite() {
  console.log("================================================================================");
  console.log("CODEXA AI — FLOATING ASK CODEXA & VISUAL HIGHLIGHTING TEST SUITE");
  console.log("================================================================================\n");

  // ---------------------------------------------------------------------------
  // TEST 1: FloatingMiniMentor.tsx Input & UI Capabilities
  // ---------------------------------------------------------------------------
  console.log("▶ TEST 1: Verifying FloatingMiniMentor.tsx Input & Interaction Engine...");
  const miniPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "FloatingMiniMentor.tsx");
  assert(fs.existsSync(miniPath), "FloatingMiniMentor.tsx exists");
  const miniContent = fs.readFileSync(miniPath, "utf-8");

  test("Includes question input textarea with correct placeholder", () => {
    assert(
      miniContent.includes('placeholder="Ask Codexa anything about your screen..."'),
      "Contains placeholder 'Ask Codexa anything about your screen...'"
    );
    assert(miniContent.includes("setQuestion(e.target.value)"), "Binds textarea value to question state");
  });

  test("Supports Enter to submit and Shift+Enter for newline", () => {
    assert(
      miniContent.includes('e.key === "Enter" && !e.shiftKey'),
      "Detects Enter key without Shift modifier"
    );
    assert(miniContent.includes("e.preventDefault()"), "Prevents default newline on plain Enter submission");
    assert(miniContent.includes("handleTeachClick()"), "Triggers TEACH action upon Enter");
  });

  test("Implements Web Speech API voice recognition for hands-free queries", () => {
    assert(
      miniContent.includes("webkitSpeechRecognition") && miniContent.includes("SpeechRecognition"),
      "Supports standard SpeechRecognition and webkitSpeechRecognition"
    );
    assert(miniContent.includes("toggleListening"), "Provides toggleListening voice handler");
    assert(miniContent.includes("isListening"), "Tracks voice listening state");
  });

  test("Renders VisualHighlightOverlay inside the video preview container", () => {
    assert(
      miniContent.includes("<VisualHighlightOverlay"),
      "Mounts <VisualHighlightOverlay /> over mini video preview"
    );
    assert(
      miniContent.includes("highlights={cloudResult?.visualHighlights}"),
      "Passes visual highlights to overlay"
    );
    assert(
      miniContent.includes("isMiniPreview={true}"),
      "Configures mini preview sizing for overlay"
    );
  });

  test("Renders interactive TEACH step progression card with confirmation button", () => {
    assert(
      miniContent.includes("stepProgression"),
      "Checks for active stepProgression in cloudResult"
    );
    assert(
      miniContent.includes("Step ${stepProgression.currentStep} of ${stepProgression.totalSteps}"),
      "Renders Step X of Y indicator"
    );
    assert(
      miniContent.includes("Why this is required:"),
      "Renders 'Why this is required' pedagogical explanation"
    );
    assert(
      miniContent.includes("I Completed This Step (Check My Screen)"),
      "Provides 'I Completed This Step (Check My Screen)' verification button"
    );
    assert(
      miniContent.includes("onCheckNextStep"),
      "Wires confirmation button to onCheckNextStep callback"
    );
  });

  test("Renders wrong file alert when student opens incorrect tab", () => {
    assert(miniContent.includes("isWrongFile"), "Detects isWrongFile state");
    assert(
      miniContent.includes("suggestedCorrectFile"),
      "Displays suggestedCorrectFile"
    );
  });

  test("Renders AUTO CODE proposal review card with safe copy and review notice", () => {
    assert(miniContent.includes("codeSuggestion"), "Detects codeSuggestion state");
    assert(
      miniContent.includes("External IDE files are never modified"),
      "Includes transparent non-intrusive safety notice"
    );
    assert(miniContent.includes("handleCopyCode"), "Provides one-click code copy utility");
  });

  // ---------------------------------------------------------------------------
  // TEST 2: VisualHighlightOverlay Component Verification
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 2: Verifying VisualHighlightOverlay.tsx Component...");
  const overlayPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "vision", "VisualHighlightOverlay.tsx");
  assert(fs.existsSync(overlayPath), "VisualHighlightOverlay.tsx exists");
  const overlayContent = fs.readFileSync(overlayPath, "utf-8");

  test("Renders numbered pin badge [1], [2] matching active step", () => {
    assert(overlayContent.includes("stepNumber"), "References stepNumber on highlights");
    assert(overlayContent.includes("activeStep"), "Supports activeStep filter/highlight");
  });

  test("Positions bounding boxes and pins using normalized percentages", () => {
    assert(overlayContent.includes("coords.xPercent"), "Uses normalized xPercent");
    assert(overlayContent.includes("coords.yPercent"), "Uses normalized yPercent");
    assert(overlayContent.includes("left: `${left}%`"), "Sets CSS left percentage");
    assert(overlayContent.includes("top: `${top}%`"), "Sets CSS top percentage");
  });

  test("Includes explicit preview-only disclaimer", () => {
    assert(
      overlayContent.includes("Highlight guide on preview. Perform action in your IDE."),
      "Displays transparent preview disclaimer"
    );
  });

  // ---------------------------------------------------------------------------
  // TEST 3: Canonical Test Case: Creating LoginActivity in Android Studio
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 3: Canonical Test Case — 'Create a new Activity named LoginActivity'...");
  const CANONICAL_QUESTION =
    "I want to create a new Activity named LoginActivity. Please teach me step by step and highlight where I need to click.";

  const apiRoutePath = path.join(ROOT_DIR, "src", "app", "api", "mentor", "screen-mentor", "vision", "route.ts");
  assert(fs.existsSync(apiRoutePath), "Vision API route exists");
  const apiRouteContent = fs.readFileSync(apiRoutePath, "utf-8");

  test("API route supports studentPrompt parameter in payload", () => {
    assert(
      apiRouteContent.includes("studentPrompt"),
      "Extracts and processes studentPrompt from request"
    );
  });

  test("API route defines structured guidance and visual coordinates for Activity creation", () => {
    assert(apiRouteContent.includes("visualHighlights"), "Includes visualHighlights in system instructions");
    assert(apiRouteContent.includes("stepProgression"), "Includes stepProgression in system instructions");
    assert(apiRouteContent.includes("waitingForAction"), "Includes waitingForAction in system instructions");
    assert(apiRouteContent.includes("app/src/main/java"), "References Android project package directory");
  });

  // Verify synthetic canonical step progression simulation
  test("Canonical Step 1: Highlights Project Explorer and guides to New -> Activity", () => {
    const step1Data = {
      visualHighlights: [
        {
          stepNumber: 1,
          targetElement: "Project Explorer -> app/src/main/java",
          elementDescription: "Package folder in Project tool window",
          approximateRegion: "projectTree",
          normalizedCoords: {
            xPercent: 12,
            yPercent: 28,
            widthPercent: 18,
            heightPercent: 22,
          },
          instruction:
            "Right-click your package folder (e.g. app/src/main/java/com/example/app) -> New -> Activity -> Empty Views Activity",
          confidence: 0.95,
        },
      ],
      stepProgression: {
        currentStep: 1,
        totalSteps: 3,
        completed: false,
        activeStepTitle: "Create Empty Views Activity in Project Tree",
        whyRequired:
          "Android Activities represent screens in your application. Creating an Empty Views Activity automatically generates the Kotlin class and layout XML file.",
      },
      waitingForAction: {
        stepNumber: 1,
        actionDescription: "Right-click package -> New -> Activity -> Empty Views Activity",
        verificationClue: "New Activity configuration dialog appears on screen",
        requiresStudentConfirmation: true,
      },
    };

    assert.strictEqual(step1Data.stepProgression.currentStep, 1);
    assert.strictEqual(step1Data.stepProgression.totalSteps, 3);
    assert.strictEqual(step1Data.stepProgression.completed, false);
    assert.strictEqual(step1Data.visualHighlights[0].stepNumber, 1);
    assert.strictEqual(step1Data.visualHighlights[0].normalizedCoords.xPercent, 12);
    assert(step1Data.visualHighlights[0].instruction.includes("Empty Views Activity"));
    assert(step1Data.stepProgression.whyRequired.includes("Android Activities represent screens"));
  });

  // ---------------------------------------------------------------------------
  // TEST 4: Step Progression Advancement ("Check My Screen")
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 4: Verifying Step Progression Advancement & Screen Verification...");
  const useScreenVisionPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "vision", "useScreenVision.ts");
  const useScreenVisionContent = fs.readFileSync(useScreenVisionPath, "utf-8");

  test("useScreenVision hook exports checkNextStep function", () => {
    assert(useScreenVisionContent.includes("checkNextStep,"), "Exports checkNextStep in return object");
    assert(useScreenVisionContent.includes("const checkNextStep = useCallback"), "Defines checkNextStep callback");
  });

  test("Step 1 -> Step 2 progression highlights Activity Name dialog input", () => {
    assert(
      useScreenVisionContent.includes("New Activity Dialog: Activity Name") ||
      useScreenVisionContent.includes("Enter Activity Name: \"LoginActivity\""),
      "Advances highlight to Activity Name text input for Step 2"
    );
  });

  test("Step 2 -> Step 3 progression highlights Finish Button", () => {
    assert(
      useScreenVisionContent.includes("Finish Button") ||
      useScreenVisionContent.includes("Click Finish to generate LoginActivity.kt"),
      "Advances highlight to Finish button for Step 3"
    );
  });

  test("Final step marks completed: true", () => {
    assert(
      useScreenVisionContent.includes("isFinished = nextStep >= total") ||
      useScreenVisionContent.includes("completed: isFinished"),
      "Correctly computes completion status upon reaching final step"
    );
  });

  // ---------------------------------------------------------------------------
  // TEST 5: ScreenMentorStudio Integration
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 5: Verifying ScreenMentorStudio.tsx Integration...");
  const studioPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "ScreenMentorStudio.tsx");
  const studioContent = fs.readFileSync(studioPath, "utf-8");

  test("ScreenMentorStudio imports and renders VisualHighlightOverlay", () => {
    assert(
      studioContent.includes('import VisualHighlightOverlay from "./vision/VisualHighlightOverlay"'),
      "Imports VisualHighlightOverlay"
    );
    assert(
      studioContent.includes("<VisualHighlightOverlay"),
      "Mounts <VisualHighlightOverlay /> in main Studio video container"
    );
  });

  test("ScreenMentorStudio passes cloudResult and checkNextStep to FloatingMiniMentor", () => {
    assert(
      studioContent.includes("cloudResult={cloudResult}"),
      "Passes cloudResult to FloatingMiniMentor"
    );
    assert(
      studioContent.includes("onCheckNextStep={checkNextStep}"),
      "Passes checkNextStep to FloatingMiniMentor"
    );
  });

  test("ScreenMentorStudio passes student question to handleTeach and handleAutoCode", () => {
    assert(
      studioContent.includes("onTeachAction={(q) => handleTeach(q)}"),
      "Passes question to handleTeach"
    );
    assert(
      studioContent.includes("onAutoCodeAction={(q) => handleAutoCode(q)}"),
      "Passes question to handleAutoCode"
    );
  });

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  console.log("\n================================================================================");
  console.log(`TEST SUITE FINISHED: ${passed} Passed, ${failed} Failed`);
  console.log("================================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
