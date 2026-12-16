"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  X,
  Minimize2,
  Maximize2,
  MonitorSmartphone,
  Play,
  Square,
  Pause,
  AlertTriangle,
  ShieldCheck,
  Info,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  Laptop,
  Code2,
  Lock,
  GraduationCap,
  Wand2,
  Monitor,
  Layout,
  UserCheck,
} from "lucide-react";
import { useEditorTheme } from "../EditorTheme";
import { useScreenCapture } from "./useScreenCapture";
import { useIDERecognition } from "./ide-recognition";
import { useDocumentPiP } from "./useDocumentPiP";
import FloatingMiniMentor from "./FloatingMiniMentor";
import { useScreenVision } from "./vision/useScreenVision";
import { CloudConsentModal } from "./vision/CloudConsentModal";
import { InitialVoiceConsentModal } from "./vision/InitialVoiceConsentModal";
import VisualHighlightOverlay from "./vision/VisualHighlightOverlay";
import { useJarvisVoice } from "./voice";
import { useScreenObservation } from "./context/useScreenObservation";

interface ScreenMentorStudioProps {
  open: boolean;
  onClose: () => void;
}

interface GateStatus {
  loading: boolean;
  allowed: boolean;
  reason?: "FEATURE_DISABLED" | "UNAUTHENTICATED" | "UNAUTHORIZED_TESTER" | string | null;
  message?: string;
  userRole?: string | null;
  userName?: string | null;
  phase: string;
}

