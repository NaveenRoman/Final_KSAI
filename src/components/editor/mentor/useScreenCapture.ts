"use client";

import { useState, useRef, useEffect, useCallback } from "react";

export type CaptureStatus = "idle" | "requesting" | "sharing" | "paused" | "error";

export interface StreamMetadata {
  label: string;
  width: number;
  height: number;
  frameRate?: number;
  displaySurface?: "window" | "browser" | "monitor" | string;
}

export interface ScreenCaptureError {
  code:
    | "BROWSER_UNSUPPORTED"
    | "PERMISSION_DENIED"
    | "NOT_FOUND"
    | "SYSTEM_RESTRICTION"
    | "UNKNOWN_ERROR";
  message: string;
  details?: string;
}

export interface UseScreenCaptureReturn {
  stream: MediaStream | null;
  status: CaptureStatus;
  isSharing: boolean;
  isPaused: boolean;
  isSupported: boolean;
  metadata: StreamMetadata | null;
  error: ScreenCaptureError | null;
  startCapture: (preferredSurface?: "monitor" | "window") => Promise<MediaStream | null>;
  stopCapture: () => void;
  togglePause: () => void;
  clearError: () => void;
}

export function useScreenCapture(): UseScreenCaptureReturn {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [status, setStatus] = useState<CaptureStatus>("idle");
  const [metadata, setMetadata] = useState<StreamMetadata | null>(null);
  const [error, setError] = useState<ScreenCaptureError | null>(null);

  // Store active stream in ref to guarantee access during unmount cleanup
  const streamRef = useRef<MediaStream | null>(null);

  // Check browser support
  const isSupported =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === "function");

  /**
   * Internal helper to terminate all media tracks safely.
   */
  const terminateTracks = useCallback((activeStream: MediaStream | null) => {
    if (!activeStream) return;
    try {
      const tracks = activeStream.getTracks();
      tracks.forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          console.warn("[ScreenCapture] Error stopping track:", e);
        }
      });
    } catch (e) {
      console.warn("[ScreenCapture] Error getting tracks:", e);
    }
  }, []);

  /**
   * Stops the active screen capture session and resets state.
   */
  const stopCapture = useCallback(() => {
    if (streamRef.current) {
      terminateTracks(streamRef.current);
      streamRef.current = null;
    }
    setStream(null);
    setMetadata(null);
    setStatus("idle");
  }, [terminateTracks]);

  /**
   * Toggles pause/resume on the active video track.
   * When paused, track.enabled is false (freezing video output).
   */
  const togglePause = useCallback(() => {
    if (!streamRef.current) return;

    const videoTracks = streamRef.current.getVideoTracks();
    if (videoTracks.length === 0) return;

    const isCurrentlyEnabled = videoTracks[0].enabled;
    const newEnabledState = !isCurrentlyEnabled;

    videoTracks.forEach((track) => {
      track.enabled = newEnabledState;
    });

    setStatus(newEnabledState ? "sharing" : "paused");
  }, []);

  /**
   * Initiates browser window/screen sharing with explicit user permission.
   */
  const startCapture = useCallback(
    async (preferredSurface: "monitor" | "window" = "monitor"): Promise<MediaStream | null> => {
      // 1. Verify browser compatibility
      if (!isSupported) {
        const unsupportedErr: ScreenCaptureError = {
          code: "BROWSER_UNSUPPORTED",
          message:
            "Your current browser does not support window or screen capture. Please use desktop Chrome, Edge, Brave, or Firefox.",
        };
        setError(unsupportedErr);
        setStatus("error");
        return null;
      }

      // 2. Clean up any previous session before starting a new one
      if (streamRef.current) {
        stopCapture();
      }

      setStatus("requesting");
      setError(null);

      try {
        // Request screen/window sharing with settings tailored for IDE observation
        const displayStream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            cursor: "always",
            displaySurface: preferredSurface,
            frameRate: { ideal: 15, max: 30 },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          } as MediaTrackConstraints,
          audio: false, // We do not capture system/mic audio for screen mentor
          selfBrowserSurface: "exclude", // Suggests excluding the current browser tab to focus on desktop IDEs
        } as any);

        const videoTrack = displayStream.getVideoTracks()[0];

        if (!videoTrack) {
          throw new Error("No video track received from screen capture.");
        }

        // Extract metadata from track settings
        const settings = videoTrack.getSettings();
        const streamInfo: StreamMetadata = {
          label: videoTrack.label || "Shared Window",
          width: settings.width || 1920,
          height: settings.height || 1080,
          frameRate: settings.frameRate,
          displaySurface: (settings as any).displaySurface || preferredSurface,
        };

        // Handle user stopping stream via browser native "Stop sharing" chrome banner
        videoTrack.onended = () => {
          stopCapture();
        };

        // Handle device sleep or window minimize
        videoTrack.onmute = () => {
          // Keep stream alive, but mark status
          setStatus((prev) => (prev === "sharing" ? "paused" : prev));
        };

        videoTrack.onunmute = () => {
          setStatus((prev) => (prev === "paused" ? "sharing" : prev));
        };

        streamRef.current = displayStream;
        setStream(displayStream);
        setMetadata(streamInfo);
        setStatus("sharing");

        return displayStream;
      } catch (err: any) {
        console.error("[ScreenCapture] Error requesting screen share:", err);

        let captureError: ScreenCaptureError;

        if (err.name === "NotAllowedError") {
          captureError = {
            code: "PERMISSION_DENIED",
            message: "Screen sharing was cancelled or permission was denied.",
            details: "Please click 'Start Sharing' and allow access to your IDE window.",
          };
        } else if (err.name === "NotFoundError") {
          captureError = {
            code: "NOT_FOUND",
            message: "No compatible display or window source was found.",
          };
        } else if (err.name === "NotReadableError") {
          captureError = {
            code: "SYSTEM_RESTRICTION",
            message: "Operating system or browser permissions prevented screen capture.",
            details: "Check your OS Screen Recording privacy settings (e.g., macOS Privacy & Security / Windows Permissions).",
          };
        } else {
          captureError = {
            code: "UNKNOWN_ERROR",
            message: err.message || "Failed to start screen capture.",
          };
        }

        setError(captureError);
        setStatus("error");
        return null;
      }
    },
    [isSupported, stopCapture]
  );

  const clearError = useCallback(() => {
    setError(null);
    if (status === "error") {
      setStatus(streamRef.current ? "sharing" : "idle");
    }
  }, [status]);

  // Clean up all media tracks automatically when component unmounts
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        terminateTracks(streamRef.current);
        streamRef.current = null;
      }
    };
  }, [terminateTracks]);

  return {
    stream,
    status,
    isSharing: status === "sharing" || status === "paused",
    isPaused: status === "paused",
    isSupported,
    metadata,
    error,
    startCapture,
    stopCapture,
    togglePause,
    clearError,
  };
}
