# Codexa AI — Screen Mentor Phase 2.5: Technical Architecture and Integration Reference
**Document Version:** 2.5.0-STAGE-G  
**Author:** KnowledgeStream AI — Advanced Agentic Engineering Team  
**Branch:** `phase-2-screen-mentor`  
**Upstream Repository:** `external/jarvis-os` (Commit: `5fca0ac3e8cf4e9031072f9d27da8d83f6941e0e`)

---

## 1. System Overview and Architectural Topology

Codexa Screen Mentor transforms the web-based IDE into an intelligent, continuously screen-aware developer mentor. It pairs real-time perceptual vision analysis with genuine **JARVIS Live** voice intelligence powered by Google Gemini Live bidirectional WebSocket streaming.

```
+-----------------------------------------------------------------------------------------+
|                                    STUDENT WORKSPACE                                    |
|   +--------------------------+    +-----------------------+    +--------------------+   |
|   |   Desktop / Monitor      |    |  Microphone (WebAudio)|    |  Speaker (WebAudio)|   |
|   | (Android Studio, VS Code,|    |   16 kHz Int16 Mono   |    | 24 kHz Int16 Mono  |   |
|   |  Flutter, PyCharm, etc.) |    +-----------+-----------+    +---------^----------+   |
+---|-------------+------------+----------------|--------------------------|--------------+
    |             | getDisplayMedia             | MediaStreamTrack         | AudioContext
    |             v                             v                          |
+---|----------------------------------------------------------------------|--------------+
|   |                               BROWSER CLIENT RUNTIME                 |              |
|   |   +------------------------------------------------------------------+----------+   |
|   |   |                            ScreenMentorStudio.tsx                           |   |
|   |   |                                                                             |   |
|   |   |  +--------------------------+    +----------------------+                   |   |
|   |   |  |   useScreenObservation   |    |    useJarvisVoice    |                   |   |
|   |   |  |                          |    |                      |                   |   |
|   |   |  | - Adaptive Perceptual    |    | - PCMStreamer        |                   |   |
|   |   |  |   Sampling (1.2s - 5.0s) |    | - JarvisLiveClient   |                   |   |
|   |   |  | - Universal Classifier   |    | - Rapid Interruption |                   |   |
|   |   |  | - Error Detector (20+)   |    |   (< 100ms Barge-in) |                   |   |
|   |   |  | - Proactive Coach        |    +----------+-----------+                   |   |
|   |   |  | - SessionContextManager  |               |                               |   |
|   |   |  +------------+-------------+               |                               |   |
|   |   +---------------|-----------------------------|-------------------------------+   |
+---|-------------------|-----------------------------|-----------------------------------+
    |                   | Context Updates             | Bidirectional WebSocket Streaming
    |                   | & Proactive Alerts          | (16 kHz PCM In / 24 kHz PCM Out)
    v                   v                             v
+-----------------------------------------------------------------------------------------+
|                    ISOLATED PYTHON VOICE GATEWAY (127.0.0.1:8765)                       |
|   +---------------------------------------------------------------------------------+   |
|   |                              FastAPI Server (server.py)                         |   |
|   |   - Route /api/ticket (HMAC-SHA256, 60s TTL, single-use atomic consumption)    |   |
|   |   - WebSocket /ws/mentor?ticket=... (Origin validation, message validation)     |   |
|   |                                                                                 |   |
|   |   +-------------------------------------------------------------------------+   |   |
|   |   |                 GenuineJarvisSession (jarvis_provider.py)               |   |   |
|   |   |                                                                         |   |   |
|   |   |   - Dynamic Import: external/jarvis-os/main.py -> JarvisLive            |   |   |
|   |   |   - Enforces: cloud_safe=True, tool_declarations=[] (Deny-by-default)   |   |   |
|   |   |   - Native Multilingual Announcements (English, Telugu, Hindi)          |   |   |
|   |   |   - Context Synchronizer (IDE, language, framework, active file, errors)|   |   |
|   |   |   - Proactive Error Intervention Synthesizer                            |   |   |
|   |   +------------------------------------+------------------------------------+   |   |
+---|----------------------------------------|----------------------------------------+   |
                                             | Gemini Live WebSocket (wss://...)          |
                                             v                                            |
                    +-------------------------------------------------+                   |
                    |             GOOGLE GEMINI LIVE API              |                   |
                    |           (gemini-2.0-flash-exp / live)         |                   |
                    +-------------------------------------------------+-------------------+
```

---

## 2. Developer Setup and Service Management

