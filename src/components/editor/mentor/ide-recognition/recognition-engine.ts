/**
 * Codexa AI — Screen Mentor Phase 2.2: IDE Recognition Engine
 * Modular classifier that identifies Android Studio, Microsoft Visual Studio,
 * Visual Studio Code, or cleanly falls back to Unknown IDE.
 */

import type {
  FrameAnalysisContext,
  IDEName,
  IDERecognitionResult,
  IDERecognitionScores,
  RecognitionOptions,
} from "./types";
import { classifyWorkspaceEnvironment } from "./universal-registry";

const DEFAULT_OPTIONS: Required<RecognitionOptions> = {
  intervalMs: 3500,
  minConfidenceThreshold: 0.65,
  skipDuplicateFrames: true,
};

// Distinct text tokens associated with each IDE
const ANDROID_STUDIO_TOKENS = [
  "android studio",
  "logcat",
  "gradle",
  "device manager",
  "running devices",
  "androidmanifest",
  "build.gradle",
  "res/layout",
  "app inspection",
  "avd manager",
  "sdk manager",
  "app/src/main",
  "jetpack",
  "kotlin",
];

const VISUAL_STUDIO_TOKENS = [
  "visual studio",
  "solution explorer",
  "error list",
  "package manager console",
  "git changes",
  ".sln",
  ".csproj",
  ".vcxproj",
  "diagnostic tools",
  "build solution",
  "any cpu",
  "attach to process",
  "immediate window",
  "server explorer",
];

const VS_CODE_TOKENS = [
  "visual studio code",
  "vs code",
  "code - oss",
  "problems",
  "source control",
  "run and debug",
  "extensions",
  "settings.json",
  "launch.json",
  "command palette",
  "toggle primary side bar",
  "split editor right",
  "outline",
  "timeline",
];

const ANTIGRAVITY_TOKENS = [
  "antigravity",
  "google antigravity",
  "antigravity ide",
  "agy",
  ".gemini/antigravity",
  "antigravity-x64",
];

const UNRELATED_TOKENS = [
  "google chrome",
  "chrome",
  "mozilla firefox",
  "firefox",
  "microsoft edge",
  "safari",
  "spotify",
  "calculator",
  "slack",
  "discord",
  "file explorer",
  "finder",
  "task manager",
  "notepad",
  "vlc media player",
];

/**
 * Analyzes pixel colors in specific layout zones across the captured frame.
 * Operates without external OCR to identify genuine visual geometry.
 */
