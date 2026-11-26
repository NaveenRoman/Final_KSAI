# KNOWLEDGESTREAM AI PRIVATE LIMITED
# CODEXA SCREEN MENTOR — FINAL PRODUCT HANDOVER DOCUMENTATION

**Product:** Codexa Screen Mentor (Phase 2.5 Master Completion)  
**Branch:** `phase-2-screen-mentor`  
**Authorization:** Controlled Local Developer Acceptance Testing Only  
**Generated:** November 2026  

---

## 1. SYSTEM OVERVIEW & ARCHITECTURE

Codexa Screen Mentor is a universal, continuously screen-aware AI software development mentor that pairs students with genuine Google Gemini Live voice intelligence. It provides real-time contextual guidance, proactive error detection, pedagogical Socratic tutoring (TEACH mode), and human-in-the-loop code change proposals (AUTO CODE) across 29 integrated development environments.

The system is composed of three interconnected services:
1. **Next.js Web Application (Port 3000):** Frontend student studio, code editor, floating Screen Mentor interface, two-stage consent modal, and Next.js API routes.
2. **Django Backend (Port 8000):** Core backend authentication, student profiles, and database operations.
3. **JARVIS Voice Gateway (Port 8765):** WebSocket-to-Gemini-Live bridge executing the genuine `JarvisLive` engine with strict cloud-safe boundaries.

---

## 2. SERVICE STARTUP INSTRUCTIONS

### Automated Startup (Recommended)
Run the PowerShell automation script from the repository root:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/start-codexa-services.ps1
```
This script validates ports, detects virtual environments, launches all three services in background processes, tracks their PIDs in `.codexa_services.json`, and verifies HTTP health checks.

### Manual Startup (Step-by-Step)
If starting manually, launch three separate terminal windows in the repository root:

1. **Terminal 1 — Next.js Web Application:**
   ```bash
   npm run dev
   ```
   *Health Check:* `http://localhost:3000/editor` (HTTP 200)

2. **Terminal 2 — Django Backend Server:**
   ```bash
   python manage.py runserver 127.0.0.1:8000
   ```
   *Health Check:* `http://127.0.0.1:8000/` (Responds HTTP 200 or HTTP 404)

3. **Terminal 3 — JARVIS Voice Gateway:**
   ```bash
   python backend/services/voice_gateway/run_gateway.py
   ```
   *Health Check:* `http://127.0.0.1:8765/health` (HTTP 200 `{"status": "ok"}`)

---

## 3. SERVICE SHUTDOWN INSTRUCTIONS

### Automated Shutdown (Recommended)
Run the PowerShell stop script:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/stop-codexa-services.ps1
```
This script reads tracked process PIDs from `.codexa_services.json`, sends graceful termination signals, cleans up residual ports (3000, 8000, 8765), and removes the PID tracking file.

### Manual Shutdown
Press `Ctrl+C` in each of the three active terminal windows, or terminate via PowerShell:
```powershell
Stop-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess -Force
Stop-Process -Id (Get-NetTCPConnection -LocalPort 8000).OwningProcess -Force
Stop-Process -Id (Get-NetTCPConnection -LocalPort 8765).OwningProcess -Force
```

---

## 4. REDACTED ENVIRONMENT VARIABLE NAMES

All credentials and sensitive keys are stored in local environment files (`.env`, `.env.local`). Below is the complete catalog of required environment variable names (strictly redacted, zero secrets exposed):

| Environment Variable Name | Purpose | Classification |
|---|---|---|
| `GEMINI_API_KEY` | Google Gemini Live API bidirectional voice authentication | [REDACTED SECRET] |
| `DATABASE_URL` | PostgreSQL database connection string | [REDACTED SECRET] |
| `JARVIS_VOICE_GATEWAY_URL` | WebSocket gateway endpoint URL (`ws://127.0.0.1:8765/ws/screen-mentor/voice`) | Local Configuration |
| `SCREEN_MENTOR_HMAC_SECRET` | HMAC-SHA256 shared secret for voice session ticketing | [REDACTED SECRET] |
| `NEXT_PUBLIC_APP_URL` | Base application URL (`http://localhost:3000`) | Public Configuration |
| `JWT_SECRET` / `AUTH_SECRET` | Next.js and Django session token signing keys | [REDACTED SECRET] |
| `DJANGO_SECRET_KEY` | Django framework cryptographic signing key | [REDACTED SECRET] |
| `NODE_ENV` | Runtime environment (`development` / `production`) | Public Configuration |

---

## 5. IMPLEMENTED FEATURES

### A. Universal IDE Recognition (29 Application Profiles)
- Comprehensive recognition profiles for 29 developer applications:
  Visual Studio Code, Cursor, Android Studio, Xcode, PyCharm, IntelliJ IDEA, WebStorm, CLion, GoLand, Rider, PhpStorm, RubyMine, Eclipse, Microsoft Visual Studio, Sublime Text, Atom, Vim, Neovim, Emacs, Google Antigravity, Jupyter Notebook, JupyterLab, Google Colab, Roblox Studio, Unity Editor, Unreal Editor, Windows Terminal, iTerm2, and generic Terminal.
