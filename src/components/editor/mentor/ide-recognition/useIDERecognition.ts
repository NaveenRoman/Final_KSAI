"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  IDERecognitionResult,
  RecognitionOptions,
} from "./types";
import { FrameSampler } from "./frame-sampler";
import { classifyIDE } from "./recognition-engine";

export interface UseIDERecognitionReturn {
  result: IDERecognitionResult;
  isAnalyzing: boolean;
  triggerManualScan: () => void;
}

const INITIAL_RESULT: IDERecognitionResult = {
  ideName: "Unknown IDE",
  confidence: 0,
  status: "idle",
  evidence: [],
  timestamp: Date.now(),
};

export function useIDERecognition(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  stream: MediaStream | null,
  isPaused: boolean,
  options?: RecognitionOptions
): UseIDERecognitionReturn {
  const [result, setResult] = useState<IDERecognitionResult>(INITIAL_RESULT);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const samplerRef = useRef<FrameSampler | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize sampler on mount
  useEffect(() => {
    samplerRef.current = new FrameSampler();
    return () => {
      samplerRef.current = null;
    };
  }, []);

  /**
   * Performs an instant analysis scan of the current video frame.
   */
  const performScan = useCallback(() => {
    if (!videoRef.current || !stream || isPaused) return;

    const video = videoRef.current;
    if (video.readyState < 2 || video.videoWidth === 0) return;

    const videoTrack = stream.getVideoTracks()[0];
    const trackLabel = videoTrack?.label || "";
    const settings = videoTrack?.getSettings?.() as any;
    const displaySurface = settings?.displaySurface || "window";

    if (!samplerRef.current) return;

    setIsAnalyzing(true);
    try {
      const sample = samplerRef.current.sampleFromVideo(video, trackLabel, displaySurface);

      // If frame is identical to previous, retain current result and skip redundant computation
      if (sample && !sample.changed && options?.skipDuplicateFrames !== false) {
        setIsAnalyzing(false);
        return;
      }

      if (sample) {
        const recognitionResult = classifyIDE(sample.context, options);
        setResult(recognitionResult);
      }
    } catch (err) {
      console.warn("[useIDERecognition] Frame analysis encountered an error:", err);
    } finally {
      setIsAnalyzing(false);
    }
  }, [videoRef, stream, isPaused, options]);

  // Handle stream state changes (stop, pause, start)
  useEffect(() => {
    if (!stream) {
      setResult(INITIAL_RESULT);
      if (samplerRef.current) samplerRef.current.reset();
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    if (isPaused) {
      setResult((prev) => ({
        ...prev,
        status: "paused",
      }));
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    // Stream is active: perform immediate initial scan, then schedule periodic intervals
    performScan();

    const intervalMs = options?.intervalMs || 3500;
    timerRef.current = setInterval(() => {
      performScan();
    }, intervalMs);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [stream, isPaused, performScan, options?.intervalMs]);

  return {
    result,
    isAnalyzing,
    triggerManualScan: performScan,
  };
}