function analyzeRegionalColors(context: FrameAnalysisContext) {
  if (!context.pixelData || context.width < 50 || context.height < 50) {
    return {
      hasVsCodeActivityBar: false,
      hasVsPurpleAccent: false,
      hasJetBrainsDarcula: false,
      hasJetBrainsDualToolbars: false,
      hasJetBrainsGreenRunCluster: false,
      hasJetBrainsBottomStripe: false,
    };
  }

  const { width, height, pixelData } = context;

  // ---------------------------------------------------------------------------
  // 1. VS Code Left Activity Bar check (~48px wide single flank)
  // ---------------------------------------------------------------------------
  let leftDarkCount = 0;
  const leftScanWidth = Math.min(60, Math.floor(width * 0.05));
  const midY = Math.floor(height * 0.5);
  for (let x = 0; x < leftScanWidth; x += 4) {
    const idx = (midY * width + x) * 4;
    const r = pixelData[idx];
    const g = pixelData[idx + 1];
    const b = pixelData[idx + 2];
    if (r < 45 && g < 45 && b < 45 && Math.abs(r - g) < 8 && Math.abs(g - b) < 8) {
      leftDarkCount++;
    }
  }
  const hasVsCodeActivityBar = leftDarkCount > 8;

  // ---------------------------------------------------------------------------
  // 2. Visual Studio Purple / Blue accent check
  // ---------------------------------------------------------------------------
  let purpleCount = 0;
  const bottomY = Math.max(0, height - 10);
  for (let x = 0; x < width; x += 10) {
    const idx = (bottomY * width + x) * 4;
    const r = pixelData[idx];
    const g = pixelData[idx + 1];
    const b = pixelData[idx + 2];
    if ((r > 90 && b > 110 && g < 60) || (b > 160 && r < 40 && g > 90)) {
      purpleCount++;
    }
  }
  const hasVsPurpleAccent = purpleCount > 6;

  // ---------------------------------------------------------------------------
  // 3. JetBrains Darcula / New UI Theme Profile (#1E1F22, #2B2D30, #18191B)
  // ---------------------------------------------------------------------------
  let darculaCount = 0;
  const sampleSteps = 24;
  for (let i = 0; i < sampleSteps; i++) {
    const x = Math.floor((width / sampleSteps) * i);
    const y = Math.floor(height * 0.35);
    const idx = (y * width + x) * 4;
    const r = pixelData[idx];
    const g = pixelData[idx + 1];
    const b = pixelData[idx + 2];
    // Charcoal slate range
    if (r >= 20 && r <= 50 && g >= 22 && g <= 52 && b >= 24 && b <= 56 && Math.abs(r - g) <= 6 && Math.abs(g - b) <= 6) {
      darculaCount++;
    }
  }
  const hasJetBrainsDarcula = darculaCount > 10;

  // ---------------------------------------------------------------------------
  // 4. JetBrains Dual Toolstrip Geometry (Thin strips on BOTH left and right flanks)
  // ---------------------------------------------------------------------------
  let leftStripeDark = 0;
  let rightStripeDark = 0;
  const scanRows = 12;
  for (let i = 1; i < scanRows; i++) {
    const y = Math.floor((height / scanRows) * i);
    // Left flank
    const leftIdx = (y * width + 15) * 4;
    const lr = pixelData[leftIdx];
    const lg = pixelData[leftIdx + 1];
    const lb = pixelData[leftIdx + 2];
    if (lr >= 20 && lr <= 52 && lg >= 22 && lg <= 54 && lb >= 24 && lb <= 58) {
      leftStripeDark++;
    }
    // Right flank (Device Manager / Running Devices / Gradle)
    const rightIdx = (y * width + (width - 15)) * 4;
    const rr = pixelData[rightIdx];
    const rg = pixelData[rightIdx + 1];
    const rb = pixelData[rightIdx + 2];
    if (rr >= 20 && rr <= 52 && rg >= 22 && rg <= 54 && rb >= 24 && rb <= 58) {
      rightStripeDark++;
    }
  }
  const hasJetBrainsDualToolbars = leftStripeDark >= 6 && rightStripeDark >= 6;

  // ---------------------------------------------------------------------------
  // 5. Android Studio Top Toolbar Green Run / Hammer Icon
  // ---------------------------------------------------------------------------
  let greenIconPixels = 0;
  const topToolbarLimit = Math.min(height, Math.floor(height * 0.12));
  // Sample top toolbar area
  for (let y = 0; y < topToolbarLimit; y += 3) {
    for (let x = Math.floor(width * 0.3); x < Math.floor(width * 0.85); x += 6) {
      const idx = (y * width + x) * 4;
      const r = pixelData[idx];
      const g = pixelData[idx + 1];
      const b = pixelData[idx + 2];
      // Characteristic JetBrains Run green (#499C54 / #36B37E / #59A869)
      if (g >= 110 && g > r * 1.35 && g > b * 1.35) {
        greenIconPixels++;
      }
    }
  }
  const hasJetBrainsGreenRunCluster = greenIconPixels >= 3;

  // ---------------------------------------------------------------------------
  // 6. JetBrains Bottom Toolstrip (Logcat / Terminal stripe with active tab accent)
  // ---------------------------------------------------------------------------
  let bottomStripeCount = 0;
  const bottomScanY = Math.max(0, height - Math.floor(height * 0.08));
  for (let x = 0; x < width; x += 15) {
    const idx = (bottomScanY * width + x) * 4;
    const r = pixelData[idx];
    const g = pixelData[idx + 1];
    const b = pixelData[idx + 2];
    if (r >= 20 && r <= 52 && g >= 22 && g <= 54 && b >= 24 && b <= 58) {
      bottomStripeCount++;
    }
  }
  const hasJetBrainsBottomStripe = bottomStripeCount > 15;

  return {
    hasVsCodeActivityBar,
    hasVsPurpleAccent,
    hasJetBrainsDarcula,
    hasJetBrainsDualToolbars,
    hasJetBrainsGreenRunCluster,
    hasJetBrainsBottomStripe,
  };
}