### Prerequisites
- **Node.js**: v18.0.0 or later (v24.19.0 verified)
- **Python**: v3.10 or later (Python 3.11.9 verified)
- **Git**: Branch `phase-2-screen-mentor` exclusively
- **Google Gemini API Key**: Configured in `.env` or process environment

### Required Environment Variables
| Variable Name | Purpose | Sensitivity |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Authenticates JarvisLive gateway with Gemini Live | High (Secret) |
| `INTERNAL_API_SECRET` | HMAC-SHA256 shared secret for voice ticket validation | High (Secret) |
| `VOICE_GATEWAY_PORT` | Voice Gateway listening port (Default: `8765`) | Low |
| `VOICE_GATEWAY_WS_URL` | Client WebSocket connection URL | Low |
| `DJANGO_BACKEND_URL` | URL to Django authentication backend (`http://127.0.0.1:8000`) | Low |

### Single-Command Service Launcher
To start all required services safely without creating duplicate processes:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/start-codexa-services.ps1
```

To stop all services cleanly:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/stop-codexa-services.ps1
```

---

## 3. Security and Privacy Architecture

1. **Server-Derived Identity**:
   - Tickets are issued by `/api/mentor/screen-mentor/voice` strictly verifying the server session (`verifyScreenMentorAccess`).
   - Client-supplied identity overrides are explicitly rejected with `HTTP 403 Forbidden` (`IDENTITY_IMPERSONATION_REJECTED`).

2. **Short-Lived Single-Use Tickets**:
   - Time-to-Live: `60 seconds`.
   - Cryptographically signed with HMAC-SHA256.
   - Atomically popped and removed from memory on WebSocket connection. Replay attempts are instantly rejected with `HTTP 403 / WS 1008`.

3. **Origin & Network Isolation**:
   - Gateway checks `Origin` header against `ALLOWED_ORIGINS` (`localhost:3000`, `127.0.0.1:3000`).
   - Gateway binds strictly to loopback `127.0.0.1` by default.

4. **Least-Privilege Execution Boundaries**:
   - `jarvis_provider.py` enforces `cloud_safe=True` and `tool_declarations=[]`.
   - Desktop automation, shell commands, and filesystem modification tools are denied by default.
   - AUTO CODE proposals require manual review and copy by the student; external files are **never** modified silently.

5. **Explicit Two-Stage Consent**:
   - Desktop screen-sharing approval does **not** grant microphone or cloud processing consent.
   - A dedicated `InitialVoiceConsentModal` must be explicitly approved by the student before microphone capture or voice gateway initialization begins.

---

## 4. Supported Development Environments (29 Registered Profiles)

| Environment | Category | Default Domain | Key Tokens / Visual Characteristics |
| :--- | :--- | :--- | :--- |
| **Android Studio** | IDE | Mobile | Logcat, Gradle, Device Manager, AGP |
| **Visual Studio Code** | Editor | Web / Systems | Activity Bar, Problems Panel, Terminal, Extensions |
| **Cursor** | AI Editor | Web / AI | Composer, Cursor Tab, Chat with Codebase, `.cursorrules` |
| **Antigravity IDE** | AI IDE | General | Antigravity, AGY, Agent Workspace |
| **Microsoft Visual Studio** | IDE | Desktop / .NET | Solution Explorer, Output Window, MSBuild, CS0246 |
| **PyCharm** | IDE | AI / Web | Python Interpreter, Run/Debug Configurations |
| **IntelliJ IDEA** | IDE | Java / Kotlin | Project Structure, Maven / Gradle tool window |
| **Xcode** | IDE | iOS / macOS | Navigator, Schemes, Instruments, SwiftUI Canvas |
| **Eclipse IDE** | IDE | Java / Systems | Package Explorer, Workspace, Perspective |
| **NetBeans** | IDE | Java / PHP | Projects Tab, Navigator, Ant / Maven |
| **Jupyter Notebook** | Notebook | AI / Data | In [ ], Out [ ], Markdown, Kernel |
| **JupyterLab** | Notebook | AI / Data | Multi-tab launcher, File Browser, Terminal |
| **Google Colab** | Cloud Notebook| AI / Data | RAM / Disk usage meter, Connect button, Google Drive |
| **Sublime Text** | Editor | General | Minimap, Command Palette, Sublime status bar |
| **Atom Editor** | Editor | General | Tree View, Status Bar, Atom packages |
| **Zed Editor** | Editor | Systems | Collaborative buffer, Multi-buffer, Zed tabs |
| **Neovim / Vim** | Terminal Editor| Systems | `:w`, `:q`, Statusline, Normal/Insert modes |
| **Emacs** | Editor | Systems | Buffer list, Modeline, Minibuffer |
| **Roblox Studio** | Game Engine | Game Dev | Explorer, Properties, Toolbox, Luau output |
| **Unity Editor** | Game Engine | Game Dev | Hierarchy, Scene, Inspector, Project, Console |
| **Unreal Engine** | Game Engine | Game Dev | Content Browser, World Outliner, Details, Viewport |
| **Godot Engine** | Game Engine | Game Dev | Scene Tree, FileSystem, Inspector, Script Editor |
| **Docker Desktop** | Container Tool | DevOps | Containers, Images, Volumes, Compose |
| **Postman** | API Tool | Backend / Web | Collections, Request Builder, Environment variables |
| **Insomnia** | API Tool | Backend / Web | Document tabs, Environments, GraphQL explorer |
| **GitKraken** | Git GUI | DevOps | Commit Graph, Merge Conflicts, Branches |
| **SourceTree** | Git GUI | DevOps | Repository browser, Log/History, Stashes |
| **Browser DevTools** | Web Tool | Web | Elements, Console, Network, Sources |
| **Windows Terminal** | Terminal | Systems | PowerShell, WSL, Command Prompt, CMD |

