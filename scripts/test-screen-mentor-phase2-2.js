/**
 * Automated Verification Suite for Codexa AI — Screen Mentor Phase 2.2: IDE Recognition Engine
 * Includes:
 * 1. Android Studio representative recognition with track label and text tokens.
 * 2. FOUNDER'S REAL-WORLD CASE: Android Studio on Entire Screen with generic label and zero text tokens (pure visual geometry).
 * 3. Microsoft Visual Studio representative recognition with Solution Explorer / Error List.
 * 4. Visual Studio Code representative recognition with Activity Bar / Problems.
 * 5. Unrelated application rejection (Browser / Media Player) to Unknown IDE (< 65%).
 * 6. Ambiguous and low-quality input handling with Unknown IDE fallback.
 * 7. Perceptual hash frame deduplication.
 * 8. Chrome Document Picture-in-Picture (useDocumentPiP) and FloatingMiniMentor verification.
 * 9. Entire Desktop and Window capture support in useScreenCapture and ScreenMentorStudio.
 * 10. TEACH and AUTO CODE UI actions and safe integration points.
 */

const fs = require("fs");
const path = require("path");

const ROOT_DIR = path.resolve(__dirname, "..");

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

async function runTestSuite() {
  console.log("================================================================================");
  console.log("CODEXA AI — SCREEN MENTOR PHASE 2.2 RECOGNITION & PRODUCT REFINEMENTS");
  console.log("================================================================================\n");

  const ts = require("typescript");
  function loadTs(relPath) {
    const fullPath = path.join(ROOT_DIR, relPath);
    const code = fs.readFileSync(fullPath, "utf-8");
    const compiled = ts.transpileModule(code, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    const m = { exports: {} };
    new Function("exports", "require", "module", compiled)(
      m.exports,
      (mod) => {
        if (mod.startsWith(".")) {
          const res = path.resolve(path.dirname(fullPath), mod);
          const resTs = res.endsWith(".ts") ? res : res + ".ts";
          if (fs.existsSync(resTs)) {
            return loadTs(path.relative(ROOT_DIR, resTs));
          }
        }
        return require(mod);
      },
      m
    );
    return m.exports;
  }

  const { classifyIDE } = loadTs("src/components/editor/mentor/ide-recognition/recognition-engine.ts");
  const { compareHashes } = loadTs("src/components/editor/mentor/ide-recognition/frame-sampler.ts");

  // ---------------------------------------------------------------------------
  // TEST 1: Representative Android Studio Recognition (Metadata + Tokens)
  // ---------------------------------------------------------------------------
  console.log("▶ TEST 1: Representative Android Studio Recognition (Tokens + Label)...");
  const androidStudioContext = {
    width: 1920,
    height: 1080,
    trackLabel: "MyApplication [C:\\Users\\Dev\\AndroidStudioProjects\\MyApplication] - Android Studio",
    displaySurface: "window",
    textClues: [
      "Logcat",
      "Gradle: MyApplication:app:compileDebugKotlin",
      "Device Manager",
      "AndroidManifest.xml",
      "res/layout/activity_main.xml",
      "Running Devices - Pixel 8 Pro API 34",
    ],
  };

  const asResult = classifyIDE(androidStudioContext);
  console.log(`   Result: ${asResult.ideName} (Confidence: ${Math.round(asResult.confidence * 100)}%)`);
  assert(asResult.ideName === "Android Studio", "Identifies Android Studio accurately");
  assert(asResult.status === "recognized", "Recognition status is 'recognized'");
  assert(asResult.confidence >= 0.75, `Confidence meets high certainty benchmark (${asResult.confidence} >= 0.75)`);
  assert(
    asResult.evidence.some((e) => e.toLowerCase().includes("android studio")),
    "Evidence documents Android Studio signature"
  );

  // ---------------------------------------------------------------------------
  // TEST 2: FOUNDER'S REAL-WORLD CASE (Entire Desktop, Generic Label, Zero Tokens)
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 2: FOUNDER'S CASE — Android Studio via Pure Visual Geometry (No Label, No OCR)...");
  const width = 200;
  const height = 200;
  const pixelData = new Uint8ClampedArray(width * height * 4);

  // Fill with JetBrains Darcula background (#1E1F22: 30, 31, 34)
  for (let i = 0; i < width * height; i++) {
    pixelData[i * 4] = 30;
    pixelData[i * 4 + 1] = 31;
    pixelData[i * 4 + 2] = 34;
    pixelData[i * 4 + 3] = 255;
  }

  // Draw Left vertical toolstrip (x in [0, 20], all y: #2B2D30: 43, 45, 48)
  for (let y = 0; y < height; y++) {
    for (let x = 10; x <= 20; x++) {
      const idx = (y * width + x) * 4;
      pixelData[idx] = 43;
      pixelData[idx + 1] = 45;
      pixelData[idx + 2] = 48;
    }
  }

  // Draw Right vertical toolstrip (x in [180, 195], all y: #2B2D30: 43, 45, 48)
  for (let y = 0; y < height; y++) {
    for (let x = 180; x <= 195; x++) {
      const idx = (y * width + x) * 4;
      pixelData[idx] = 43;
      pixelData[idx + 1] = 45;
      pixelData[idx + 2] = 48;
    }
  }

  // Draw Top Toolbar Green Run Button Cluster (y in [5, 12], x in [90, 110]: green #499C54)
  for (let y = 5; y <= 12; y++) {
    for (let x = 90; x <= 110; x++) {
      const idx = (y * width + x) * 4;
      pixelData[idx] = 60;
      pixelData[idx + 1] = 160;
      pixelData[idx + 2] = 80;
    }
  }

  // Draw Bottom toolstrip (y in [185, 195], all x: #2B2D30)
  for (let y = 185; y <= 195; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      pixelData[idx] = 43;
      pixelData[idx + 1] = 45;
      pixelData[idx + 2] = 48;
    }
  }

  const founderContext = {
    width,
    height,
    trackLabel: "screen:0:0", // Generic sanitized browser label
    displaySurface: "monitor", // Entire Screen sharing
    pixelData,
    textClues: [], // Zero OCR tokens available
  };

  const founderResult = classifyIDE(founderContext);
  console.log(`   Result: ${founderResult.ideName} (Confidence: ${Math.round(founderResult.confidence * 100)}%)`);
  assert(founderResult.ideName === "Android Studio", "Accurately identifies Android Studio from pure visual geometry");
  assert(founderResult.status === "recognized", "Status is 'recognized'");
  assert(founderResult.confidence >= 0.80, `Confidence exceeds 80% benchmark (${founderResult.confidence} >= 0.80)`);
  assert(
    founderResult.evidence.some((e) => e.includes("dual tool window stripes")),
    "Evidence detects JetBrains dual tool window stripes"
  );
  assert(
    founderResult.evidence.some((e) => e.includes("Run / Hammer green button cluster")),
    "Evidence detects Android Studio top toolbar Run button cluster"
  );

  // ---------------------------------------------------------------------------
  // TEST 3: Representative Microsoft Visual Studio Recognition
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 3: Representative Microsoft Visual Studio Recognition...");
  const visualStudioContext = {
    width: 1920,
    height: 1080,
    trackLabel: "ContosoApp - Microsoft Visual Studio (Administrator)",
    displaySurface: "window",
    textClues: [
      "Solution Explorer",
      "Error List",
      "Package Manager Console",
      "Build Solution (Ctrl+Shift+B)",
      "ContosoApp.sln",
      "Debug Any CPU",
      "Output - Build",
    ],
  };

  const vsResult = classifyIDE(visualStudioContext);
  console.log(`   Result: ${vsResult.ideName} (Confidence: ${Math.round(vsResult.confidence * 100)}%)`);
  assert(vsResult.ideName === "Microsoft Visual Studio", "Identifies Microsoft Visual Studio accurately");
  assert(vsResult.status === "recognized", "Recognition status is 'recognized'");
  assert(vsResult.confidence >= 0.75, `Confidence meets high certainty benchmark (${vsResult.confidence} >= 0.75)`);

  // ---------------------------------------------------------------------------
  // TEST 4: Representative Visual Studio Code Recognition
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 4: Representative Visual Studio Code Recognition...");
  const vsCodeContext = {
    width: 1920,
    height: 1080,
    trackLabel: "server.ts - knowledgestream-ai - Visual Studio Code",
    displaySurface: "window",
    textClues: [
      "EXPLORER",
      "PROBLEMS",
      "SOURCE CONTROL",
      "RUN AND DEBUG",
      "EXTENSIONS",
      "settings.json",
      "Terminal 1: bash",
    ],
  };

  const vscResult = classifyIDE(vsCodeContext);
  console.log(`   Result: ${vscResult.ideName} (Confidence: ${Math.round(vscResult.confidence * 100)}%)`);
  assert(vscResult.ideName === "Visual Studio Code", "Identifies Visual Studio Code accurately");
  assert(vscResult.status === "recognized", "Recognition status is 'recognized'");
  assert(vscResult.confidence >= 0.75, `Confidence meets high certainty benchmark (${vscResult.confidence} >= 0.75)`);

  // ---------------------------------------------------------------------------
  // TEST 5: Unrelated Application Rejection (Browser / Media Player)
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 5: Testing Unrelated Application (Browser / Media Player)...");
  const browserContext = {
    width: 1920,
    height: 1080,
    trackLabel: "Google Chrome - New Tab",
    displaySurface: "window",
    textClues: [
      "google chrome",
      "https://www.google.com",
      "Search Google or type a URL",
      "Bookmarks bar",
      "Extensions",
    ],
  };

  const browserResult = classifyIDE(browserContext);
  console.log(`   Result: ${browserResult.ideName} (Confidence: ${Math.round(browserResult.confidence * 100)}%)`);
  assert(browserResult.ideName === "Unknown IDE", "Rejects browser and returns 'Unknown IDE'");
  assert(browserResult.status === "unknown", "Status is 'unknown'");
  assert(browserResult.confidence < 0.65, `Confidence is below threshold (${browserResult.confidence} < 0.65)`);

  // ---------------------------------------------------------------------------
  // TEST 6: Ambiguous and Low-Quality Screenshots
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 6: Testing Ambiguous and Low-Quality Screenshots...");
  const ambiguousContext = {
    width: 640,
    height: 480,
    trackLabel: "window:14088:0",
    displaySurface: "window",
    textClues: ["File", "Edit", "View", "Help", "Cancel", "OK"],
  };

  const ambiguousResult = classifyIDE(ambiguousContext);
  console.log(`   Result: ${ambiguousResult.ideName} (Confidence: ${Math.round(ambiguousResult.confidence * 100)}%)`);
  assert(ambiguousResult.ideName === "Unknown IDE", "Falls back to 'Unknown IDE' for ambiguous windows");
  assert(ambiguousResult.status === "unknown", "Status is 'unknown'");
  assert(ambiguousResult.confidence < 0.65, `Confidence is guarded (${ambiguousResult.confidence} < 0.65)`);

  // ---------------------------------------------------------------------------
  // TEST 7: Perceptual Hash Frame Deduplication
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 7: Testing Perceptual Hash Deduplication...");
  const hashA = "1111000011110000111100001111000011110000111100001111000011110000";
  const hashIdentical = "1111000011110000111100001111000011110000111100001111000011110000";
  const hashDifferent = "0000111100001111000011110000111100001111000011110000111100001111";

  const diffIdentical = compareHashes(hashA, hashIdentical);
  const diffDistinct = compareHashes(hashA, hashDifferent);

  assert(diffIdentical === 0.0, "Identical frames produce 0.0 difference ratio");
  assert(diffDistinct === 1.0, "Inverted frames produce 1.0 difference ratio");

  // ---------------------------------------------------------------------------
  // TEST 8: Document Picture-in-Picture & FloatingMiniMentor Component
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 8: Inspecting Document PiP & FloatingMiniMentor Architecture...");
  const pipHookPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "useDocumentPiP.ts");
  assert(fs.existsSync(pipHookPath), "useDocumentPiP.ts exists");

  const pipContent = fs.readFileSync(pipHookPath, "utf-8");
  assert(pipContent.includes("documentPictureInPicture"), "Implements Chrome documentPictureInPicture API");
  assert(pipContent.includes("requestPiPWindow"), "Exports requestPiPWindow method");
  assert(pipContent.includes("closePiPWindow"), "Exports closePiPWindow method");

  const miniMentorPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "FloatingMiniMentor.tsx");
  assert(fs.existsSync(miniMentorPath), "FloatingMiniMentor.tsx exists");

  const miniContent = fs.readFileSync(miniMentorPath, "utf-8");
  assert(miniContent.includes("createPortal"), "Supports React Portal rendering into PiP window");
  assert(miniContent.includes("TEACH"), "Provides TEACH action button");
  assert(miniContent.includes("AUTO CODE"), "Provides AUTO CODE action button");
  assert(miniContent.includes("onTogglePause") && miniContent.includes("onStopSharing"), "Provides Pause and Stop stream controls");

  // ---------------------------------------------------------------------------
  // TEST 9: Entire Desktop Capture Support
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 9: Inspecting Entire Desktop Capture Support...");
  const capturePath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "useScreenCapture.ts");
  const captureContent = fs.readFileSync(capturePath, "utf-8");
  assert(captureContent.includes('preferredSurface: "monitor" | "window" = "monitor"'), "startCapture defaults to 'monitor' for Entire Desktop sharing");
  assert(captureContent.includes("selfBrowserSurface"), "Configures selfBrowserSurface to prevent browser feedback loops");

  const studioPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "ScreenMentorStudio.tsx");
  const studioContent = fs.readFileSync(studioPath, "utf-8");
  assert(studioContent.includes("Share Entire Desktop"), "Studio UI renders primary 'Share Entire Desktop' option");
  assert(studioContent.includes("Share Window"), "Studio UI preserves secondary 'Share Window' option");
  assert(studioContent.includes("Float over Desktop"), "Studio UI provides Float over Desktop PiP toggle");

  // ---------------------------------------------------------------------------
  // TEST 10: TEACH and AUTO CODE Safe Event Integration
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 10: Inspecting TEACH and AUTO CODE Event Integration...");
  const pagePath = path.join(ROOT_DIR, "src", "app", "editor", "page.tsx");
  const pageContent = fs.readFileSync(pagePath, "utf-8");
  assert(pageContent.includes("codexa-screen-mentor-teach"), "EditorLayout listens for codexa-screen-mentor-teach event");
  assert(pageContent.includes("codexa-screen-mentor-autocode"), "EditorLayout listens for codexa-screen-mentor-autocode event");

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  console.log("\n================================================================================");
  console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("================================================================================");

  if (failed > 0) {
    process.exit(1);
  } else {
    process.exit(0);
  }
}

runTestSuite().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});