- Discrimination between lookalike editors (e.g. Cursor vs VS Code).
- Co-occurrence framework detection (e.g. Android Studio + Flutter / Dart).
- Strict confidence clamping: 0.05 baseline for unrecognized displays, 0.99 theoretical ceiling.
- Display label filter: Non-editor desktop windows (e.g. "Entire Screen") never falsely identified as IDEs.

### B. Continuous Screen Intelligence & Adaptive Pipeline
- Adaptive frame observation cadence: dynamic adjustment between 1.2s (active typing/errors) and 5.0s (idle/reading).
- Bounded observation queue (capacity <= 2 frames) with oldest-frame drop under backpressure to eliminate frame lag.
- Generation counter (`generationId`): instant invalidation and purge of stale visual context upon application switching.

### C. Proactive Developer Coaching & Error Lifecycle
- Deterministic FNV-1a error fingerprinting for deduplication.
- Exact coordinate parsing supporting both Windows paths (`C:/src/Main.kt: (42, 15)`) and POSIX paths.
- Three-stage evidence-based error resolution lifecycle:
  1. `active`: Error detected on screen; mentor intervenes.
  2. `no_longer_visible`: Error text cleared from screen (not assumed fixed).
  3. `verified_resolved`: Corroborating evidence (successful test run, clean build output) confirms resolution.
- Anti-distraction safeguards: 45-second cooldown between alerts, quiet/snooze window, immediate interruption suppression when student is speaking.

### D. Advanced Pedagogical Modes
- **TEACH Mode:** Socratic multi-step pedagogical breakdown. Never blurts answers; breaks problems into conceptual milestones, asks probing questions, and verifies comprehension before advancing.
- **AUTO CODE Proposals:** Human-in-the-loop structured proposals. Emits unified diff patches with file paths and rationale. Strictly read-only execution boundary (zero silent file system modifications).

### E. Multilingual Genuine JARVIS Live Integration
- Direct integration with Google Gemini Live bidirectional WebSocket engine.
- Multilingual support across English (`en`), Telugu (`te`), and Hindi (`hi`).
- Personalized registered-name startup greeting without hardcoded names.
- Dynamic runtime language switching in a single continuous session.
- Sub-100ms voice barge-in interruption handling.

### F. Security, Consent & Cryptographic Integrity
- Two-stage explicit consent: initial activation prompt followed by screen selector permission.
- Cryptographic single-use HMAC tickets with atomic replay prevention.
- Upstream `external/jarvis-os` repository 100% unmodified.
- Strict deny-by-default tool execution policy (tool declarations empty).
- Production database validation: Strict PostgreSQL URL enforcement at runtime (`postgresql://` or `postgres://`), with lazy Prisma client proxying during Next.js static build phase.

---

## 6. VERIFICATION & TEST RESULTS

### Summary Table

| Test Suite | Purpose | Assertions | Result |
|---|---|---|---|
| `npm run build` | Next.js Production Build Static Compilation | 81/81 pages | **PASS (Exit Code 0)** |
| `test-screen-mentor-phase2-1.js` | Foundation, Session Guard & Role Validation | All Passed | **PASS** |
| `test-screen-mentor-phase2-2.js` | Voice Gateway WebSocket Ticket Handshake | All Passed | **PASS** |
| `test-screen-mentor-phase2-3.js` | Screen Capture Protocol & Replay Protection | All Passed | **PASS** |
| `test-screen-mentor-phase2-4.js` | Role-based Authorization & Guard Boundaries | All Passed | **PASS** |
| `test-screen-mentor-phase2-4-2.js` | Live Session Lifecycle & Student Auth Flow | All Passed | **PASS** |
| `test-screen-mentor-phase2-5.js` | Continuous Observation Pipeline & Memory | All Passed | **PASS** |
| `test-screen-mentor-phase2-5-stage-b.js` | Context Management & State Engine Isolation | All Passed | **PASS** |
| `test-screen-mentor-phase2-5-stage-c.js` | Universal IDE Profile Recognition (29 Profiles) | All Passed | **PASS** |
| `test-screen-mentor-phase2-5-stage-def.js` | Proactive Coaching, TEACH Mode & AUTO CODE | All Passed | **PASS** |
| `test-screen-mentor-phase2-5-stage-g.js` | Final Integrated Behavioral Acceptance Suite | 24/24 Passed | **PASS (24/24)** |
| `test_multilingual_live_provider.py` | Genuine JARVIS Live Provider Acceptance | 4/4 Languages | **PASS (Exit Code 0)** |

### Multilingual Live Provider Acceptance Details
*Hardware Distinction Note: Validates Google Gemini Live bidirectional WebSocket protocol, model readiness, turn completion, transcript language/relevance, and audio synthesis. Does not test physical audio microphone or speaker hardware.*

