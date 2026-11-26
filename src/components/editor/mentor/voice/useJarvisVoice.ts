/**
 * Codexa AI — Screen Mentor Phase 2.4: useJarvisVoice Hook
 * React hook integrating the isolated JARVIS voice engine with Codexa Screen Mentor.
 * Connects student session profiles, IDE recognition events, multilingual speech,
 * personalized greetings, and conversational TEACH & AUTO CODE workflows.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IDEName, IDERecognitionResult } from "../ide-recognition/types";
import { JarvisVoiceAdapter } from "./jarvis-voice-adapter";
import { JarvisLiveClient } from "./jarvis-live-client";
import {
  formatGreeting,
  WORKFLOW_PHRASES,
} from "./multilingual-catalog";
import {
  DEFAULT_ANNOUNCEMENT_OPTIONS,
  SpeechAnnouncerGuard,
} from "./speech-announcer";
import {
  JarvisVoiceState,
  VoiceAnnouncementOptions,
  VoiceLanguage,
  VoiceSessionState,
} from "./types";

export interface UseJarvisVoiceProps {
  isSharing: boolean;
  isPaused: boolean;
  ideResult: IDERecognitionResult;
  studentName?: string | null;
  initialLanguage?: VoiceLanguage;
  announcementOptions?: Partial<VoiceAnnouncementOptions>;
  autoStart?: boolean;
  consentGranted?: boolean;
  onTeachAction?: (question?: string) => void;
  onAutoCodeAction?: (question?: string) => void;
}

export function useJarvisVoice({
  isSharing,
  isPaused,
  ideResult,
  studentName = null,
  initialLanguage = "en",
  announcementOptions,
  autoStart = true,
  consentGranted,
  onTeachAction,
  onAutoCodeAction,
}: UseJarvisVoiceProps) {
  // Voice engine adapter instance (persists across renders)
  const adapterRef = useRef<JarvisVoiceAdapter | null>(null);
  const liveClientRef = useRef<JarvisLiveClient | null>(null);
  const [isLiveGatewayConnected, setIsLiveGatewayConnected] = useState<boolean>(false);
  const announcerRef = useRef<SpeechAnnouncerGuard>(
    new SpeechAnnouncerGuard(announcementOptions)
  );

  // Session-level flags to prevent repeated greetings on re-renders
  const hasGreetedRef = useRef<boolean>(false);
  const isSessionActiveRef = useRef<boolean>(false);
  const hasExplicitlyStoppedRef = useRef<boolean>(false);

  // State
  const [sessionState, setSessionState] = useState<VoiceSessionState>({
    voiceState: "OFFLINE",
    isMicMuted: false,
    isSpeakerMuted: false,
    selectedLanguage: initialLanguage,
    transcript: "",
    lastSpokenText: null,
    errorMessage: null,
    isPermissionGranted: false,
    hasGreeted: false,
    proactiveAnnouncementsEnabled: announcementOptions?.enabled ?? DEFAULT_ANNOUNCEMENT_OPTIONS.enabled,
    lastAnnouncedApp: null,
    history: [],
  });

  // Lazy initialize voice adapter
  const getAdapter = useCallback(() => {
    if (!adapterRef.current) {
      adapterRef.current = new JarvisVoiceAdapter(sessionState.selectedLanguage);

      adapterRef.current.onStateChange((state) => {
        setSessionState((prev) => ({ ...prev, voiceState: state }));
      });

      adapterRef.current.onTranscript((trans, isFinal) => {
        setSessionState((prev) => ({
          ...prev,
          transcript: trans,
          ...(isFinal
            ? {
                history: [
                  ...prev.history.slice(-30),
                  {
                    id: crypto.randomUUID(),
                    role: "student",
                    text: trans,
                    timestamp: Date.now(),
                    language: prev.selectedLanguage,
                  },
                ],
              }
            : {}),
        }));
      });

      adapterRef.current.onError((err) => {
        setSessionState((prev) => ({ ...prev, errorMessage: err }));
      });
    }
    return adapterRef.current;
  }, [sessionState.selectedLanguage]);

  // Synchronize pause state with adapter
  useEffect(() => {
    if (adapterRef.current) {
      adapterRef.current.setPaused(isPaused);
    }
  }, [isPaused]);

  // Synchronize mute state with adapter
  useEffect(() => {
    if (adapterRef.current) {
      adapterRef.current.setMuted(sessionState.isSpeakerMuted);
    }
  }, [sessionState.isSpeakerMuted]);

  // Synchronize proactive announcement settings
  useEffect(() => {
    announcerRef.current.updateOptions({
      enabled: sessionState.proactiveAnnouncementsEnabled,
      ...announcementOptions,
    });
  }, [sessionState.proactiveAnnouncementsEnabled, announcementOptions]);

  /**
   * Speak a phrase through JARVIS, recording it in session history.
   */
  const speakText = useCallback(
    async (text: string, lang?: VoiceLanguage) => {
      const adapter = getAdapter();
      const targetLang = lang || sessionState.selectedLanguage;

      setSessionState((prev) => ({
        ...prev,
        lastSpokenText: text,
        history: [
          ...prev.history.slice(-30),
          {
            id: crypto.randomUUID(),
            role: "codexa",
            text,
            timestamp: Date.now(),
            language: targetLang,
          },
        ],
      }));

      await adapter.speak(text, { language: targetLang });
    },
    [getAdapter, sessionState.selectedLanguage]
  );

  /**
   * Personalized greeting execution:
   * Called once when student explicitly activates voice / enables mic.
   * Never hardcodes the student's name, handles missing names gracefully.
   */
  const triggerGreeting = useCallback(
    async (overrideName?: string | null) => {
      if (hasGreetedRef.current) return;
      hasGreetedRef.current = true;

      const nameToUse = overrideName !== undefined ? overrideName : studentName;
      const greeting = formatGreeting(sessionState.selectedLanguage, nameToUse);

      setSessionState((prev) => ({ ...prev, hasGreeted: true }));
      await speakText(greeting);
    },
    [speakText, sessionState.selectedLanguage, studentName]
  );

  /**
   * Activates JARVIS Voice session (handles permissions & initial greeting).
   */
  const startVoiceSession = useCallback(async () => {
    // Duplicate session guard
    if (isSessionActiveRef.current) {
      return true;
    }

    hasExplicitlyStoppedRef.current = false;
    setSessionState((prev) => ({ ...prev, errorMessage: null }));

    // Connect to genuine original JARVIS voice gateway
    try {
      const liveClient = new JarvisLiveClient({
        onStateChange: (state) => {
          setSessionState((prev) => ({ ...prev, voiceState: state }));
        },
        onTranscript: (trans, isFinal, role) => {
          setSessionState((prev) => ({
            ...prev,
            transcript: trans,
            ...(isFinal
              ? {
                  history: [
                    ...prev.history.slice(-30),
                    {
                      id: crypto.randomUUID(),
                      role: role === "user" ? "student" : "codexa",
                      text: trans,
                      timestamp: Date.now(),
                      language: prev.selectedLanguage,
                    },
                  ],
                }
              : {}),
          }));
        },
        onInterrupted: () => {
          setSessionState((prev) => ({
            ...prev,
            voiceState: "INTERRUPTED",
          }));
          setTimeout(() => {
            setSessionState((prev) =>
              prev.voiceState === "INTERRUPTED" ? { ...prev, voiceState: "LISTENING" } : prev
            );
          }, 1000);
        },
        onError: (err) => {
          console.warn("[useJarvisVoice] Live gateway notice:", err);
          setSessionState((prev) => ({ ...prev, errorMessage: err }));
        },
      });

      const connected = await liveClient.connect({
        studentName,
        ideName: ideResult.ideName,
        language: sessionState.selectedLanguage,
      });

      if (connected) {
        liveClientRef.current = liveClient;
        isSessionActiveRef.current = true;
        hasGreetedRef.current = true;
        setIsLiveGatewayConnected(true);
        setSessionState((prev) => ({
          ...prev,
          isPermissionGranted: true,
          hasGreeted: true,
          errorMessage: null,
        }));
        return true;
      } else {
        setSessionState((prev) => ({
          ...prev,
          voiceState: "ERROR",
          errorMessage: prev.errorMessage || "Unable to establish connection to JARVIS Voice Gateway (127.0.0.1:8765)",
        }));
        return false;
      }
    } catch (e: any) {
      console.warn("[useJarvisVoice] Voice initialization error:", e);
      setSessionState((prev) => ({
        ...prev,
        voiceState: "ERROR",
        errorMessage: e.message || "Failed to initialize JARVIS voice session",
      }));
      return false;
    }
  }, [studentName, ideResult.ideName, sessionState.selectedLanguage]);

  /**
   * Stops active JARVIS Voice session and releases audio devices.
   */
  const stopVoiceSession = useCallback(() => {
    hasExplicitlyStoppedRef.current = true;
    isSessionActiveRef.current = false;
    setIsLiveGatewayConnected(false);
    if (liveClientRef.current) {
      liveClientRef.current.disconnect();
      liveClientRef.current = null;
    }
    if (adapterRef.current) {
      adapterRef.current.dispose();
      adapterRef.current = null;
    }
    announcerRef.current.reset();
    setSessionState((prev) => ({
      ...prev,
      voiceState: "OFFLINE",
      transcript: "",
    }));
  }, []);

  /**
   * Immediate speech interruption.
   */
  const interrupt = useCallback(() => {
    if (liveClientRef.current) {
      liveClientRef.current.interrupt();
    }
    if (adapterRef.current) {
      adapterRef.current.interrupt();
    }
  }, []);

  /**
   * Toggles microphone/speaker mute.
   */
  const toggleMute = useCallback(() => {
    setSessionState((prev) => {
      const nextMuted = !prev.isSpeakerMuted;
      if (liveClientRef.current) {
        liveClientRef.current.setMuted(nextMuted);
      }
      if (adapterRef.current) {
        adapterRef.current.setMuted(nextMuted);
      }
      return {
        ...prev,
        isMicMuted: nextMuted,
        isSpeakerMuted: nextMuted,
      };
    });
  }, []);

  /**
   * Changes the active language (English, Telugu, Hindi).
   */
  const changeLanguage = useCallback(
    (lang: VoiceLanguage) => {
      setSessionState((prev) => ({ ...prev, selectedLanguage: lang }));
      if (adapterRef.current) {
        adapterRef.current.setLanguage(lang);
      }
    },
    []
  );

  /**
   * Toggles student-controlled proactive IDE announcements.
   */
  const toggleProactiveAnnouncements = useCallback(() => {
    setSessionState((prev) => {
      const nextEnabled = !prev.proactiveAnnouncementsEnabled;
      announcerRef.current.updateOptions({ enabled: nextEnabled });
      return { ...prev, proactiveAnnouncementsEnabled: nextEnabled };
    });
  }, []);

  /**
   * Evaluates foreground IDE recognition changes for proactive announcements.
   * Enforces confidence thresholds (>=0.70) and 25s cooldowns.
   */
  useEffect(() => {
    if (!isSessionActiveRef.current || !sessionState.isPermissionGranted) {
      return;
    }

    const evaluation = announcerRef.current.evaluate({
      ideResult,
      language: sessionState.selectedLanguage,
      isPaused,
      isMuted: sessionState.isSpeakerMuted,
      isSharing,
    });

    if (evaluation.shouldAnnounce && evaluation.message && evaluation.targetApp) {
      announcerRef.current.recordAnnouncement(evaluation.targetApp);
      setSessionState((prev) => ({
        ...prev,
        lastAnnouncedApp: evaluation.targetApp,
      }));
      if (liveClientRef.current && isLiveGatewayConnected) {
        liveClientRef.current.sendContextUpdate(evaluation.targetApp, ideResult.confidence);
      } else {
        speakText(evaluation.message);
      }
    }
  }, [
    ideResult,
    isSharing,
    isPaused,
    sessionState.isSpeakerMuted,
    sessionState.selectedLanguage,
    sessionState.isPermissionGranted,
    isLiveGatewayConnected,
    speakText,
  ]);

  /**
   * TEACH Voice Action:
   * Student asks a question by voice; vision engine analyzes screen context;
   * JARVIS speaks the pedagogical headline or guidance.
   */
  const triggerVoiceTeach = useCallback(
    async (explicitQuestion?: string) => {
      const q = explicitQuestion || sessionState.transcript;
      if (adapterRef.current) {
        adapterRef.current.setThinking(true);
      }
      if (onTeachAction) {
        onTeachAction(q || undefined);
      }
    },
    [sessionState.transcript, onTeachAction]
  );

  /**
   * AUTO CODE Voice Action:
   * Student requests code change by voice; proposal is synthesized;
   * JARVIS explains the proposed code changes (never modifying files automatically).
   */
  const triggerVoiceAutoCode = useCallback(
    async (explicitRequest?: string) => {
      const req = explicitRequest || sessionState.transcript;
      if (adapterRef.current) {
        adapterRef.current.setThinking(true);
      }
      if (onAutoCodeAction) {
        onAutoCodeAction(req || undefined);
      }
    },
    [sessionState.transcript, onAutoCodeAction]
  );

  /**
   * Voice explanation helper for TEACH response.
   */
  const speakGuidance = useCallback(
    async (headline: string, explanation?: string) => {
      if (adapterRef.current) {
        adapterRef.current.setThinking(false);
      }
      const textToSpeak = `${headline}. ${explanation || ""}`.trim();
      if (textToSpeak) {
        await speakText(textToSpeak);
      }
    },
    [speakText]
  );

  /**
   * Voice explanation helper for AUTO CODE proposal.
   */
  const speakAutoCodeExplanation = useCallback(
    async (targetFile: string, customExplanation?: string) => {
      if (adapterRef.current) {
        adapterRef.current.setThinking(false);
      }
      const phrases = WORKFLOW_PHRASES[sessionState.selectedLanguage] || WORKFLOW_PHRASES.en;
      const explanation = customExplanation
        ? `${customExplanation} Review this proposal in Codexa before applying.`
        : phrases.autoCodeExplain(targetFile);

      await speakText(explanation);
    },
    [sessionState.selectedLanguage, speakText]
  );

  // Synchronize screen sharing with automatic JARVIS voice session
  useEffect(() => {
    if (isSharing) {
      const isConsentOk = consentGranted !== undefined ? consentGranted : true;
      if (
        autoStart &&
        isConsentOk &&
        !isSessionActiveRef.current &&
        !hasExplicitlyStoppedRef.current &&
        sessionState.voiceState === "OFFLINE"
      ) {
        startVoiceSession();
      }
    } else {
      hasExplicitlyStoppedRef.current = false;
      if (isSessionActiveRef.current) {
        stopVoiceSession();
      }
    }
  }, [isSharing, autoStart, consentGranted, sessionState.voiceState, startVoiceSession, stopVoiceSession]);

  // Teardown on unmount
  useEffect(() => {
    return () => {
      if (adapterRef.current) {
        adapterRef.current.dispose();
        adapterRef.current = null;
      }
      isSessionActiveRef.current = false;
    };
  }, []);

  const sendContextUpdate = useCallback(
    (
      ideName: string,
      confidence: number,
      details: string = "",
      extra?: {
        language?: string;
        framework?: string;
        domain?: string;
        active_file?: string | null;
        errors?: string[];
      }
    ) => {
      if (liveClientRef.current) {
        liveClientRef.current.sendContextUpdate(ideName, confidence, details, extra);
      }
    },
    []
  );

  const sendTextQuery = useCallback((content: string) => {
    if (liveClientRef.current) {
      liveClientRef.current.sendTextQuery(content);
    }
  }, []);

  return {
    voiceState: sessionState.voiceState,
    isMicMuted: sessionState.isMicMuted,
    isSpeakerMuted: sessionState.isSpeakerMuted,
    isLiveGatewayConnected,
    selectedLanguage: sessionState.selectedLanguage,
    transcript: sessionState.transcript,
    lastSpokenText: sessionState.lastSpokenText,
    errorMessage: sessionState.errorMessage,
    hasGreeted: sessionState.hasGreeted,
    proactiveAnnouncementsEnabled: sessionState.proactiveAnnouncementsEnabled,
    lastAnnouncedApp: sessionState.lastAnnouncedApp,
    history: sessionState.history,
    startVoiceSession,
    stopVoiceSession,
    interrupt,
    toggleMute,
    changeLanguage,
    toggleProactiveAnnouncements,
    speakText,
    triggerGreeting,
    triggerVoiceTeach,
    triggerVoiceAutoCode,
    speakGuidance,
    speakAutoCodeExplanation,
    sendContextUpdate,
    sendTextQuery,
  };
}