---

## 5. Multilingual Voice Matrix & Real Prompts

| Language | Code | Spoken Greeting | Gradle Failure Intervention | Flutter Dependency Intervention |
| :--- | :--- | :--- | :--- | :--- |
| **English** | `en` | "Hello, [Name]! I'm Codexa, your personal AI programming mentor..." | "I noticed a Gradle build failure in Android Studio. Would you like me to explain the dependency conflict?" | "A Flutter dependency error occurred while resolving packages. I can help you fix pubspec.yaml." |
| **Telugu** | `te` | "నమస్కారం, [Name]! నేను కొడెక్సా, మీ పర్సనల్ AI ప్రోగ్రామింగ్ మెంటార్..." | "Android Studio లో Gradle బిల్డ్ లోపం గమనించాను. డిపెండెన్సీ సమస్యను వివరించమంటారా?" | "ప్యాకేజీలను పరిష్కరించేటప్పుడు Flutter డిపెండెన్సీ లోపం సంభవించింది. pubspec.yaml ని సరిచేయడంలో నేను సహాయం చేయగలను." |
| **Hindi** | `hi` | "नमस्ते, [Name]! मैं कोडेक्सा हूँ, आपका पर्सनल AI प्रोग्रामिंग मेंटर..." | "मैंने Android Studio में Gradle बिल्ड विफलता देखी है। क्या आप चाहते हैं कि मैं निर्भरता समस्या समझाऊं?" | "पैकेज हल करते समय एक Flutter निर्भरता त्रुटि हुई। मैं pubspec.yaml को ठीक करने में आपकी मदद कर सकता हूँ।" |

---

## 6. Proactive Coaching & Error Resolution Lifecycle

```mermaid
stateDiagram-v2
    [*] --> detected: Error observed in frame (Terminal, Logcat, Gutter)
    detected --> acknowledged: Student clicks/views error
    detected --> investigating: Student requests TEACH / explanation
    investigating --> solution_proposed: AUTO CODE or advice rendered
    solution_proposed --> waiting_student_action: Waiting for student fix
    
    detected --> no_longer_visible: Error scrolled or tab closed
    acknowledged --> no_longer_visible: Error scrolled or tab closed
    waiting_student_action --> no_longer_visible: Error scrolled or tab closed
    
    no_longer_visible --> detected: Error reappears without clean build
    no_longer_visible --> verified_resolved: Clean build (BUILD SUCCESSFUL, exit code 0, 0 errors)
    waiting_student_action --> verified_resolved: Clean build observed
    verified_resolved --> [*]: Error logged to history
```

---

## 7. Performance & Latency Specifications

- **Adaptive Observation Intervals**:
  - Active visual changes: `1,200ms`
  - Baseline observation: `2,500ms`
  - Static screen ($> 6\text{s}$ no changes): `5,000ms`
- **Voice Interruption (Barge-in)**: Measured at $< 20\text{ms}$ on local loopback ($< 100\text{ms}$ hard threshold).
- **Audio Streaming Specifications**:
  - Input: 16 kHz 16-bit Mono Linear PCM (via `ScriptProcessorNode` / `AudioWorklet`)
  - Output: 24 kHz 16-bit Mono Linear PCM (via WebAudio `AudioBufferSourceNode`)
- **Memory & Resource Bounding**: Frame queues clamped to $\le 2$, recent observation temporal buffer capped at 20 entries.