/**
 * Classifies an IDE based on captured frame context, track labels, and layout signatures.
 */
export function classifyIDE(
  context: FrameAnalysisContext,
  options?: RecognitionOptions
): IDERecognitionResult {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const timestamp = Date.now();

  const scores: IDERecognitionScores = {
    androidStudio: 0,
    visualStudio: 0,
    vsCode: 0,
    antigravity: 0,
  };

  const evidence: string[] = [];
  let unrelatedSignal = 0;

  // ---------------------------------------------------------------------------
  // 1. Track Label / Window Title Analysis
  // ---------------------------------------------------------------------------
  const rawLabel = (context.trackLabel || "").toLowerCase().trim();

  if (rawLabel) {
    if (rawLabel.includes("android studio")) {
      scores.androidStudio += 0.55;
      evidence.push("Window label explicitly indicates Android Studio");
    } else if (rawLabel.includes("antigravity")) {
      scores.antigravity = (scores.antigravity || 0) + 0.60;
      evidence.push("Window label explicitly indicates Antigravity");
    } else if (rawLabel.includes("visual studio code") || rawLabel.includes("code - oss")) {
      scores.vsCode += 0.55;
      evidence.push("Window label explicitly indicates Visual Studio Code");
    } else if (rawLabel.includes("visual studio")) {
      // Note: "visual studio" could match VS Code if not carefully checked
      scores.visualStudio += 0.55;
      evidence.push("Window label explicitly indicates Microsoft Visual Studio");
    }

    // Check for obvious non-IDE applications
    for (const unrelated of UNRELATED_TOKENS) {
      if (rawLabel.includes(unrelated)) {
        unrelatedSignal += 0.6;
        evidence.push(`Window label suggests non-IDE application (${unrelated})`);
        break;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Visible Text / Token Hints Analysis
  // ---------------------------------------------------------------------------
  const textTokens = (context.textClues || []).map((t) => t.toLowerCase());

  for (const token of textTokens) {
    // Android Studio tokens
    for (const asKey of ANDROID_STUDIO_TOKENS) {
      if (token.includes(asKey)) {
        scores.androidStudio += 0.25;
        evidence.push(`Detected Android Studio signature token: "${asKey}"`);
      }
    }

    // Visual Studio tokens
    for (const vsKey of VISUAL_STUDIO_TOKENS) {
      if (token.includes(vsKey)) {
        scores.visualStudio += 0.25;
        evidence.push(`Detected Visual Studio signature token: "${vsKey}"`);
      }
    }

    // VS Code tokens
    for (const vscKey of VS_CODE_TOKENS) {
      if (token.includes(vscKey)) {
        scores.vsCode += 0.25;
        evidence.push(`Detected VS Code signature token: "${vscKey}"`);
      }
    }

    // Antigravity tokens
    for (const agyKey of ANTIGRAVITY_TOKENS) {
      if (token.includes(agyKey)) {
        scores.antigravity = (scores.antigravity || 0) + 0.30;
        evidence.push(`Detected Antigravity signature token: "${agyKey}"`);
      }
    }

    // Unrelated tokens
    for (const unKey of UNRELATED_TOKENS) {
      if (token.includes(unKey)) {
        unrelatedSignal += 0.3;
        evidence.push(`Detected non-IDE application token: "${unKey}"`);
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Regional Color & Layout Geometry
  // ---------------------------------------------------------------------------
  const layout = analyzeRegionalColors(context);

  if (layout.hasVsCodeActivityBar) {
    scores.vsCode += 0.35;
    evidence.push("Visual layout matches VS Code Activity Bar geometry (left dark toolstrip)");
  }

  if (layout.hasVsPurpleAccent) {
    scores.visualStudio += 0.35;
    evidence.push("Color profile indicates Microsoft Visual Studio signature status bar/accent");
  }

  if (layout.hasJetBrainsDarcula) {
    scores.androidStudio += 0.30;
    evidence.push("Color profile matches JetBrains Darcula charcoal theme (#1E1F22)");
  }

  if (layout.hasJetBrainsDualToolbars) {
    scores.androidStudio += 0.30;
    evidence.push("Detected JetBrains dual tool window stripes (left and right tool margins)");
  }

  if (layout.hasJetBrainsGreenRunCluster) {
    scores.androidStudio += 0.25;
    evidence.push("Detected Android Studio main toolbar Run / Hammer green button cluster");
  }

  if (layout.hasJetBrainsBottomStripe) {
    scores.androidStudio += 0.15;
    evidence.push("Detected bottom tool window stripe (Logcat / Terminal / Build panel)");
  }

  // ---------------------------------------------------------------------------
  // 4. Score Normalization & Confidence Evaluation
  // ---------------------------------------------------------------------------
  // Penalty for unrelated signals
  scores.androidStudio = Math.max(0, scores.androidStudio - unrelatedSignal);
  scores.visualStudio = Math.max(0, scores.visualStudio - unrelatedSignal);
  scores.vsCode = Math.max(0, scores.vsCode - unrelatedSignal);
  scores.antigravity = Math.max(0, (scores.antigravity || 0) - unrelatedSignal);

  // Normalize scores to max 1.00
  const normalizedScores: IDERecognitionScores = {
    androidStudio: Math.min(0.99, Number(scores.androidStudio.toFixed(2))),
    visualStudio: Math.min(0.99, Number(scores.visualStudio.toFixed(2))),
    vsCode: Math.min(0.99, Number(scores.vsCode.toFixed(2))),
    antigravity: Math.min(0.99, Number((scores.antigravity || 0).toFixed(2))),
  };

  const candidateEntries: Array<{ name: IDEName; score: number }> = [
    { name: "Android Studio", score: normalizedScores.androidStudio },
    { name: "Microsoft Visual Studio", score: normalizedScores.visualStudio },
    { name: "Visual Studio Code", score: normalizedScores.vsCode },
    { name: "Antigravity", score: normalizedScores.antigravity || 0 },
  ];

  candidateEntries.sort((a, b) => b.score - a.score);
  const bestCandidate = candidateEntries[0];

  // ---------------------------------------------------------------------------
  // 5. Universal Registry Evaluation & Disambiguation
  // ---------------------------------------------------------------------------
  const universal = classifyWorkspaceEnvironment({
    tokens: context.textClues || [],
    context,
  });

  if (
    bestCandidate.score < opts.minConfidenceThreshold ||
    unrelatedSignal >= 0.5 ||
    (candidateEntries[0].score > 0 && candidateEntries[0].score === candidateEntries[1].score)
  ) {
    // Check if universal registry identified an extended development environment (e.g. PyCharm, Jupyter, Unity, etc.)
    if (unrelatedSignal < 0.5 && universal.confidence >= opts.minConfidenceThreshold && universal.applicationName !== "Unknown IDE") {
      return {
        ideName: universal.applicationName,
        confidence: universal.confidence,
        status: "recognized",
        evidence: universal.evidenceSources.length > 0 ? universal.evidenceSources : [`Matched ${universal.applicationName}`],
        dimensions: { width: context.width, height: context.height },
        timestamp,
        scores: { ...normalizedScores, ...universal.scores },
        universal,
      };
    }

    const unknownConfidence = Math.max(0.05, Math.min(0.55, bestCandidate.score));
    return {
      ideName: "Unknown IDE",
      confidence: Number(unknownConfidence.toFixed(2)),
      status: "unknown",
      evidence:
        evidence.length > 0
          ? evidence
          : [
              "No recognizable IDE toolbars, menus, or panel signatures detected.",
              "Confidence below minimum threshold (65%).",
            ],
      dimensions: { width: context.width, height: context.height },
      timestamp,
      scores: normalizedScores,
      universal,
    };
  }

  // Ensure universal result reflects the recognized bestCandidate
  if (universal.applicationName === "Unknown IDE") {
    universal.applicationName = bestCandidate.name;
    universal.confidence = bestCandidate.score;
    universal.epistemicStatus.application = "directly_observed";
  }

  return {
    ideName: bestCandidate.name,
    confidence: bestCandidate.score,
    status: "recognized",
    evidence: evidence.length > 0 ? evidence : ["Visual layout and toolbar layout match IDE signature."],
    dimensions: { width: context.width, height: context.height },
    timestamp,
    scores: normalizedScores,
    universal,
  };
}
