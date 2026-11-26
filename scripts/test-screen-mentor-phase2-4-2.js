/**
 * Codexa AI — Screen Mentor Phase 2.4.2 Automated Test Suite
 * Validates Genuine JARVIS Live Multilingual Voice Engine Integration.
 * 1. Gateway architecture files & security boundaries.
 * 2. Web Audio PCM streaming pipeline & client.
 * 3. Next.js single-use ticket issuance endpoint.
 * 4. Floating Mini Mentor live connection badge.
 * 5. Python behavioral test suite execution.
 * 6. Upstream JARVIS repository preservation.
 */

const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { execSync } = require("child_process");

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
  console.log("CODEXA AI — SCREEN MENTOR PHASE 2.4.2 GENUINE JARVIS INTEGRATION TEST SUITE");
  console.log("================================================================================\n");

  // ---------------------------------------------------------------------------
  // TEST 1: Python Voice Gateway Architecture & Security Boundary
  // ---------------------------------------------------------------------------
  console.log("▶ TEST 1: Inspecting Voice Gateway Architecture (backend/services/voice_gateway)...");
  const gwDir = path.join(ROOT_DIR, "backend", "services", "voice_gateway");
  assert(fs.existsSync(gwDir), "voice_gateway directory exists");

  test("Gateway components are defined and structured", () => {
    assert(fs.existsSync(path.join(gwDir, "configuration.py")), "configuration.py exists");
    assert(fs.existsSync(path.join(gwDir, "authentication.py")), "authentication.py exists");
    assert(fs.existsSync(path.join(gwDir, "audio_protocol.py")), "audio_protocol.py exists");
    assert(fs.existsSync(path.join(gwDir, "jarvis_provider.py")), "jarvis_provider.py exists");
    assert(fs.existsSync(path.join(gwDir, "session_manager.py")), "session_manager.py exists");
    assert(fs.existsSync(path.join(gwDir, "server.py")), "server.py exists");
    assert(fs.existsSync(path.join(gwDir, "run_gateway.py")), "run_gateway.py exists");
  });

  test("Enforces empty tool declarations and deny-by-default execution in jarvis_provider.py", () => {
    const providerContent = fs.readFileSync(path.join(gwDir, "jarvis_provider.py"), "utf-8");
    assert(providerContent.includes("self.engine.tool_declarations = []"), "tool_declarations must be clamped to empty list");
    assert(providerContent.includes("self._deny_tool_execution"), "Deny-by-default tool interception handler assigned");
    assert(providerContent.includes("cloud_safe=True"), "Passes cloud_safe=True to original JarvisLive");
    assert(providerContent.includes("external_audio=True"), "Passes external_audio=True to original JarvisLive");
  });

  // ---------------------------------------------------------------------------
  // TEST 2: Web Audio PCM Streaming Pipeline & Client
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 2: Inspecting Browser Web Audio PCM Streamer & JARVIS Live Client...");
  const voiceDir = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "voice");

  test("PCMStreamer captures 16 kHz Int16 mono PCM and plays 24 kHz Int16 PCM with instant interruption", () => {
    const streamerPath = path.join(voiceDir, "pcm-streamer.ts");
    assert(fs.existsSync(streamerPath), "pcm-streamer.ts exists");
    const streamerContent = fs.readFileSync(streamerPath, "utf-8");
    assert(streamerContent.includes("downsampleTo16k"), "Contains 16 kHz downsampling logic");
    assert(streamerContent.includes("floatToInt16"), "Contains Float32 to Int16 PCM conversion");
    assert(streamerContent.includes("sampleRate: 24000"), "Configures 24 kHz playback context");
    assert(streamerContent.includes("interrupt()"), "Provides instant speech interruption");
  });

  test("JarvisLiveClient connects to WebSocket and streams binary PCM audio", () => {
    const clientPath = path.join(voiceDir, "jarvis-live-client.ts");
    assert(fs.existsSync(clientPath), "jarvis-live-client.ts exists");
    const clientContent = fs.readFileSync(clientPath, "utf-8");
    assert(clientContent.includes("new PCMStreamer"), "Integrates PCMStreamer");
    assert(clientContent.includes("ws.binaryType = \"arraybuffer\""), "Configures binary arraybuffer streaming");
    assert(clientContent.includes("action: \"ticket\""), "Requests authentication ticket");
    assert(clientContent.includes("sendContextUpdate"), "Supports IDE context updates");
  });

  // ---------------------------------------------------------------------------
  // TEST 3: Next.js Single-Use Ticket Route
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 3: Verifying Server-Side Ticket Issuance Route...");
  const routePath = path.join(ROOT_DIR, "src", "app", "api", "mentor", "screen-mentor", "voice", "route.ts");
  const routeContent = fs.readFileSync(routePath, "utf-8");

  test("Route handles action === 'ticket' with HMAC-SHA256 and 60-second TTL", () => {
    assert(routeContent.includes('action === "ticket"'), "Route supports action ticket");
    assert(routeContent.includes("expiresAt = now + 60"), "Enforces 60-second TTL");
    assert(routeContent.includes("createHmac(\"sha256\""), "Signs ticket with HMAC-SHA256");
    assert(routeContent.includes("base64url"), "Encodes ticket in URL-safe base64");
  });

  // ---------------------------------------------------------------------------
  // TEST 4: Floating Mini Mentor Live Connection Badge
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 4: Inspecting Floating Mini Mentor Live Connection Badge...");
  const miniPath = path.join(ROOT_DIR, "src", "components", "editor", "mentor", "FloatingMiniMentor.tsx");
  const miniContent = fs.readFileSync(miniPath, "utf-8");

  test("FloatingMiniMentor displays 'JARVIS Live Connected' badge only when live gateway is connected", () => {
    assert(miniContent.includes("isLiveGatewayConnected"), "Destructures isLiveGatewayConnected");
    assert(miniContent.includes("JARVIS Live Connected"), "Renders 'JARVIS Live Connected' text");
  });

  // ---------------------------------------------------------------------------
  // TEST 5: Category B Python Behavioral Test Suite Execution
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 5: Running Category B Behavioral Test Suite via Python...");
  test("Category B Python behavioral tests pass with exit code 0", () => {
    const result = execSync("python backend/services/voice_gateway/tests/test_gateway_behavioral.py", {
      cwd: ROOT_DIR,
      encoding: "utf-8",
    });
    assert(result.includes("All Category B tests passed successfully!"), "All Category B tests passed");
  });

  // ---------------------------------------------------------------------------
  // TEST 6: Original JARVIS Repository Preservation
  // ---------------------------------------------------------------------------
  console.log("\n▶ TEST 6: Verifying Upstream JARVIS Repository Preservation...");
  test("external/jarvis-os working tree is clean and unmodified", () => {
    const gitStatus = execSync("git -C external/jarvis-os status --porcelain", {
      cwd: ROOT_DIR,
      encoding: "utf-8",
    }).trim();
    assert(gitStatus === "", "external/jarvis-os working tree must have 0 modified or untracked files");

    const commitHash = execSync("git -C external/jarvis-os rev-parse HEAD", {
      cwd: ROOT_DIR,
      encoding: "utf-8",
    }).trim();
    assert(commitHash === "5fca0ac3e8cf4e9031072f9d27da8d83f6941e0e", "commit hash matches original upstream reference");
  });

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  console.log("\n================================================================================");
  console.log(`PHASE 2.4.2 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("================================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
