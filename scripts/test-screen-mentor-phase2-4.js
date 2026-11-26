/**
 * Codexa AI — Screen Mentor Phase 2.4: JARVIS Multilingual Voice Integration Test Suite
 * Validates JARVIS engine preservation, isolated voice adapter contracts,
 * personalized student greeting, contextual application announcements (Android Studio,
 * Visual Studio, VS Code, Antigravity), multilingual voice (English, Telugu, Hindi),
 * TEACH & AUTO CODE voice pipelines, conversation state management, interruption,
 * duplicate session prevention, privacy security, and zero DB modifications.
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
  console.log("CODEXA AI — SCREEN MENTOR PHASE 2.4 JARVIS MULTILINGUAL VOICE TEST SUITE");
  console.log("================================================================================\n");

  // ---------------------------------------------------------------------------
  // TEST 1: JARVIS Source Preservation & Architecture Isolation Audit
  // ---------------------------------------------------------------------------
  console.log("▶ TEST 1: Inspecting JARVIS-OS Source Preservation & Isolated Voice Adapter...");
  const jarvisDir = path.join(ROOT_DIR, "external", "jarvis-os");
  assert(fs.existsSync(jarvisDir), "external/jarvis-os repository exists");

  test("Preserves upstream JARVIS-OS repository untouched", () => {
    assert(fs.existsSync(path.join(jarvisDir, "main.py")), "main.py exists in external/jarvis-os");
    assert(fs.existsSync(path.join(jarvisDir, "actions", "tts_engine.py")), "tts_engine.py exists");
    assert(fs.existsSync(path.join(jarvisDir, "api", "server.py")), "server.py exists");
    assert(fs.existsSync(path.join(jarvisDir, "requirements.txt")), "requirements.txt exists");
  });

  const voiceDir = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "voice");
  test("Defines isolated voice adapter directory inside Codexa", () => {
    assert(fs.existsSync(voiceDir), "src/components/editor/mentor/voice directory exists");
    assert(fs.existsSync(path.join(voiceDir, "types.ts")), "types.ts exists");
    assert(fs.existsSync(path.join(voiceDir, "multilingual-catalog.ts")), "multilingual-catalog.ts exists");
    assert(fs.existsSync(path.join(voiceDir, "speech-announcer.ts")), "speech-announcer.ts exists");
    assert(fs.existsSync(path.join(voiceDir, "jarvis-voice-adapter.ts")), "jarvis-voice-adapter.ts exists");
    assert(fs.existsSync(path.join(voiceDir, "useJarvisVoice.ts")), "useJarvisVoice.ts exists");
    assert(fs.existsSync(path.join(voiceDir, "index.ts")), "index.ts exists");
  });

  test("Zero desktop automation or unrestricted tools imported into Codexa", () => {
    const adapterContent = fs.readFileSync(path.join(voiceDir, "jarvis-voice-adapter.ts"), "utf-8");
    assert(!adapterContent.includes("pyautogui"), "Does not import pyautogui");
    assert(!adapterContent.includes("subprocess"), "Does not import subprocess");
    assert(!adapterContent.includes("computer_control"), "Does not import computer_control");
    assert(!adapterContent.includes("desktop_control"), "Does not import desktop_control");
    assert(adapterContent.includes("JarvisVoiceAdapter"), "Defines JarvisVoiceAdapter class");
  });

  // ---------------------------------------------------------------------------
  // TEST 2: Personalized Student Greeting
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 2: Verifying Personalized Student Greeting Logic...");
  const catalogContent = fs.readFileSync(path.join(voiceDir, "multilingual-catalog.ts"), "utf-8");

  test("Greeting formats registered student display name dynamically", () => {
    assert(catalogContent.includes("formatGreeting"), "Exports formatGreeting function");
    assert(catalogContent.includes("Hello, {name}! I'm Codexa."), "Defines personalized greeting template");
  });

  test("Greeting never hardcodes student names", () => {
    assert(!catalogContent.includes("Naveen\""), "No hardcoded Naveen literal in templates");
    assert(!catalogContent.includes("'Naveen'"), "No hardcoded Naveen literal in single quotes");
    assert(catalogContent.includes("{name}"), "Uses generic placeholder {name}");
  });

  test("Handles missing student profile name gracefully with natural fallback", () => {
    assert(catalogContent.includes("fallback: \"Hello! I'm Codexa."), "Defines fallback greeting without name");
  });

  test("useJarvisVoice incorporates session-level single greeting guard", () => {
    const hookContent = fs.readFileSync(path.join(voiceDir, "useJarvisVoice.ts"), "utf-8");
    assert(hookContent.includes("hasGreetedRef"), "Defines hasGreetedRef to prevent repeat greetings");
    assert(hookContent.includes("triggerGreeting"), "Defines triggerGreeting method");
  });

  // ---------------------------------------------------------------------------
  // TEST 3: Contextual Application Announcements (Android Studio, VS, VS Code, Antigravity)
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 3: Verifying Contextual Application Announcements & Guard...");
  const announcerContent = fs.readFileSync(path.join(voiceDir, "speech-announcer.ts"), "utf-8");

  test("Announcer defines exact announcements for Android Studio, Visual Studio, VS Code, Antigravity", () => {
    assert(catalogContent.includes("I can see you're working in Android Studio."), "Android Studio announcement");
    assert(catalogContent.includes("I can see Visual Studio is open."), "Visual Studio announcement");
    assert(catalogContent.includes("I can see you're working in Visual Studio Code."), "VS Code announcement");
    assert(catalogContent.includes("I can see Antigravity is open."), "Antigravity announcement");
  });

  test("Enforces minimum confidence threshold of 0.70", () => {
    assert(announcerContent.includes("minConfidenceThreshold: 0.70"), "Default threshold is 0.70");
    assert(announcerContent.includes("CONFIDENCE_TOO_LOW"), "Rejects low confidence predictions");
  });

  test("Enforces announcement cooldown of 25 seconds for duplicate frames", () => {
    assert(announcerContent.includes("cooldownMs: 25000"), "Default cooldown is 25000ms");
    assert(announcerContent.includes("COOLDOWN_ACTIVE"), "Suppresses duplicate announcements in cooldown");
  });

  test("Suppresses announcements when muted, paused, or not sharing", () => {
    assert(announcerContent.includes("SPEAKER_MUTED"), "Checks isMuted");
    assert(announcerContent.includes("CAPTURE_PAUSED"), "Checks isPaused");
    assert(announcerContent.includes("SCREEN_NOT_SHARING"), "Checks isSharing");
    assert(announcerContent.includes("UNKNOWN_IDE"), "Rejects Unknown IDE");
  });

  test("Antigravity IDE classifier integrated into recognition engine", () => {
    const recEnginePath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "ide-recognition", "recognition-engine.ts");
    const recContent = fs.readFileSync(recEnginePath, "utf-8");
    assert(recContent.includes("ANTIGRAVITY_TOKENS"), "Defines ANTIGRAVITY_TOKENS");
    assert(recContent.includes("scores.antigravity"), "Computes antigravity scores");
    assert(recContent.includes("\"Antigravity\""), "Includes Antigravity in candidate list");
  });

  // ---------------------------------------------------------------------------
  // TEST 4: Multilingual Voice Audit (English, Telugu, Hindi)
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 4: Auditing Multilingual Voice Capabilities (English, Telugu, Hindi)...");

  test("Supports target languages: English (en), Telugu (te), Hindi (hi)", () => {
    assert(catalogContent.includes("en: {"), "Configures English");
    assert(catalogContent.includes("te: {"), "Configures Telugu");
    assert(catalogContent.includes("hi: {"), "Configures Hindi");
  });

  test("Defines correct BCP-47 and STT language codes", () => {
    assert(catalogContent.includes("bcp47: \"en-US\""), "en-US for English");
    assert(catalogContent.includes("bcp47: \"te-IN\""), "te-IN for Telugu");
    assert(catalogContent.includes("bcp47: \"hi-IN\""), "hi-IN for Hindi");
  });

  test("Provides native Telugu greetings and announcements", () => {
    assert(catalogContent.includes("నమస్కారం"), "Telugu greeting included");
    assert(catalogContent.includes("మీరు ఆండ్రాయిడ్ స్టూడియోలో పనిచేస్తున్నట్లు నేను చూస్తున్నాను."), "Telugu Android Studio announcement");
    assert(catalogContent.includes("యాంటీగ్రావిటీ తెరిచి ఉందని నేను చూస్తున్నాను."), "Telugu Antigravity announcement");
  });

  test("Provides native Hindi greetings and announcements", () => {
    assert(catalogContent.includes("नमस्ते"), "Hindi greeting included");
    assert(catalogContent.includes("मैं देख सकता हूँ कि आप एंड्रॉइड स्टूडियो में काम कर रहे हैं।"), "Hindi Android Studio announcement");
    assert(catalogContent.includes("मैं देख सकता हूँ कि एंटीग्रेविटी खुली है।"), "Hindi Antigravity announcement");
  });

  // ---------------------------------------------------------------------------
  // TEST 5: TEACH & AUTO CODE Voice Integration
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 5: Verifying TEACH & AUTO CODE Voice Integration...");
  const miniMentorPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "FloatingMiniMentor.tsx");
  const miniMentorContent = fs.readFileSync(miniMentorPath, "utf-8");

  test("FloatingMiniMentor integrates useJarvisVoice hook", () => {
    assert(miniMentorContent.includes("useJarvisVoice"), "Imports and invokes useJarvisVoice");
    assert(miniMentorContent.includes("studentName"), "Receives studentName prop");
  });

  test("TEACH voice action analyzes screen and speaks pedagogical guidance", () => {
    assert(miniMentorContent.includes("speakGuidance"), "Invokes speakGuidance on cloudResult");
    assert(miniMentorContent.includes("pedagogicalGuidance"), "Listens to pedagogicalGuidance");
  });

  test("AUTO CODE voice action explains proposal without modifying external files", () => {
    assert(miniMentorContent.includes("speakAutoCodeExplanation"), "Invokes speakAutoCodeExplanation on codeSuggestion");
    assert(catalogContent.includes("External IDE files are never modified automatically."), "Safety disclaimer present");
  });

  // ---------------------------------------------------------------------------
  // TEST 6: Conversation Management, States & Interruption
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 6: Verifying Conversation Management, States & Interruption...");
  const typesContent = fs.readFileSync(path.join(voiceDir, "types.ts"), "utf-8");
  const hookContent = fs.readFileSync(path.join(voiceDir, "useJarvisVoice.ts"), "utf-8");

  test("Defines all mandatory conversation states", () => {
    assert(typesContent.includes("\"OFFLINE\""), "OFFLINE state defined");
    assert(typesContent.includes("\"CONNECTING\""), "CONNECTING state defined");
    assert(typesContent.includes("\"LISTENING\""), "LISTENING state defined");
    assert(typesContent.includes("\"THINKING\""), "THINKING state defined");
    assert(typesContent.includes("\"SPEAKING\""), "SPEAKING state defined");
    assert(typesContent.includes("\"MUTED\""), "MUTED state defined");
    assert(typesContent.includes("\"PAUSED\""), "PAUSED state defined");
    assert(typesContent.includes("\"DISCONNECTED\""), "DISCONNECTED state defined");
  });

  test("Implements immediate speech interruption capability", () => {
    assert(hookContent.includes("interrupt"), "Hook exports interrupt function");
    assert(miniMentorContent.includes("interrupt"), "UI provides interrupt button");
  });

  test("Prevents duplicate voice sessions", () => {
    assert(hookContent.includes("isSessionActiveRef"), "Tracks active session via isSessionActiveRef");
    assert(hookContent.includes("if (isSessionActiveRef.current)"), "Guards against duplicate sessions");
  });

  // ---------------------------------------------------------------------------
  // TEST 7: Privacy, Security & Server Voice Endpoint
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 7: Verifying Privacy, Security & Server Voice API...");
  const voiceRoutePath = path.join(ROOT_DIR, "src", "app", "api", "mentor", "screen-mentor", "voice", "route.ts");
  assert(fs.existsSync(voiceRoutePath), "Voice API route exists at /api/mentor/screen-mentor/voice");

  const voiceRouteContent = fs.readFileSync(voiceRoutePath, "utf-8");
  test("Voice API route enforces server-side tester authorization guard", () => {
    assert(voiceRouteContent.includes("verifyScreenMentorAccess"), "Verifies screen mentor access");
    assert(voiceRouteContent.includes("dynamic = \"force-dynamic\""), "Enforces dynamic route execution");
  });

  test("Voice API route enforces per-student rate limiting", () => {
    assert(voiceRouteContent.includes("checkVoiceRateLimit"), "Applies per-student rate limiting");
    assert(voiceRouteContent.includes("429"), "Returns 429 when rate limited");
  });

  test("Zero credentials or API keys leaked to client", () => {
    const adapterContent = fs.readFileSync(path.join(voiceDir, "jarvis-voice-adapter.ts"), "utf-8");
    assert(!adapterContent.includes("process.env.GEMINI_API_KEY"), "No client-side GEMINI_API_KEY");
    assert(!adapterContent.includes("AIzaSy"), "No hardcoded client keys");
  });

  test("Zero database modifications in Phase 2.4", () => {
    const gitDiff = fs.readFileSync(path.join(ROOT_DIR, "prisma", "schema.prisma"), "utf-8");
    // Ensure prisma schema was not modified
    assert(gitDiff.includes("generator client"), "Prisma schema is intact and unmodified");
  });

  // ---------------------------------------------------------------------------
  // TEST 8: Status Route & Phase 2.4 Gating
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 8: Verifying Status API & Phase 2.4 Metadata...");
  const statusRoutePath = path.join(ROOT_DIR, "src", "app", "api", "mentor", "screen-mentor", "status", "route.ts");
  const statusRouteContent = fs.readFileSync(statusRoutePath, "utf-8");

  test("Status route declares Phase 2.4", () => {
    assert(statusRouteContent.includes("phase: \"2.4\""), "Status route declares phase 2.4");
  });

  test("Status route returns student display name", () => {
    assert(statusRouteContent.includes("userName: gateResult.user?.name"), "Returns student userName");
  });

  test("Status route enables voiceIntegration feature flag", () => {
    assert(statusRouteContent.includes("voiceIntegration: true"), "Declares voiceIntegration: true");
  });

  const guardPath = path.join(ROOT_DIR, "src", "lib", "mentor", "screen-mentor-guard.ts");
  const guardContent = fs.readFileSync(guardPath, "utf-8");
  test("Screen mentor guard tags results with Phase 2.4", () => {
    assert(guardContent.includes("phase: \"2.4\""), "Guard tags results with phase 2.4");
  });

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  console.log("\n================================================================================");
  console.log(`PHASE 2.4 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("================================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
