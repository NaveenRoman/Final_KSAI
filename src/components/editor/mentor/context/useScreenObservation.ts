/**
 * Codexa AI — Screen Mentor Phase 2.5: Adaptive Continuous Screen Observation Hook
 * Continuously observes the authorized screen stream during an active session,
 * detects meaningful visual changes, deduplicates static frames, manages bounded
 * sampling queues, and updates the temporary session context.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { compareHashes, computePerceptualHash } from "../ide-recognition/frame-sampler";
import { classifyWorkspaceEnvironment } from "../ide-recognition/universal-registry";
import { ProactiveCoach, detectErrorsFromText, ProactiveIntervention } from "../coaching";
import { SessionContextManager } from "./session-context";
import {
  AdaptiveObservationConfig,
  ObservationEventDetail,
  ScreenObservationState,
  SessionContextData,
} from "./types";

const DEFAULT_CONFIG: AdaptiveObservationConfig = {
  baseIntervalMs: 2500,
  activeIntervalMs: 1200,
  idleIntervalMs: 5000,
  changeThreshold: 0.03, // 3% perceptual difference considered meaningful change
  maxRecentObservations: 20,
  maxQueueSize: 2,
};

export interface UseScreenObservationProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isSharing: boolean;
  isPaused: boolean;
  studentId?: string | null;
  studentName?: string | null;
  spokenLanguage?: string;
  config?: Partial<AdaptiveObservationConfig>;
  onMeaningfulChange?: (detail: ObservationEventDetail) => void;
  onAppSwitch?: (newApp: string, prevApp: string) => void;
  isStudentSpeaking?: boolean;
  onProactiveIntervention?: (intervention: ProactiveIntervention) => void;
}

export function useScreenObservation({
  videoRef,
  isSharing,
  isPaused,
  studentId = null,
  studentName = null,
  spokenLanguage = "en",
  config: userConfig,
  onMeaningfulChange,
  onAppSwitch,
  isStudentSpeaking = false,
  onProactiveIntervention,
}: UseScreenObservationProps) {
  const config = { ...DEFAULT_CONFIG, ...userConfig };

  // Context Manager & Proactive Coach
  const contextManagerRef = useRef<SessionContextManager>(
    new SessionContextManager(studentId, studentName, spokenLanguage)
  );
  const proactiveCoachRef = useRef<ProactiveCoach>(new ProactiveCoach());
  const isStudentSpeakingRef = useRef<boolean>(isStudentSpeaking);

  useEffect(() => {
    isStudentSpeakingRef.current = isStudentSpeaking;
  }, [isStudentSpeaking]);

  const [sessionContext, setSessionContext] = useState<SessionContextData>(
    contextManagerRef.current.getContext()
  );

  const [observationState, setObservationState] = useState<ScreenObservationState>({
    isObserving: false,
    isPaused: false,
    currentIntervalMs: config.baseIntervalMs,
    lastChangeDetectedAt: Date.now(),
    frameCount: 0,
    deduplicatedCount: 0,
    analyzedCount: 0,
    lastPerceptualHash: null,
    currentDifferenceRatio: 0,
    isProcessingFrame: false,
    recentChangeDetected: false,
  });

  const lastHashRef = useRef<string | null>(null);
  const lastEditorHashRef = useRef<string | null>(null);
  const lastTerminalHashRef = useRef<string | null>(null);
  const consecutiveDeduplicatedRef = useRef<number>(0);
  const isProcessingRef = useRef<boolean>(false);
  const timerRef = useRef<any>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Synchronize context changes to React state
  useEffect(() => {
    const unsubscribe = contextManagerRef.current.subscribe((updated) => {
      setSessionContext({ ...updated });
    });
    return unsubscribe;
  }, []);

  // Update profile attributes if props change
  useEffect(() => {
    contextManagerRef.current.setStudentProfile(studentId, studentName);
  }, [studentId, studentName]);

  /**
   * Samples current video frame and computes multi-region perceptual differences
   * (Full frame + Code Editor area + Terminal/Logcat panel).
   */
  const sampleFrame = useCallback((): {
    hash: string | null;
    diff: number;
    editorDiff: number;
    terminalDiff: number;
    canvas: HTMLCanvasElement | null;
    width: number;
    height: number;
  } => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return { hash: null, diff: 0, editorDiff: 0, terminalDiff: 0, canvas: null, width: 0, height: 0 };
    }

    const width = video.videoWidth;
    const height = video.videoHeight;

    if (!offscreenCanvasRef.current) {
      offscreenCanvasRef.current = document.createElement("canvas");
    }

    const canvas = offscreenCanvasRef.current;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) {
      return { hash: null, diff: 0, editorDiff: 0, terminalDiff: 0, canvas: null, width: 0, height: 0 };
    }

    ctx.drawImage(video, 0, 0, width, height);

    // 1. Full Frame Hash
    const currentHash = computePerceptualHash(ctx, width, height);

    // 2. Code Editor Region Hash (x: 15% to 85%, y: 12% to 75%)
    const edX = Math.floor(width * 0.15);
    const edY = Math.floor(height * 0.12);
    const edW = Math.max(16, Math.floor(width * 0.70));
    const edH = Math.max(16, Math.floor(height * 0.63));
    const editorCanvas = document.createElement("canvas");
    editorCanvas.width = edW;
    editorCanvas.height = edH;
    const edCtx = editorCanvas.getContext("2d");
    if (edCtx) {
      edCtx.drawImage(canvas, edX, edY, edW, edH, 0, 0, edW, edH);
    }
    const currentEditorHash = edCtx ? computePerceptualHash(edCtx, edW, edH) : currentHash;

    // 3. Terminal Region Hash (bottom 30%)
    const termY = Math.floor(height * 0.70);
    const termH = Math.max(16, Math.floor(height * 0.30));
    const termCanvas = document.createElement("canvas");
    termCanvas.width = width;
    termCanvas.height = termH;
    const termCtx = termCanvas.getContext("2d");
    if (termCtx) {
      termCtx.drawImage(canvas, 0, termY, width, termH, 0, 0, width, termH);
    }
    const currentTerminalHash = termCtx ? computePerceptualHash(termCtx, width, termH) : currentHash;

    let diff = 1.0;
    let editorDiff = 1.0;
    let terminalDiff = 1.0;

    if (lastHashRef.current) {
      diff = compareHashes(lastHashRef.current, currentHash);
    }
    if (lastEditorHashRef.current) {
      editorDiff = compareHashes(lastEditorHashRef.current, currentEditorHash);
    }
    if (lastTerminalHashRef.current) {
      terminalDiff = compareHashes(lastTerminalHashRef.current, currentTerminalHash);
    }

    return {
      hash: currentHash,
      diff,
      editorDiff,
      terminalDiff,
      canvas,
      width,
      height,
    };
  }, [videoRef]);

  /**
   * Core observation step executed adaptively.
   */
  const executeObservationCycle = useCallback(
    async (isManualTrigger: boolean = false, manualPrompt?: string) => {
      if (isProcessingRef.current && !isManualTrigger) {
        return; // Backpressure guard: skip cycle if previous frame is still evaluating
      }

      if (!isSharing || (isPaused && !isManualTrigger)) {
        return;
      }

      isProcessingRef.current = true;
      setObservationState((prev) => ({ ...prev, isProcessingFrame: true }));

      try {
        const { hash, diff, editorDiff, terminalDiff, canvas, width, height } = sampleFrame();

        if (!hash || !canvas) {
          isProcessingRef.current = false;
          setObservationState((prev) => ({ ...prev, isProcessingFrame: false }));
          return;
        }

        const maxDiff = Math.max(diff, editorDiff, terminalDiff);
        const isPeriodicRefresh = consecutiveDeduplicatedRef.current >= 4;
        const isMeaningfulChange =
          isManualTrigger ||
          maxDiff >= config.changeThreshold ||
          editorDiff >= 0.02 ||
          terminalDiff >= 0.02 ||
          isPeriodicRefresh ||
          !lastHashRef.current;

        setObservationState((prev) => ({
          ...prev,
          frameCount: prev.frameCount + 1,
          currentDifferenceRatio: maxDiff,
          lastPerceptualHash: hash,
        }));

        if (isMeaningfulChange) {
          // Meaningful change or periodic refresh triggered
          lastHashRef.current = hash;
          consecutiveDeduplicatedRef.current = 0;
          const now = Date.now();

          // Accelerate sampling cadence
          const nextInterval = config.activeIntervalMs;

          setObservationState((prev) => ({
            ...prev,
            analyzedCount: prev.analyzedCount + 1,
            lastChangeDetectedAt: now,
            currentIntervalMs: nextInterval,
            recentChangeDetected: true,
            isProcessingFrame: false,
          }));

          if (manualPrompt) {
            contextManagerRef.current.recordStudentQuestion(manualPrompt);
          }

          // Evaluate Universal Classification
          const currentCtx = contextManagerRef.current.getContext();
          const startGenId = currentCtx.generationId;

          const tokensForClassification = [
            currentCtx.visibleActiveFile || "",
            currentCtx.visibleCodeSnippet || "",
            currentCtx.visibleTerminalOutput || "",
          ];

          const universalResult = classifyWorkspaceEnvironment({
            tokens: tokensForClassification,
            context: { width, height },
            activeFile: currentCtx.visibleActiveFile,
          });

          // Guard against stale async results: drop if context generation changed
          if (contextManagerRef.current.getContext().generationId !== startGenId) {
            return;
          }

          if (universalResult.applicationName !== "Unknown IDE" && universalResult.confidence >= 0.65) {
            const prevApp = currentCtx.currentApplication;
            const appChanged = contextManagerRef.current.onApplicationSwitch(
              universalResult.applicationName,
              universalResult.confidence
            );
            if (appChanged) {
              onAppSwitch?.(universalResult.applicationName, prevApp);
            }
          }

          if (universalResult.programmingLanguages.length > 0 || universalResult.frameworks.length > 0) {
            contextManagerRef.current.updateLanguageAndFramework(
              universalResult.programmingLanguages[0] || currentCtx.detectedProgrammingLanguage,
              universalResult.frameworks[0] || currentCtx.detectedFramework,
              universalResult.epistemicStatus.programmingLanguage,
              universalResult.epistemicStatus.framework,
              universalResult.developmentDomain
            );
          }

          // Evaluate Error Intelligence & Proactive Coaching
          const detectedErrors = detectErrorsFromText(tokensForClassification, {
            application: universalResult.applicationName !== "Unknown IDE" ? universalResult.applicationName : currentCtx.currentApplication,
            language: currentCtx.detectedProgrammingLanguage,
            framework: currentCtx.detectedFramework,
          });

          const coachingResult = proactiveCoachRef.current.processObservation(
            detectedErrors,
            tokensForClassification,
            isStudentSpeakingRef.current
          );

          if (detectedErrors.length > 0 || coachingResult.resolvedErrors.length > 0) {
            contextManagerRef.current.updateStructuredErrors(proactiveCoachRef.current.getActiveErrors());
          }

          if (coachingResult.intervention) {
            onProactiveIntervention?.(coachingResult.intervention);
          }

          contextManagerRef.current.recordObservation(
            isManualTrigger
              ? `Manual inquiry: ${manualPrompt || "Student analyzed screen"}`
              : isPeriodicRefresh
              ? `Periodic freshness scan`
              : `Visual change detected (max diff: ${(maxDiff * 100).toFixed(1)}%)`,
            isManualTrigger ? "step_action" : "general"
          );

          onMeaningfulChange?.({
            type: "frame_changed",
            summary: `Frame change detected (${(maxDiff * 100).toFixed(1)}%)`,
            context: contextManagerRef.current.getContext(),
            timestamp: now,
          });
        } else {
          // Deduplicated identical frame
          consecutiveDeduplicatedRef.current += 1;
          const now = Date.now();
          const timeSinceChange = now - observationState.lastChangeDetectedAt;

          // If static for > 6 seconds, decelerate interval to idle cadence (cost & CPU control)
          const nextInterval =
            timeSinceChange > 6000 ? config.idleIntervalMs : config.baseIntervalMs;

          setObservationState((prev) => ({
            ...prev,
            deduplicatedCount: prev.deduplicatedCount + 1,
            currentIntervalMs: nextInterval,
            recentChangeDetected: false,
            isProcessingFrame: false,
          }));
        }
      } catch (err) {
        console.warn("[useScreenObservation] Observation cycle error:", err);
      } finally {
        isProcessingRef.current = false;
        setObservationState((prev) => ({ ...prev, isProcessingFrame: false }));
      }
    },
    [isSharing, isPaused, sampleFrame, config, onMeaningfulChange, onAppSwitch, observationState.lastChangeDetectedAt]
  );

  /**
   * Main adaptive observation loop.
   */
  useEffect(() => {
    if (!isSharing || isPaused) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setObservationState((prev) => ({
        ...prev,
        isObserving: false,
        isPaused: isPaused && isSharing,
      }));
      return;
    }

    setObservationState((prev) => ({
      ...prev,
      isObserving: true,
      isPaused: false,
    }));

    let isMounted = true;

    const scheduleNext = () => {
      if (!isMounted || !isSharing || isPaused) return;

      timerRef.current = setTimeout(async () => {
        await executeObservationCycle(false);
        if (isMounted && isSharing && !isPaused) {
          scheduleNext();
        }
      }, observationState.currentIntervalMs);
    };

    scheduleNext();

    return () => {
      isMounted = false;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isSharing, isPaused, observationState.currentIntervalMs, executeObservationCycle]);

  /**
   * Immediate inquiry trigger (when student asks a question via voice or text).
   * Bypasses the adaptive timer and forces an instant observation analysis.
   */
  const triggerImmediateInquiry = useCallback(
    async (question?: string) => {
      await executeObservationCycle(true, question);
    },
    [executeObservationCycle]
  );

  /**
   * Resets temporary session context and clears observation buffers.
   */
  const resetSession = useCallback(() => {
    lastHashRef.current = null;
    contextManagerRef.current.resetContext();
    setObservationState({
      isObserving: false,
      isPaused: false,
      currentIntervalMs: config.baseIntervalMs,
      lastChangeDetectedAt: Date.now(),
      frameCount: 0,
      deduplicatedCount: 0,
      analyzedCount: 0,
      lastPerceptualHash: null,
      currentDifferenceRatio: 0,
      isProcessingFrame: false,
      recentChangeDetected: false,
    });
  }, [config.baseIntervalMs]);

  // Clean up session context when sharing ends
  useEffect(() => {
    if (!isSharing) {
      resetSession();
    }
  }, [isSharing, resetSession]);

  return {
    sessionContext,
    contextManager: contextManagerRef.current,
    observationState,
    proactiveCoach: proactiveCoachRef.current,
    triggerImmediateInquiry,
    resetSession,
  };
}
