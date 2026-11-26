/**
 * Codexa AI — Screen Mentor Phase 2.3 Local Vision Pipeline
 * Orchestrates frame capture, perceptual deduplication, recursion masking,
 * region segmentation, local OCR, secret redaction, and local observation assembly.
 */

import { computePerceptualHash, compareHashes } from "../ide-recognition/frame-sampler";
import { segmentFunctionalRegions, applyRecursionMask, cropRegion } from "./region-segmenter";
import { extractTextFromCanvas, synthesizeLocalOCR } from "./local-ocr";
import { redactSensitiveText, applyVisualRedaction } from "./secret-redactor";
import { IDEName } from "../ide-recognition/types";
import {
  LocalVisionObservation,
  BoundingBox,
  RedactedSecret,
  ExtractedTextLine,
} from "./types";

export interface PipelineOptions {
  video: HTMLVideoElement;
  ideName?: IDEName;
  miniAssistantBounds?: BoundingBox | null;
  lastHash?: string | null;
  dedupThreshold?: number;
  generateCompressedFrame?: boolean;
}

export interface PipelineResult {
  observation: LocalVisionObservation;
  newHash: string;
  isDeduplicated: boolean;
  minimizedFrameBase64?: string | null;
}

/**
 * Runs the complete local vision processing pipeline on a single frame.
 */
export async function runLocalVisionPipeline(
  options: PipelineOptions
): Promise<PipelineResult> {
  const startTime = Date.now();
  const {
    video,
    ideName = "Unknown IDE",
    miniAssistantBounds,
    lastHash = null,
    dedupThreshold = 0.02,
    generateCompressedFrame = false,
  } = options;

  const width = video.videoWidth || 1280;
  const height = video.videoHeight || 720;

  // 1. Create main processing canvas
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });

  if (!ctx) {
    throw new Error("Unable to create 2D canvas context for local vision processing.");
  }

  // Draw current video frame to canvas
  ctx.drawImage(video, 0, 0, width, height);

  // 2. Perceptual Hash Deduplication
  const currentHash = computePerceptualHash(ctx, width, height);
  let isDeduplicated = false;

  if (lastHash) {
    const diff = compareHashes(lastHash, currentHash);
    if (diff < dedupThreshold) {
      isDeduplicated = true;
    }
  }

  // 3. Mask out floating mini assistant to prevent recursive feedback capture
  let recursionMaskApplied = false;
  if (miniAssistantBounds) {
    recursionMaskApplied = applyRecursionMask(ctx, miniAssistantBounds);
  }

  // 4. Segment into functional regions
  const { regions } = segmentFunctionalRegions({
    width,
    height,
    ideName,
    miniAssistantBounds,
  });

  // Find specific regions
  const topBarRegion = regions.find((r) => r.type === "topTabBar");
  const editorRegion = regions.find((r) => r.type === "codeEditor");
  const terminalRegion = regions.find((r) => r.type === "terminalLogcat");

  // 5. Regional OCR & Text Extraction
  const allLines: ExtractedTextLine[] = [];
  let tabTokens: string[] = [];
  let editorTextClues: string[] = [];
  let terminalErrors: string[] = [];
  const detectedWarnings: string[] = [];

  // A. Scan Top Bar for Tabs and File Names
  if (topBarRegion) {
    const topCanvas = cropRegion(canvas, topBarRegion.bounds);
    const topRes = await extractTextFromCanvas(topCanvas, "topTabBar", topBarRegion.bounds);
    tabTokens = topRes.fileTokens;
    allLines.push(...topRes.lines);
  }

  // B. Scan Editor Canvas for Code and Underline Errors
  if (editorRegion) {
    const editorCanvas = cropRegion(canvas, editorRegion.bounds);
    const editorRes = await extractTextFromCanvas(editorCanvas, "codeEditor", editorRegion.bounds);
    editorTextClues = editorRes.textClues;
    allLines.push(...editorRes.lines);
    if (editorRes.errors.length > 0) {
      terminalErrors.push(...editorRes.errors);
    }
    if (editorRes.warnings.length > 0) {
      detectedWarnings.push(...editorRes.warnings);
    }
  }

  // C. Scan Terminal / Logcat for Runtime Exceptions and Build Errors
  if (terminalRegion) {
    const termCanvas = cropRegion(canvas, terminalRegion.bounds);
    const termRes = await extractTextFromCanvas(termCanvas, "terminalLogcat", terminalRegion.bounds);
    allLines.push(...termRes.lines);
    if (termRes.errors.length > 0) {
      terminalErrors.push(...termRes.errors);
    }
  }

  // 6. Synthesize Structured Local Observation
  const synthesized = synthesizeLocalOCR(
    tabTokens,
    editorTextClues,
    terminalErrors,
    allLines,
    ideName
  );

  // 7. Sensitive Information Detection & Redaction
  const allSecrets: RedactedSecret[] = [];
  const secretBoxes: BoundingBox[] = [];

  // Redact from visible code snippet
  const { redactedText: safeCode, secrets: codeSecrets } = redactSensitiveText(
    synthesized.visibleCodeSnippet
  );
  synthesized.visibleCodeSnippet = safeCode;
  allSecrets.push(...codeSecrets);

  // Redact from text lines
  for (const line of synthesized.lines) {
    const { redactedText: safeLine, secrets: lineSecrets } = redactSensitiveText(line.text);
    if (lineSecrets.length > 0) {
      line.text = safeLine;
      allSecrets.push(...lineSecrets);
      secretBoxes.push(line.bounds);
    }
  }

  // Redact from detected errors
  synthesized.detectedErrors = synthesized.detectedErrors.map((err) => {
    const { redactedText, secrets } = redactSensitiveText(err);
    allSecrets.push(...secrets);
    return redactedText;
  });

  // 8. Visual Redaction on Canvas (Paint black bars over secret boxes)
  if (secretBoxes.length > 0) {
    applyVisualRedaction(ctx, secretBoxes);
  }

  // 9. Generate Minimized Visual Frame (ONLY if requested and consented)
  let minimizedFrameBase64: string | null = null;
  if (generateCompressedFrame) {
    // Crop to the active IDE window (excluding excess desktop margins) and downscale to max 960px
    const scale = Math.min(1.0, 960 / Math.max(width, height));
    const thumbCanvas = document.createElement("canvas");
    thumbCanvas.width = Math.round(width * scale);
    thumbCanvas.height = Math.round(height * scale);
    const thumbCtx = thumbCanvas.getContext("2d");

    if (thumbCtx) {
      thumbCtx.drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
      // Low quality JPEG (0.65) produces tiny ~40-60KB payloads
      minimizedFrameBase64 = thumbCanvas.toDataURL("image/jpeg", 0.65).split(",")[1] || null;
    }
  }

  const processingTimeMs = Date.now() - startTime;

  const observation: LocalVisionObservation = {
    timestamp: Date.now(),
    ideName,
    activeFile: synthesized.activeFile,
    openTabs: synthesized.openTabs,
    detectedLanguage: synthesized.detectedLanguage,
    regions,
    lines: synthesized.lines,
    visibleCodeSnippet: synthesized.visibleCodeSnippet,
    detectedErrors: synthesized.detectedErrors,
    detectedWarnings,
    redactedSecrets: allSecrets,
    confidence: synthesized.confidence,
    processingTimeMs,
    isDeduplicated,
    recursionMaskApplied,
  };

  return {
    observation,
    newHash: currentHash,
    isDeduplicated,
    minimizedFrameBase64,
  };
}