export default function ScreenMentorStudio({
  open,
  onClose,
}: ScreenMentorStudioProps) {
  const { darkMode } = useEditorTheme();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMaximized, setIsMaximized] = useState(false);

  // Server-side tester authorization gate state
  const [gateStatus, setGateStatus] = useState<GateStatus>({
    loading: true,
    allowed: true, // Default optimistic in local dev
    phase: "2.2",
  });

  const [showEvidence, setShowEvidence] = useState(false);
  const [viewMode, setViewMode] = useState<"studio" | "mini">("studio");
  const [isInitialConsentModalOpen, setIsInitialConsentModalOpen] = useState(false);

  // Document Picture-in-Picture Hook
  const {
    isSupported: isPiPSupported,
    isPiPActive,
    pipWindow,
    requestPiPWindow,
    closePiPWindow,
  } = useDocumentPiP();

  const handleTogglePiP = async () => {
    if (pipWindow) {
      closePiPWindow();
      setViewMode("studio");
    } else {
      const win = await requestPiPWindow({ width: 380, height: 500 });
      if (win) {
        setViewMode("mini");
      }
    }
  };

  // Screen capture hook
  const {
    stream,
    status,
    isSharing,
    isPaused,
    isSupported,
    metadata,
    error,
    startCapture,
    stopCapture,
    togglePause,
    clearError,
  } = useScreenCapture();

  // IDE Recognition hook (Phase 2.2)
  const {
    result: ideResult,
    isAnalyzing: isAnalyzingIDE,
    triggerManualScan,
  } = useIDERecognition(videoRef, stream, isPaused, { intervalMs: 3500 });

  // Screen Vision hook (Phase 2.3)
  const {
    observation: visionObservation,
    cloudConsent,
    isAnalyzing: isAnalyzingVision,
    cloudResult,
    isConsentModalOpen,
    pendingIntent,
    pendingPrompt,
    grantConsent,
    denyConsent,
    revokeConsent,
    setIsConsentModalOpen,
    triggerVisionAction,
    checkNextStep,
  } = useScreenVision({
    videoRef,
    isSharing,
    isPaused,
    ideName: ideResult.ideName,
  });

  // Genuine JARVIS Multilingual Voice Engine Coordinator (Phase 2.4.2)
  // Coordinates single shared voice session across Studio dialog, Floating Mini, and PiP windows
  const jarvisVoice = useJarvisVoice({
    isSharing,
    isPaused,
    ideResult,
    studentName: gateStatus.userName,
    autoStart: true,
    consentGranted: cloudConsent === "granted",
    onTeachAction: (q) => handleTeach(q),
    onAutoCodeAction: (q) => handleAutoCode(q),
  });

  // Continuous Adaptive Screen Observation & Universal Context (Phase 2.5 Stage C)
  const {
    sessionContext,
    observationState,
    triggerImmediateInquiry,
  } = useScreenObservation({
    videoRef,
    isSharing,
    isPaused,
    studentId: gateStatus.userRole ? "student-auth" : null,
    studentName: gateStatus.userName,
    isStudentSpeaking: jarvisVoice.voiceState === "LISTENING" || jarvisVoice.voiceState === "INTERRUPTED",
    onProactiveIntervention: (intervention) => {
      if (jarvisVoice.isLiveGatewayConnected) {
        const lang = jarvisVoice.selectedLanguage;
        jarvisVoice.sendErrorAlert({
          fingerprint: intervention.error.fingerprint,
          summary: intervention.error.summary,
          severity: intervention.error.severity,
          announcement: intervention.announcementText[lang] || intervention.announcementText.en,
          application: intervention.error.application,
        });
      }
    },
    onMeaningfulChange: (detail) => {
      if (jarvisVoice.isLiveGatewayConnected) {
        jarvisVoice.sendContextUpdate(
          detail.context.currentApplication || ideResult.ideName,
          detail.context.applicationConfidence || ideResult.confidence,
          `Context: ${detail.context.currentApplication}`,
          {
            language: detail.context.detectedProgrammingLanguage,
            framework: detail.context.detectedFramework,
            domain: detail.context.developmentDomain,
            active_file: detail.context.visibleActiveFile,
            errors: detail.context.detectedErrors,
          }
        );
      }
    },
    onAppSwitch: (newApp) => {
      if (jarvisVoice.isLiveGatewayConnected) {
        jarvisVoice.sendContextUpdate(
          newApp,
          0.85,
          `Switched to ${newApp}`
        );
      }
    },
  });

  const handleStartCapture = async (preferredSurface: "monitor" | "window") => {
    const activeStream = await startCapture(preferredSurface);
    if (activeStream) {
      if (cloudConsent === "granted") {
        await jarvisVoice.startVoiceSession();
      } else if (cloudConsent === "unprompted") {
        setIsInitialConsentModalOpen(true);
      }
      // If cloudConsent is "denied", preserve screen-only mode (do not start voice)
    }
  };

  const handleAllowVoiceAndCloud = async () => {
    grantConsent();
    setIsInitialConsentModalOpen(false);
    await jarvisVoice.startVoiceSession();
  };

  const handleScreenOnlyMode = () => {
    denyConsent();
    setIsInitialConsentModalOpen(false);
  };

  const handleCancelInitialConsent = () => {
    setIsInitialConsentModalOpen(false);
    stopCapture();
  };

  const handleTeach = async (prompt?: string) => {
    if (cloudConsent === "unprompted") {
      setIsConsentModalOpen(true);
      return;
    }
    triggerImmediateInquiry(prompt);
    const res = await triggerVisionAction("teach", prompt);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("codexa-screen-mentor-teach", {
          detail: {
            ideName: ideResult.ideName,
            confidence: ideResult.confidence,
            evidence: ideResult.evidence,
            guidance: res?.pedagogicalGuidance,
            codeSuggestion: res?.codeSuggestion,
            visionData: res,
            stepProgression: res?.stepProgression,
            visualHighlights: res?.visualHighlights,
          },
        })
      );
    }
  };

  const handleAutoCode = async (prompt?: string) => {
    if (cloudConsent === "unprompted") {
      setIsConsentModalOpen(true);
      return;
    }
    triggerImmediateInquiry(prompt);
    const res = await triggerVisionAction("autocode", prompt);
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("codexa-screen-mentor-autocode", {
          detail: {
            ideName: ideResult.ideName,
            confidence: ideResult.confidence,
            codeSuggestion: res?.codeSuggestion,
            visionData: res,
          },
        })
      );
    }
  };

  // Attach active MediaStream to the preview video element
  useEffect(() => {
    if (videoRef.current) {
      if (stream) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch((err) => {
          console.warn("[ScreenMentor] Autoplay preview interrupted:", err);
        });
      } else {
        videoRef.current.srcObject = null;
      }
    }
  }, [stream]);

  // Check server-side authorization when opened
  useEffect(() => {
    if (!open) return;

    let isMounted = true;
    async function checkAuthorization() {
      try {
        setGateStatus((prev) => ({ ...prev, loading: true }));
        const res = await fetch("/api/mentor/screen-mentor/status");
        if (!res.ok) {
          throw new Error(`Status check failed: HTTP ${res.status}`);
        }
        const data = await res.json();
        if (isMounted) {
          setGateStatus({
            loading: false,
            allowed: data.allowed ?? true,
            reason: data.reason || (data.allowed ? null : "UNAUTHENTICATED"),
            message: data.message,
            userRole: data.userRole,
            userName: data.userName || data.user?.name || null,
            phase: data.phase || "2.4",
          });
        }
      } catch (err) {
        console.warn("[ScreenMentor] Authorization check failed:", err);
        if (isMounted) {
          // Fail closed on status authorization check failure
          setGateStatus({
            loading: false,
            allowed: false,
            reason: "UNAUTHENTICATED",
            message: "Unable to verify Screen Mentor authorization. Please sign in and retry.",
            phase: "2.4",
          });
        }
      }
    }

    checkAuthorization();
    return () => {
      isMounted = false;
    };
  }, [open]);

  // Handle closing modal
  const handleClose = () => {
    if (pipWindow) {
      closePiPWindow();
    }
    if (isSharing) {
      jarvisVoice.stopVoiceSession();
      stopCapture();
    }
    setViewMode("studio");
    onClose();
  };

  // Keyboard escape listener to close
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSharing, pipWindow]);

  if (!open) return null;

  // Render floating mini assistant if in mini mode
  if (viewMode === "mini") {
    return (
      <>
        <FloatingMiniMentor
          stream={stream}
          isSharing={isSharing}
          isPaused={isPaused}
          ideResult={ideResult}
          pipWindow={pipWindow}
          jarvisVoice={jarvisVoice}
          onTogglePause={togglePause}
          onStopSharing={() => {
            jarvisVoice.stopVoiceSession();
            stopCapture();
            if (pipWindow) closePiPWindow();
            setViewMode("studio");
          }}
          onExpandStudio={() => {
            if (pipWindow) closePiPWindow();
            setViewMode("studio");
          }}
          onClose={handleClose}
          onTeachAction={(q) => handleTeach(q)}
          onAutoCodeAction={(q) => handleAutoCode(q)}
          onTogglePiP={handleTogglePiP}
          isPiPSupported={isPiPSupported}
          isAnalyzingVision={isAnalyzingVision}
          cloudConsent={cloudConsent}
          onToggleCloudConsent={() => {
            if (cloudConsent === "granted") {
              revokeConsent();
              jarvisVoice.stopVoiceSession();
            } else {
              setIsInitialConsentModalOpen(true);
            }
          }}
          activeFile={visionObservation?.activeFile}
          detectedErrorsCount={visionObservation?.detectedErrors?.length || 0}
          redactedSecretsCount={visionObservation?.redactedSecrets?.length || 0}
          cloudResult={cloudResult}
          onCheckNextStep={checkNextStep}
          studentName={gateStatus.userName}
          sessionContext={sessionContext}
          observationState={observationState}
          onImmediateInquiry={triggerImmediateInquiry}
        />
        <InitialVoiceConsentModal
          open={isInitialConsentModalOpen}
          studentName={gateStatus.userName}
          onAllow={handleAllowVoiceAndCloud}
          onScreenOnly={handleScreenOnlyMode}
          onCancel={handleCancelInitialConsent}
        />
        <CloudConsentModal
          open={isConsentModalOpen}
          intent={pendingIntent}
          onAllow={() => {
            grantConsent();
            if (pendingIntent) triggerVisionAction(pendingIntent, pendingPrompt);
          }}
          onLocalOnly={() => {
            denyConsent();
            if (pendingIntent) triggerVisionAction(pendingIntent, pendingPrompt);
          }}
          onCancel={() => setIsConsentModalOpen(false)}
        />
      </>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Codexa AI Screen Mentor Studio"
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        className={`flex flex-col rounded-2xl shadow-2xl border transition-all duration-200 overflow-hidden ${
          isMaximized
            ? "w-full h-full max-w-none rounded-none"
            : "w-full max-w-4xl max-h-[92vh] h-[720px]"
        } ${
          darkMode
            ? "bg-[#0E1017] border-white/10 text-white"
            : "bg-white border-slate-200 text-slate-900"
        }`}
      >
        {/* ========================================================= */}
        {/* TOP HEADER BAR */}
        {/* ========================================================= */}
        <div
          className={`flex items-center justify-between px-4 sm:px-6 py-3 border-b shrink-0 ${
            darkMode
              ? "bg-[#141722] border-white/10"
              : "bg-slate-50 border-slate-200"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-orange-500 to-red-500 text-white shadow-md shadow-orange-500/20">
              <MonitorSmartphone size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold tracking-tight">
                  Codexa AI — Screen Mentor
                </h2>
                <span className="px-2 py-0.5 text-[10px] font-black uppercase tracking-wider rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">
                  Phase 2.4 — JARVIS Voice
                </span>
              </div>
              <p
                className={`text-[11px] ${
                  darkMode ? "text-slate-400" : "text-slate-500"
                }`}
              >
                Intelligent local IDE recognition and JARVIS multilingual voice integration (EN, TE, HI)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {isSharing && (
              <button
                type="button"
                onClick={isPiPSupported ? handleTogglePiP : () => setViewMode("mini")}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-orange-500/30 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 text-xs font-semibold transition cursor-pointer"
                title={
                  isPiPSupported
                    ? "Float assistant window over desktop applications (Picture-in-Picture)"
                    : "Switch to floating mini assistant widget"
                }
              >
                <ExternalLink size={13} />
                <span className="hidden sm:inline">
                  {isPiPSupported ? "Float over Desktop" : "Mini Assistant"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsMaximized((prev) => !prev)}
              aria-label={isMaximized ? "Restore size" : "Maximize window"}
              className={`p-1.5 rounded-lg border transition ${
                darkMode
                  ? "border-white/10 text-slate-300 hover:bg-white/5"
                  : "border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {isMaximized ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Close Screen Mentor"
              className={`p-1.5 rounded-lg border transition ${
                darkMode
                  ? "border-white/10 text-slate-300 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30"
                  : "border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200"
              }`}
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* MAIN BODY AREA */}
        {/* ========================================================= */}
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* ACCESS GATE: If unauthenticated or unauthorized tester */}
          {!gateStatus.loading && !gateStatus.allowed && (
            <div
              className={`p-6 rounded-2xl border text-center flex flex-col items-center justify-center space-y-3.5 ${
                gateStatus.reason === "UNAUTHENTICATED"
                  ? darkMode
                    ? "bg-blue-950/20 border-blue-500/30 text-blue-200"
                    : "bg-blue-50 border-blue-200 text-blue-900"
                  : darkMode
                  ? "bg-amber-950/20 border-amber-500/30 text-amber-200"
                  : "bg-amber-50 border-amber-200 text-amber-900"
              }`}
            >
              <div
                className={`p-3 rounded-full ${
                  gateStatus.reason === "UNAUTHENTICATED"
                    ? "bg-blue-500/10 text-blue-400"
                    : "bg-amber-500/10 text-amber-400"
                }`}
              >
                <Lock size={28} />
              </div>
              <h3 className="text-base font-bold">
                {gateStatus.reason === "UNAUTHENTICATED"
                  ? "Authentication Required"
                  : "Authorized Testers Only"}
              </h3>
              <p className="text-xs max-w-md">
                {gateStatus.message ||
                  (gateStatus.reason === "UNAUTHENTICATED"
                    ? "You must be signed in to access Codexa Screen Mentor. Please sign in with your registered student account to continue."
                    : "Screen Mentor is currently undergoing private testing (Phase 2.4). Access is restricted to authorized testers.")}
              </p>
              {gateStatus.reason === "UNAUTHENTICATED" ? (
                <a
                  href="/auth"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white text-xs font-bold shadow-lg shadow-orange-500/20 transition cursor-pointer"
                >
                  <UserCheck size={15} />
                  <span>Sign In to Continue</span>
                </a>
              ) : (
                <p className="text-[11px] text-amber-400/80 font-mono">
                  {gateStatus.userRole ? `Your role: ${gateStatus.userRole}` : "Session: Not Authenticated"} | Phase: {gateStatus.phase}
                </p>
              )}
            </div>
          )}

          {/* ERROR ALERT BANNER */}
          {error && (
            <div
              className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 ${
                darkMode
                  ? "bg-red-950/30 border-red-500/30 text-red-200"
                  : "bg-red-50 border-red-200 text-red-900"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle size={18} className="text-red-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold">{error.message}</h4>
                  {error.details && (
                    <p className="text-[11px] opacity-80 mt-0.5">{error.details}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={clearError}
                className="text-xs font-semibold underline shrink-0 hover:opacity-80"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* ACTIVE SHARING: LIVE PREVIEW VIEW */}
          {isSharing ? (
            <div className="flex-1 flex flex-col min-h-[300px] space-y-3">
              {/* Telemetry Bar */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-mono ${
                  darkMode
                    ? "bg-[#141722] border-white/10"
                    : "bg-slate-100 border-slate-200"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full ${
                      isPaused
                        ? "bg-amber-400"
                        : "bg-emerald-400 animate-pulse"
                    }`}
                  />
                  <span className="font-bold">
                    {isPaused ? "CAPTURE PAUSED" : "LIVE CAPTURE ACTIVE"}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full uppercase ${
                      darkMode ? "bg-white/5 text-slate-300" : "bg-white text-slate-700"
                    }`}
                  >
                    Target: {metadata?.displaySurface || "Window"}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  {metadata?.width && metadata?.height && (
                    <span>
                      {metadata.width} × {metadata.height}
                    </span>
                  )}
                  {metadata?.frameRate && (
                    <span>~{Math.round(metadata.frameRate)} FPS</span>
                  )}
                  <span className="text-emerald-400 font-semibold flex items-center gap-1">
                    <ShieldCheck size={13} /> Local In-Memory Only
                  </span>
                </div>
              </div>

              {/* IDE RECOGNITION STATUS PANEL (Phase 2.2) */}
              <div
                className={`p-2.5 sm:p-3 rounded-xl border flex flex-col gap-2 transition-all ${
                  ideResult.ideName === "Antigravity"
                    ? darkMode
                      ? "bg-orange-950/20 border-orange-500/30 text-orange-200"
                      : "bg-orange-50 border-orange-200 text-orange-900"
                    : ideResult.ideName === "Android Studio"
                    ? darkMode
                      ? "bg-emerald-950/20 border-emerald-500/30 text-emerald-200"
                      : "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : ideResult.ideName === "Microsoft Visual Studio"
                    ? darkMode
                      ? "bg-purple-950/20 border-purple-500/30 text-purple-200"
                      : "bg-purple-50 border-purple-200 text-purple-900"
                    : ideResult.ideName === "Visual Studio Code"
                    ? darkMode
                      ? "bg-blue-950/20 border-blue-500/30 text-blue-200"
                      : "bg-blue-50 border-blue-200 text-blue-900"
                    : darkMode
                    ? "bg-slate-900/60 border-white/10 text-slate-300"
                    : "bg-slate-100 border-slate-200 text-slate-700"
                }`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-black/20 dark:bg-white/10 shrink-0">
                      {ideResult.ideName === "Antigravity" ? (
                        <Code2 size={16} className="text-orange-400" />
                      ) : ideResult.ideName === "Android Studio" ? (
                        <Code2 size={16} className="text-emerald-400" />
                      ) : ideResult.ideName === "Microsoft Visual Studio" ? (
                        <Code2 size={16} className="text-purple-400" />
                      ) : ideResult.ideName === "Visual Studio Code" ? (
                        <Code2 size={16} className="text-blue-400" />
                      ) : (
                        <Monitor size={16} className="text-slate-400" />
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold tracking-tight">
                          {sessionContext.currentApplication && sessionContext.currentApplication !== "Unknown IDE"
                            ? sessionContext.currentApplication
                            : ideResult.ideName === "Unknown IDE"
                            ? "Observing Desktop"
                            : ideResult.ideName}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-black/20 dark:bg-white/10">
                          {sessionContext.currentApplication && sessionContext.currentApplication !== "Unknown IDE"
                            ? `Confidence: ${Math.round(sessionContext.applicationConfidence * 100)}%`
                            : ideResult.ideName === "Unknown IDE"
                            ? "Searching for Workspace..."
                            : `Confidence: ${Math.round(ideResult.confidence * 100)}%`}
                        </span>
                        {sessionContext.detectedFramework && sessionContext.detectedFramework !== "None" && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-orange-500/20 text-orange-400 border border-orange-500/30">
                            {sessionContext.detectedFramework}
                          </span>
                        )}
                        {sessionContext.detectedProgrammingLanguage && sessionContext.detectedProgrammingLanguage !== "Unknown" && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-blue-500/20 text-blue-400 border border-blue-500/30">
                            {sessionContext.detectedProgrammingLanguage}
                          </span>
                        )}
                        {sessionContext.developmentDomain && sessionContext.developmentDomain !== "General Development" && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            {sessionContext.developmentDomain}
                          </span>
                        )}
                        {isAnalyzingIDE && (
                          <span className="text-[10px] text-orange-400 animate-pulse flex items-center gap-1 font-sans">
                            <RefreshCw size={10} className="animate-spin" /> Scanning...
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] opacity-80 mt-0.5">
                        {sessionContext.currentApplication && sessionContext.currentApplication !== "Unknown IDE"
                          ? `Identified as ${sessionContext.currentApplication} with continuous session awareness.`
                          : ideResult.ideName === "Unknown IDE"
                          ? "Focus your IDE, terminal, notebook, or game engine window."
                          : "Recognized via visual interface characteristics & layout patterns."}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {ideResult.evidence.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowEvidence((prev) => !prev)}
                        className="text-[11px] underline font-semibold hover:opacity-80 cursor-pointer touch-manipulation"
                      >
                        {showEvidence
                          ? "Hide Clues"
                          : `View Evidence (${ideResult.evidence.length})`}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={triggerManualScan}
                      disabled={isAnalyzingIDE || isPaused}
                      className="p-1.5 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/5 transition text-xs flex items-center gap-1 cursor-pointer touch-manipulation disabled:opacity-50"
                      title="Re-scan IDE window"
                    >
                      <RefreshCw size={12} className={isAnalyzingIDE ? "animate-spin" : ""} />
                      <span className="text-[10px] hidden sm:inline">Re-scan</span>
                    </button>
                  </div>
                </div>

                {/* Collapsible Evidence List */}
                {showEvidence && ideResult.evidence.length > 0 && (
                  <div className="mt-1 pt-2 border-t border-black/10 dark:border-white/10 text-[11px] space-y-1">
                    <span className="font-semibold block text-[10px] uppercase tracking-wider opacity-70">
                      Supporting Evidence Detected:
                    </span>
                    <ul className="list-disc pl-4 space-y-0.5 opacity-90 font-mono text-[10px]">
                      {ideResult.evidence.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Video Element */}
              <div
                className={`relative flex-1 rounded-xl overflow-hidden border flex items-center justify-center ${
                  darkMode
                    ? "bg-black border-white/10"
                    : "bg-slate-900 border-slate-300"
                }`}
              >
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-contain ${
                    isPaused ? "opacity-40 filter grayscale" : "opacity-100"
                  }`}
                />

                {/* Visual Highlights Overlay (Pins, boxes, labels) */}
                <VisualHighlightOverlay
                  highlights={cloudResult?.visualHighlights}
                  activeStep={cloudResult?.stepProgression?.currentStep}
                  isMiniPreview={false}
                />

                {isPaused && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-xs text-white space-y-2">
                    <Pause size={36} className="text-amber-400" />
                    <p className="text-sm font-bold">Stream Paused</p>
                    <p className="text-xs text-slate-300">
                      No frames are being rendered. Click &ldquo;Resume&rdquo; below to continue.
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* PRE-SHARING: SETUP & IDE SELECTION VIEW */
            <div className="flex-1 flex flex-col items-center justify-center text-center p-4 sm:p-8 space-y-6">
              <div className="max-w-xl space-y-2">
                <div className="inline-flex p-3 rounded-2xl bg-gradient-to-tr from-orange-500/20 to-red-500/20 text-orange-400 border border-orange-500/30">
                  <Laptop size={32} />
                </div>
                <h3 className="text-lg sm:text-xl font-bold">
                  Observe Your External IDE
                </h3>
                <p
                  className={`text-xs sm:text-sm ${
                    darkMode ? "text-slate-400" : "text-slate-600"
                  }`}
                >
                  Codexa AI Screen Mentor can watch your IDE window, detect build errors, syntax issues, and coach you step-by-step.
                </p>
              </div>

              {/* Supported IDEs */}
              <div className="w-full max-w-xl grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div
                  className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition ${
                    darkMode
                      ? "bg-[#141722] border-white/10"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                    <Code2 size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold">Android Studio</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Gradle, Logcat & Layouts
                    </p>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition ${
                    darkMode
                      ? "bg-[#141722] border-white/10"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 shrink-0">
                    <Code2 size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold">Visual Studio</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      C#, C++, MSBuild Errors
                    </p>
                  </div>
                </div>

                <div
                  className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition ${
                    darkMode
                      ? "bg-[#141722] border-white/10"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
                    <Code2 size={16} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold">VS Code</h4>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Python, Web & Terminals
                    </p>
                  </div>
                </div>
              </div>

              {/* Sharing Modes Guidance */}
              <div
                className={`w-full max-w-xl p-3.5 rounded-xl border text-left flex items-start gap-3 text-xs ${
                  darkMode
                    ? "bg-blue-950/20 border-blue-500/20 text-blue-200"
                    : "bg-blue-50 border-blue-200 text-blue-900"
                }`}
              >
                <Info size={18} className="text-blue-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold">Entire Desktop vs Window Sharing:</span>
                  <p className="opacity-90 text-[11px]">
                    <strong>Entire Desktop (Recommended):</strong> Allows Codexa to see your IDE, running Android emulators, and external terminals simultaneously while you use the floating assistant.
                  </p>
                  <p className="opacity-80 text-[10px]">
                    <strong>Application Window:</strong> Focuses observation on one specific IDE window (Android Studio, VS Code, or Visual Studio).
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* VISIBLE PRIVACY NOTICE */}
          <div
            className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs shrink-0 ${
              darkMode
                ? "bg-emerald-950/20 border-emerald-500/20 text-emerald-200"
                : "bg-emerald-50 border-emerald-200 text-emerald-900"
            }`}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-emerald-400 shrink-0" />
              <span className="text-[11px]">
                <strong>Privacy Guaranteed:</strong> Screen capture and sensitive data redaction run 100% locally in your
                browser memory. Cloud AI analysis is opt-in with automatic local credential masking.
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                if (cloudConsent === "granted") {
                  revokeConsent();
                  jarvisVoice.stopVoiceSession();
                } else {
                  setIsInitialConsentModalOpen(true);
                }
              }}
              className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold border transition cursor-pointer shrink-0 ${
                cloudConsent === "granted"
                  ? "bg-blue-500/20 text-blue-300 border-blue-500/40 hover:bg-blue-500/30"
                  : "bg-black/10 dark:bg-white/10 text-slate-400 border-black/10 dark:border-white/10 hover:opacity-80"
              }`}
              title={cloudConsent === "granted" ? "Cloud AI active (Click to revoke)" : "Local analysis only (Click to enable Cloud AI)"}
            >
              Cloud AI: {cloudConsent === "granted" ? "ACTIVE" : "LOCAL ONLY"}
            </button>
          </div>
        </div>

        {/* ========================================================= */}
        {/* BOTTOM ACTION TOOLBAR */}
        {/* ========================================================= */}
        <div
          className={`flex items-center justify-between px-4 sm:px-6 py-3 border-t shrink-0 ${
            darkMode
              ? "bg-[#141722] border-white/10"
              : "bg-slate-50 border-slate-200"
          }`}
        >
          <div className="text-xs text-slate-400">
            {isSharing ? (
              <span className="flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-400" />
                Capture active (Esc to minimize)
              </span>
            ) : (
              <span>Requires browser display capture permission</span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {isSharing ? (
              <>
                {/* TEACH ACTION */}
                <button
                  type="button"
                  onClick={() => handleTeach()}
                  disabled={isPaused}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 active:scale-95 text-white shadow-md shadow-orange-500/20 transition cursor-pointer touch-manipulation disabled:opacity-50"
                  title="Ask Codexa to observe your screen and teach you step-by-step"
                >
                  <GraduationCap size={15} />
                  <span>TEACH</span>
                </button>

                {/* AUTO CODE ACTION */}
                <button
                  type="button"
                  onClick={() => handleAutoCode()}
                  disabled={isPaused}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 text-white shadow-md shadow-blue-500/20 transition cursor-pointer touch-manipulation disabled:opacity-50"
                  title="Generate code for your visible IDE context"
                >
                  <Wand2 size={15} />
                  <span>AUTO CODE</span>
                </button>

                <button
                  type="button"
                  onClick={togglePause}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer touch-manipulation ${
                    isPaused
                      ? "bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20"
                      : darkMode
                      ? "bg-white/10 hover:bg-white/15 text-slate-200"
                      : "bg-slate-200 hover:bg-slate-300 text-slate-800"
                  }`}
                >
                  {isPaused ? <Play size={14} /> : <Pause size={14} />}
                  <span>{isPaused ? "Resume Capture" : "Pause"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => startCapture("monitor")}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer touch-manipulation ${
                    darkMode
                      ? "bg-white/10 hover:bg-white/15 text-slate-300"
                      : "bg-slate-200 hover:bg-slate-300 text-slate-700"
                  }`}
                  title="Select a different screen or application window"
                >
                  <RefreshCw size={13} />
                  <span className="hidden sm:inline">Change Source</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    jarvisVoice.stopVoiceSession();
                    stopCapture();
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white shadow-md shadow-red-500/20 transition cursor-pointer touch-manipulation"
                >
                  <Square size={14} />
                  <span>Stop Sharing</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleClose}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer touch-manipulation ${
                    darkMode
                      ? "hover:bg-white/5 text-slate-400 hover:text-white"
                      : "hover:bg-slate-100 text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Cancel
                </button>

                {/* When unauthenticated, provide direct Sign In CTA */}
                {!gateStatus.loading && !gateStatus.allowed && gateStatus.reason === "UNAUTHENTICATED" ? (
                  <a
                    href="/auth"
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white shadow-lg shadow-orange-500/25 transition cursor-pointer"
                  >
                    <UserCheck size={16} />
                    <span>Sign In to Access Screen Mentor</span>
                  </a>
                ) : (
                  <>
                    {/* Option 1: Share Application Window */}
                    <button
                      type="button"
                      onClick={() => handleStartCapture("window")}
                      disabled={status === "requesting" || !isSupported || (!gateStatus.loading && !gateStatus.allowed)}
                      className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer touch-manipulation disabled:opacity-40 disabled:cursor-not-allowed ${
                        darkMode
                          ? "border-white/10 hover:bg-white/5 text-slate-300"
                          : "border-slate-300 hover:bg-slate-100 text-slate-700"
                      }`}
                      title="Share one specific application window"
                    >
                      <Layout size={15} />
                      <span>Share Window</span>
                    </button>

                    {/* Option 2: Share Entire Desktop (Recommended) */}
                    <button
                      type="button"
                      onClick={() => handleStartCapture("monitor")}
                      disabled={status === "requesting" || !isSupported || (!gateStatus.loading && !gateStatus.allowed)}
                      className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-400 hover:to-red-400 text-white shadow-lg shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98] transition cursor-pointer touch-manipulation disabled:opacity-40 disabled:cursor-not-allowed"
                      title="Share your entire screen to observe IDE, emulators, and terminals simultaneously"
                    >
                      <Monitor size={16} />
                      <span>
                        {status === "requesting"
                          ? "Opening Permission Dialog..."
                          : "Share Entire Desktop"}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/20 uppercase font-black tracking-wide hidden xs:inline">
                        Recommended
                      </span>
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Initial Voice & Cloud AI Consent Modal */}
      <InitialVoiceConsentModal
        open={isInitialConsentModalOpen}
        studentName={gateStatus.userName}
        onAllow={handleAllowVoiceAndCloud}
        onScreenOnly={handleScreenOnlyMode}
        onCancel={handleCancelInitialConsent}
      />

      {/* Cloud AI Consent Modal for TEACH / AUTO CODE */}
      <CloudConsentModal
        open={isConsentModalOpen}
        intent={pendingIntent}
        onAllow={() => {
          grantConsent();
          if (pendingIntent) triggerVisionAction(pendingIntent);
        }}
        onLocalOnly={() => {
          denyConsent();
          if (pendingIntent) triggerVisionAction(pendingIntent);
        }}
        onCancel={() => setIsConsentModalOpen(false)}
      />
    </div>
  );
}