- **English (`en`):** Initial greeting verified (339,840 bytes audio). Query response verified (valid audio, matched relevance keywords). Follow-up query verified. Barge-in latency: 0.00ms (<100ms). **PASS.**
- **Telugu (`te`):** Initial greeting verified (420,480 bytes audio). Query response verified (Telugu script detected: True). Follow-up query verified (662,400 bytes audio, matched keywords: 'state', 'ui'). Barge-in latency: 0.00ms (<100ms). **PASS.**
- **Hindi (`hi`):** Initial greeting verified (385,920 bytes audio). Query response verified (633,600 bytes audio, Hindi script detected: True, matched keywords: 'state', 'effect'). Follow-up query verified (90,240 bytes audio). Barge-in latency: 0.00ms (<100ms). **PASS.**
- **Dynamic Polyglot Switching:** English greeting (311,040 bytes) &rarr; English Turn (320,640 bytes) &rarr; Telugu Turn (572,160 bytes, Telugu transcript verified) &rarr; Hindi Turn (894,720 bytes, Hindi transcript verified). Single continuous session. **PASS.**

---

## 7. KNOWN LIMITATIONS

1. **Hardware Verification:** Automated provider tests validate the Google Gemini Live WebSocket connection and audio stream generation. Actual physical microphone input and speaker output must be verified manually in the Google Chrome browser.
2. **Browser Permissions:** Screen sharing requires explicit user approval via the browser's native `getDisplayMedia` dialog; browsers do not permit programmatic bypass of this user gesture.
3. **External Upstream Immutability:** `external/jarvis-os` is treated as a clean upstream submodule and cannot be modified directly. All customizations must be mediated through adapters.
4. **Internet Connectivity:** Live voice mentoring and production Neon PostgreSQL database require active internet access.

---

## 8. MANUAL ACCEPTANCE CHECKLIST (FOR PRODUCT OWNER)

Perform these verification steps in Google Chrome at `http://localhost:3000/editor`:

- [ ] **1. Navigation & Access:** Open `http://localhost:3000/editor`. Confirm page loads with dark theme and editor layout.
- [ ] **2. Bottom Dock:** Verify the Codexa Screen Mentor icon is visible in the bottom dock.
- [ ] **3. Authentication:** Click Sign In. Log in with registered student credentials (or OTP). Confirm student name appears.
- [ ] **4. Voice Activation:** Click "Start Screen Mentor". Confirm two-stage consent dialog appears.
- [ ] **5. Screen Selection:** Grant permission to share an IDE window (e.g., VS Code or Android Studio).
- [ ] **6. Initial Greeting:** Listen for genuine JARVIS voice greeting addressing the student by their registered name.
- [ ] **7. Floating Mini Mentor:** Confirm the floating mentor widget appears and displays the detected IDE.
- [ ] **8. Multilingual Verification:** In settings or via voice, request assistance in Telugu or Hindi. Confirm JARVIS responds in the requested language.
- [ ] **9. Barge-in:** Speak while JARVIS is talking. Confirm playback immediately cuts off with sub-100ms responsiveness.
- [ ] **10. Disconnect:** Click "Stop Sharing". Confirm voice session terminates cleanly and all media tracks stop.

---

## 9. OUTSTANDING CREDENTIAL ROTATION REQUIREMENT

Prior to commercial or external deployment:
1. **Remote Neon PostgreSQL Database:** The remote Neon database credentials currently referenced in testing configuration must be rotated.
2. **HMAC Shared Secret:** `SCREEN_MENTOR_HMAC_SECRET` must be set to a cryptographically strong 256-bit random key in production environments.
3. **Gemini API Key:** Production API keys should be restricted by IP and API usage quotas in Google Cloud Console.

---

## 10. FINAL GIT STATUS & MODIFIED FILES

- **Branch:** `phase-2-screen-mentor`
- **Upstream Submodule `external/jarvis-os`:** 100% clean and unmodified.

### Modified Files:
- `src/lib/db.ts`: Converted Prisma client to lazy Proxy initialization for zero-DB static builds while preserving strict production runtime validation.
- `src/app/api/auth/otp/verify/route.ts`: Added dynamic export directive for static build compilation.
- `src/app/api/auth/me/route.ts`: Session and authentication verification.
- `src/app/api/dashboard/route.ts`: Dashboard role authorization.
- `src/app/auth/page.tsx`: Authentication page routing.
- `src/app/editor/page.tsx`: Editor integration and dock mounting.
- `src/components/editor/BottomDock.tsx`: Screen Mentor trigger and status indicators.
- `src/lib/roles-server.ts`: Role-based access control.
- `tsconfig.json`: TypeScript paths and build configuration.
- `backend/services/voice_gateway/jarvis_provider.py`: Turn completion synchronization, startup greeting guard, UTF-8 safety.
- `backend/services/voice_gateway/tests/test_multilingual_live_provider.py`: Genuine turn completion collector, audio isolation, transcript language/relevance verification.
- `scripts/test-screen-mentor-phase2-5-stage-g.js`: Upgraded to 24 comprehensive behavioral assertions.
- `scripts/start-codexa-services.ps1`: Multi-service automated startup and health verification.
- `scripts/stop-codexa-services.ps1`: Graceful process termination and cleanup.
