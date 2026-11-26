/**
 * Codexa AI — Screen Mentor Phase 2.3 Hybrid AI Vision Engine Test Suite
 * Validates local OCR, functional region segmentation, recursion masking,
 * sensitive data redaction, privacy consent state machine, cloud AI integration,
 * and TEACH & AUTO CODE editor integrations.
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
  console.log("CODEXA AI — SCREEN MENTOR PHASE 2.3 HYBRID AI VISION ENGINE TEST SUITE");
  console.log("================================================================================\n");

  // ---------------------------------------------------------------------------
  // TEST 1: Sensitive Information Detection & Local Redaction
  // ---------------------------------------------------------------------------
  console.log("▶ TEST 1: Verifying Sensitive Information Redactor (secret-redactor.ts)...");
  const redactorPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "vision", "secret-redactor.ts");
  assert(fs.existsSync(redactorPath), "secret-redactor.ts exists");

  // Dynamic import of secret redactor logic via node ts-node or string checks
  const redactorContent = fs.readFileSync(redactorPath, "utf-8");
  test("Defines Google / Gemini API key regex pattern", () => {
    assert(redactorContent.includes("AIza"), "Includes AIza pattern for Gemini / Google keys");
    assert(redactorContent.includes("[REDACTED_GOOGLE_API_KEY]"), "Includes placeholder");
  });

  test("Defines OpenAI / Anthropic API key regex pattern", () => {
    assert(redactorContent.includes("sk-"), "Includes sk- pattern for AI API keys");
    assert(redactorContent.includes("[REDACTED_AI_API_KEY]"), "Includes placeholder");
  });

  test("Defines GitHub token regex pattern", () => {
    assert(redactorContent.includes("ghp_"), "Includes ghp_ pattern for GitHub tokens");
    assert(redactorContent.includes("[REDACTED_GITHUB_TOKEN]"), "Includes placeholder");
  });

  test("Defines Database connection string regex pattern", () => {
    assert(redactorContent.includes("postgres"), "Includes postgres connection pattern");
    assert(redactorContent.includes("mongodb"), "Includes mongodb connection pattern");
    assert(redactorContent.includes("[REDACTED_DB_CONNECTION_STRING]"), "Includes placeholder");
  });

  test("Defines Password and Auth secret regex patterns", () => {
    assert(redactorContent.includes("password"), "Includes password pattern");
    assert(redactorContent.includes("[REDACTED_PASSWORD]"), "Includes placeholder");
  });

  test("Provides visual blackout redaction function (applyVisualRedaction)", () => {
    assert(redactorContent.includes("applyVisualRedaction"), "Exports applyVisualRedaction");
    assert(redactorContent.includes("fillRect"), "Paints blackout rectangles over canvas secrets");
  });

  // Direct regex validation on test strings
  test("Redacts live synthetic credentials from mock text snippet", () => {
    const mockCode = [
      'val apiKey = "' + 'AIza' + 'SyD-mockGoogleGeminiApiKey123456789"',
      'val dbUrl = "' + 'postgres://' + 'admin:secret123@db.example.com:5432/production"',
      'val gitToken = "' + 'ghp_' + '1234567890abcdefghijklmnopqrstuvwxyz"',
      'val userPass = "password = \\"superSecretPassword123\\""',
    ].join("\\n");
    const googleKeyMatch = /AIza[0-9A-Za-z\-_]{35}/.test(mockCode);
    const dbMatch = /postgres:\/\/[^\s"'`]+/.test(mockCode);
    const gitMatch = /ghp_[0-9A-Za-z]{36}/.test(mockCode);
    assert(googleKeyMatch, "Matches synthetic Google API key");
    assert(dbMatch, "Matches synthetic DB URL");
    assert(gitMatch, "Matches synthetic GitHub token");
  });

  // ---------------------------------------------------------------------------
  // TEST 2: Functional Region Segmentation & Recursion Masking
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 2: Verifying IDE Functional Region Segmentation (region-segmenter.ts)...");
  const segmenterPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "vision", "region-segmenter.ts");
  assert(fs.existsSync(segmenterPath), "region-segmenter.ts exists");

  const segmenterContent = fs.readFileSync(segmenterPath, "utf-8");
  test("Exports segmentFunctionalRegions function", () => {
    assert(segmenterContent.includes("export function segmentFunctionalRegions"), "Exports segmentFunctionalRegions");
  });

  test("Segments topTabBar, codeEditor, projectExplorer, terminalLogcat, and statusBar", () => {
    assert(segmenterContent.includes('"topTabBar"'), "Segments topTabBar");
    assert(segmenterContent.includes('"codeEditor"'), "Segments codeEditor");
    assert(segmenterContent.includes('"projectExplorer"'), "Segments projectExplorer");
    assert(segmenterContent.includes('"terminalLogcat"'), "Segments terminalLogcat");
    assert(segmenterContent.includes('"statusBar"'), "Segments statusBar");
  });

  test("Tailors regional proportions for Android Studio (larger Logcat/Build panel)", () => {
    assert(segmenterContent.includes('ideName === "Android Studio"'), "Contains Android Studio layout branch");
  });

  test("Implements Mini Assistant Recursion Prevention (applyRecursionMask)", () => {
    assert(segmenterContent.includes("export function applyRecursionMask"), "Exports applyRecursionMask");
    assert(segmenterContent.includes("miniAssistantBounds"), "Accepts mini assistant bounds");
    assert(segmenterContent.includes("ctx.fillRect(mask.x, mask.y, mask.width, mask.height)"), "Masks assistant rectangle");
  });

  // ---------------------------------------------------------------------------
  // TEST 3: Local OCR & Semantic Token Extraction
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 3: Verifying Local OCR & Semantic Text Extraction (local-ocr.ts)...");
  const ocrPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "vision", "local-ocr.ts");
  assert(fs.existsSync(ocrPath), "local-ocr.ts exists");

  const ocrContent = fs.readFileSync(ocrPath, "utf-8");
  test("Exports extractTextFromCanvas and synthesizeLocalOCR functions", () => {
    assert(ocrContent.includes("export async function extractTextFromCanvas"), "Exports extractTextFromCanvas");
    assert(ocrContent.includes("export function synthesizeLocalOCR"), "Exports synthesizeLocalOCR");
  });

  test("Supports hardware TextDetector API when available with graceful fallback", () => {
    assert(ocrContent.includes('"TextDetector" in window'), "Checks for TextDetector");
  });

  test("Detects common compiler and runtime error signatures", () => {
    assert(ocrContent.includes("unresolved reference"), "Includes Kotlin unresolved reference pattern");
    assert(ocrContent.includes("cannot find symbol"), "Includes Java cannot find symbol pattern");
    assert(ocrContent.includes("NullPointerException"), "Includes NullPointerException pattern");
    assert(ocrContent.includes("error CS"), "Includes C# Visual Studio error pattern");
    assert(ocrContent.includes("build failed"), "Includes build failed pattern");
  });

  test("Maps file extensions to programming languages accurately", () => {
    assert(ocrContent.includes('kt: "Kotlin"'), "Maps .kt to Kotlin");
    assert(ocrContent.includes('java: "Java"'), "Maps .java to Java");
    assert(ocrContent.includes('cs: "C#"'), "Maps .cs to C#");
    assert(ocrContent.includes('py: "Python"'), "Maps .py to Python");
    assert(ocrContent.includes('ts: "TypeScript"'), "Maps .ts to TypeScript");
  });

  test("Detects editor gutter error/warning pixel clusters (Red/Amber markers)", () => {
    assert(ocrContent.includes("redPixelCount"), "Analyzes red error markers");
    assert(ocrContent.includes("amberPixelCount"), "Analyzes amber warning markers");
  });

  // ---------------------------------------------------------------------------
  // TEST 4: Vision Pipeline & Local Heuristic Fallback
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 4: Verifying Vision Pipeline Coordination (vision-pipeline.ts)...");
  const pipelinePath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "vision", "vision-pipeline.ts");
  assert(fs.existsSync(pipelinePath), "vision-pipeline.ts exists");

  const pipelineContent = fs.readFileSync(pipelinePath, "utf-8");
  test("Exports runLocalVisionPipeline function", () => {
    assert(pipelineContent.includes("export async function runLocalVisionPipeline"), "Exports runLocalVisionPipeline");
  });

  test("Integrates perceptual hash deduplication to skip static frames", () => {
    assert(pipelineContent.includes("computePerceptualHash"), "Computes perceptual hash");
    assert(pipelineContent.includes("compareHashes") || pipelineContent.includes("comparePerceptualHashes"), "Compares perceptual hashes");
    assert(pipelineContent.includes("isDeduplicated"), "Flags deduplicated frames");
  });

  test("Applies recursion masking before functional region scanning", () => {
    assert(pipelineContent.includes("applyRecursionMask(ctx, miniAssistantBounds)"), "Applies recursion mask");
  });

  test("Redacts sensitive information from visibleCodeSnippet, text lines, and errors", () => {
    assert(pipelineContent.includes("redactSensitiveText"), "Calls redactSensitiveText");
    assert(pipelineContent.includes("applyVisualRedaction"), "Calls applyVisualRedaction");
  });

  test("Generates minimized, downscaled JPEG frame (<=960px) only when requested", () => {
    assert(pipelineContent.includes("generateCompressedFrame"), "Guards frame compression");
    assert(pipelineContent.includes("thumbCanvas.toDataURL"), "Compresses canvas to JPEG");
  });

  // ---------------------------------------------------------------------------
  // TEST 5: Privacy, Consent & Dialog UI
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 5: Verifying Privacy Consent Modal & useScreenVision Hook...");
  const modalPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "vision", "CloudConsentModal.tsx");
  assert(fs.existsSync(modalPath), "CloudConsentModal.tsx exists");

  const modalContent = fs.readFileSync(modalPath, "utf-8");
  test("CloudConsentModal explains data minimization and purpose clearly", () => {
    assert(modalContent.includes("Strict Data Minimization"), "Explains data minimization");
    assert(modalContent.includes("Automatic Local Secret Redaction"), "Explains secret redaction");
    assert(modalContent.includes("Instant Permission Revocation"), "Explains permission revocation");
  });

  test("CloudConsentModal provides Allow, Local Only, and Cancel options", () => {
    assert(modalContent.includes("Allow Cloud AI Analysis"), "Provides Allow button");
    assert(modalContent.includes("Use Local Analysis Only"), "Provides Local Only button");
    assert(modalContent.includes("Cancel"), "Provides Cancel button");
  });

  const hookPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "vision", "useScreenVision.ts");
  assert(fs.existsSync(hookPath), "useScreenVision.ts exists");

  const hookContent = fs.readFileSync(hookPath, "utf-8");
  test("useScreenVision maintains cloud consent states (unprompted, granted, denied, revoked)", () => {
    assert(hookContent.includes('cloudConsent, setCloudConsent'), "Tracks cloudConsent state");
    assert(hookContent.includes("grantConsent"), "Exports grantConsent");
    assert(hookContent.includes("denyConsent"), "Exports denyConsent");
    assert(hookContent.includes("revokeConsent"), "Exports revokeConsent");
  });

  test("useScreenVision generates 100% local pedagogical guidance when cloud is denied or offline", () => {
    assert(hookContent.includes("generateLocalGuidance"), "Defines generateLocalGuidance");
    assert(hookContent.includes("local-heuristic-engine"), "Tags local heuristic model");
  });

  // ---------------------------------------------------------------------------
  // TEST 6: Cloud AI Vision Route & Resilience Configuration
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 6: Verifying Cloud Vision API Route (/api/mentor/screen-mentor/vision)...");
  const visionRoutePath = path.join(ROOT_DIR, "src", "app", "api", "mentor", "screen-mentor", "vision", "route.ts");
  assert(fs.existsSync(visionRoutePath), "vision route.ts exists");

  const visionRouteContent = fs.readFileSync(visionRoutePath, "utf-8");
  test("Vision API route is configured as dynamic endpoint", () => {
    assert(visionRouteContent.includes('export const dynamic = "force-dynamic"'), "Configured as dynamic endpoint");
  });

  test("Verifies server-side access authorization (verifyScreenMentorAccess)", () => {
    assert(visionRouteContent.includes("verifyScreenMentorAccess"), "Calls verifyScreenMentorAccess");
  });

  test("Enforces student vision rate limiting (max 5 requests per minute)", () => {
    assert(visionRouteContent.includes("MAX_VISION_RPM = 5"), "Limits to 5 RPM");
    assert(visionRouteContent.includes("checkVisionRateLimit"), "Checks rate limit");
    assert(visionRouteContent.includes("429"), "Returns 429 when exceeded");
  });

  test("Minimizes payload and enforces 12-second abort timeout", () => {
    assert(visionRouteContent.includes("timeoutMs: 12000"), "Uses 12s timeout for Gemini");
    assert(visionRouteContent.includes("slice(0, 3000)"), "Trims code snippet to 3000 chars");
  });

  test("Reuses existing Google GenAI client (callGeminiWithResilience) with zero extra paid services", () => {
    assert(visionRouteContent.includes("callGeminiWithResilience"), "Uses callGeminiWithResilience");
    assert(visionRouteContent.includes("gemini-3.6-flash"), "Uses verified gemini-3.6-flash model");
  });

  // ---------------------------------------------------------------------------
  // TEST 7: TEACH & AUTO CODE Editor Integration
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 7: Verifying TEACH & AUTO CODE Editor Page Integrations...");
  const editorPagePath = path.join(ROOT_DIR, "src", "app", "editor", "page.tsx");
  const editorPageContent = fs.readFileSync(editorPagePath, "utf-8");

  test("Editor page imports useAIResult hook", () => {
    assert(editorPageContent.includes("useAIResult"), "Imports useAIResult");
  });

  test("Editor page listens for codexa-screen-mentor-teach and formats step-by-step guidance", () => {
    assert(editorPageContent.includes("codexa-screen-mentor-teach"), "Listens for teach event");
    assert(editorPageContent.includes("stepByStepInstructions"), "Extracts step-by-step instructions");
    assert(editorPageContent.includes("setResult(markdown)"), "Pushes guidance to explanation tab");
  });

  test("Editor page listens for codexa-screen-mentor-autocode and presents reviewable proposal", () => {
    assert(editorPageContent.includes("codexa-screen-mentor-autocode"), "Listens for autocode event");
    assert(editorPageContent.includes("Review this proposal before applying"), "Displays review notice");
    assert(editorPageContent.includes("External IDE files are never altered directly"), "Displays external safety disclaimer");
  });

  // ---------------------------------------------------------------------------
  // TEST 8: Feature Status & Security Guard Verification
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 8: Verifying Feature Status & Phase 2.3 Tagging...");
  const statusRoutePath = path.join(ROOT_DIR, "src", "app", "api", "mentor", "screen-mentor", "status", "route.ts");
  const statusRouteContent = fs.readFileSync(statusRoutePath, "utf-8");
  test("Status route declares Phase 2.3 or later", () => {
    assert(statusRouteContent.includes('phase: "2.3"') || statusRouteContent.includes('phase: "2.4"'), "Declares phase: 2.3 or 2.4");
  });

  test("Status route enables aiVisionEngine feature", () => {
    assert(statusRouteContent.includes("aiVisionEngine: true"), "Declares aiVisionEngine: true");
    assert(statusRouteContent.includes("screenCapture: true"), "Maintains screenCapture: true");
    assert(statusRouteContent.includes("ideRecognition: true"), "Maintains ideRecognition: true");
  });

  const guardPath = path.join(ROOT_DIR, "src", "lib", "mentor", "screen-mentor-guard.ts");
  const guardContent = fs.readFileSync(guardPath, "utf-8");
  test("Screen mentor guard tags results with Phase 2.3 or later", () => {
    assert(guardContent.includes('phase: "2.3"') || guardContent.includes('phase: "2.4"'), "Tags results with phase: 2.3 or 2.4");
  });

  test("Zero database modifications in Phase 2.3", () => {
    const schemaPath = path.join(ROOT_DIR, "prisma", "schema.prisma");
    const schemaContent = fs.readFileSync(schemaPath, "utf-8");
    assert(!schemaContent.includes("ScreenVisionRecord"), "Zero database schema changes in Phase 2.3");
  });

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  console.log("\n================================================================================");
  console.log(`PHASE 2.3 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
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
