"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  MonitorSmartphone,
  Play,
  Pause,
  Square,
  GraduationCap,
  Wand2,
  Maximize2,
  X,
  Code2,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
  Cloud,
  Loader2,
  Mic,
  MicOff,
  Send,
  CheckCircle2,
  Copy,
  Check,
  HelpCircle,
  AlertCircle,
  Sparkles,
  Volume2,
  VolumeX,
  Languages,
  Radio,
  Bell,
  BellOff,
} from "lucide-react";
import { IDERecognitionResult } from "./ide-recognition";
import { CloudConsentStatus, CloudVisionResponseData } from "./vision/types";
import VisualHighlightOverlay from "./vision/VisualHighlightOverlay";
import { useJarvisVoice, VoiceLanguage, UseJarvisVoiceReturn } from "./voice";
import { SessionContextData, ScreenObservationState } from "./context/types";

export interface FloatingMiniMentorProps {
  stream: MediaStream | null;
  isSharing: boolean;
  isPaused: boolean;
  ideResult: IDERecognitionResult;
  pipWindow: Window | null;
  onTogglePause: () => void;
  onStopSharing: () => void;
  onExpandStudio: () => void;
  onClose: () => void;
  onTeachAction: (question?: string) => void;
  onAutoCodeAction: (question?: string) => void;
  onTogglePiP?: () => void;
  isPiPSupported?: boolean;
  isAnalyzingVision?: boolean;
  cloudConsent?: CloudConsentStatus;
  onToggleCloudConsent?: () => void;
  activeFile?: string | null;
  detectedErrorsCount?: number;
  redactedSecretsCount?: number;
  cloudResult?: CloudVisionResponseData | null;
  onCheckNextStep?: () => void;
  studentName?: string | null;
  jarvisVoice?: UseJarvisVoiceReturn;
  sessionContext?: SessionContextData | null;
  observationState?: ScreenObservationState | null;
  onImmediateInquiry?: (question?: string) => Promise<void>;
}

export default function FloatingMiniMentor({
  stream,
  isSharing,
  isPaused,
  ideResult,
  pipWindow,
  onTogglePause,
  onStopSharing,
  onExpandStudio,
  onClose,
  onTeachAction,
  onAutoCodeAction,
  onTogglePiP,
  isPiPSupported = false,
  isAnalyzingVision = false,
  cloudConsent = "unprompted",
  onToggleCloudConsent,
  activeFile = null,
  detectedErrorsCount = 0,
  redactedSecretsCount = 0,
  cloudResult = null,
  onCheckNextStep,
  studentName = null,
  jarvisVoice: jarvisVoiceProp,
  sessionContext = null,
  observationState = null,
  onImmediateInquiry,
}: FloatingMiniMentorProps) {
  const miniVideoRef = useRef<HTMLVideoElement | null>(null);
  const [question, setQuestion] = useState("");
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const lastSpokenGuidanceRef = useRef<string | null>(null);

  // Fallback to local voice engine hook instance only if parent Studio did not pass coordinator instance
  const localVoice = useJarvisVoice({
    isSharing,
    isPaused,
    ideResult,
    studentName,
    autoStart: !jarvisVoiceProp,
    onTeachAction: (q) => handleTeachClick(q),
    onAutoCodeAction: (q) => handleAutoCodeClick(q),
  });

  const activeVoice = jarvisVoiceProp || localVoice;

  const {
    voiceState,
    isMicMuted,
    isSpeakerMuted,
    isLiveGatewayConnected,
    selectedLanguage,
    transcript,
    lastSpokenText,
    errorMessage: voiceError,
    hasGreeted,
    proactiveAnnouncementsEnabled,
    lastAnnouncedApp,
    startVoiceSession,
    stopVoiceSession,
    interrupt,
    toggleMute,
    toggleMicMute,
    toggleSpeakerMute,
    changeLanguage,
    toggleProactiveAnnouncements,
    speakGuidance,
    speakAutoCodeExplanation,
  } = activeVoice;

  // Bind active MediaStream to the mini video preview
  useEffect(() => {
    if (miniVideoRef.current) {
      if (stream) {
        miniVideoRef.current.srcObject = stream;
        miniVideoRef.current.play().catch((err) => {
          console.warn("[FloatingMiniMentor] Preview autoplay notice:", err);
        });
      } else {
        miniVideoRef.current.srcObject = null;
      }
    }
  }, [stream, pipWindow]);

  // Synchronize live speech transcript with the question box
  useEffect(() => {
    if (transcript && transcript !== question) {
      setQuestion(transcript);
    }
  }, [transcript]);

  // Backward-compatible voice aliases (Web Speech API SpeechRecognition / webkitSpeechRecognition via JARVIS adapter)
  const isListening = voiceState === "LISTENING";
  const toggleListening = useCallback(() => {
    if (voiceState === "LISTENING") {
      stopVoiceSession();
    } else {
      startVoiceSession();
    }
  }, [voiceState, stopVoiceSession, startVoiceSession]);

  // Proactively speak TEACH pedagogical guidance or AUTO CODE proposals when cloud analysis completes
  useEffect(() => {
    if (!cloudResult) return;
    if (cloudResult.pedagogicalGuidance?.headline) {
      const guidanceKey = `${cloudResult.pedagogicalGuidance.headline}-${cloudResult.stepProgression?.currentStep}`;
      if (lastSpokenGuidanceRef.current !== guidanceKey) {
        lastSpokenGuidanceRef.current = guidanceKey;
        speakGuidance(
          cloudResult.pedagogicalGuidance.headline,
          cloudResult.pedagogicalGuidance.whyRequired
        );
      }
    } else if (cloudResult.codeSuggestion?.targetFile) {
      const codeKey = `autocode-${cloudResult.codeSuggestion.targetFile}`;
      if (lastSpokenGuidanceRef.current !== codeKey) {
        lastSpokenGuidanceRef.current = codeKey;
        speakAutoCodeExplanation(
          cloudResult.codeSuggestion.targetFile,
          cloudResult.codeSuggestion.explanation
        );
      }
    }
  }, [cloudResult, speakGuidance, speakAutoCodeExplanation]);

  const handleTeachClick = (customQ?: string) => {
    const activeQ = customQ || question;
    setActionNotice("🧑‍🏫 Analyzing screen context for step-by-step guidance...");
    onImmediateInquiry?.(activeQ.trim() || undefined);
    onTeachAction(activeQ.trim() || undefined);
    setTimeout(() => setActionNotice(null), 5000);
  };

  const handleAutoCodeClick = (customQ?: string) => {
    const activeQ = customQ || question;
    setActionNotice("⚡ Synthesizing code proposal. Review before applying.");
    onImmediateInquiry?.(activeQ.trim() || undefined);
    onAutoCodeAction(activeQ.trim() || undefined);
    setTimeout(() => setActionNotice(null), 5000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleTeachClick();
    }
  };

  const handleCopyCode = (snippet: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(snippet);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const isCloudActive = cloudConsent === "granted";
  const stepProgression = cloudResult?.stepProgression;
  const isWrongFile = cloudResult?.isWrongFile || cloudResult?.visibleContext?.isWrongFile;
  const suggestedCorrectFile = cloudResult?.suggestedCorrectFile || cloudResult?.visibleContext?.suggestedCorrectFile;
  const codeSuggestion = cloudResult?.codeSuggestion;

  const activeAppName =
    sessionContext?.currentApplication && sessionContext.currentApplication !== "Unknown IDE"
      ? sessionContext.currentApplication
      : ideResult.ideName && ideResult.ideName !== "Unknown IDE"
      ? ideResult.ideName
      : null;

  const activeConfidence =
    sessionContext?.currentApplication && sessionContext.currentApplication !== "Unknown IDE"
      ? sessionContext.applicationConfidence
      : ideResult.confidence;

  const activeLang =
    sessionContext?.detectedProgrammingLanguage &&
    sessionContext.detectedProgrammingLanguage !== "Unknown"
      ? sessionContext.detectedProgrammingLanguage
      : null;

  const activeFramework =
    sessionContext?.detectedFramework && sessionContext.detectedFramework !== "None"
      ? sessionContext.detectedFramework
      : null;

  const content = (
    <div className="flex flex-col h-full bg-[#0E1017] text-white border border-white/10 rounded-2xl shadow-2xl overflow-hidden font-sans select-none">
      {/* ========================================================= */}
      {/* MINI HEADER */}
      {/* ========================================================= */}
      <div className="flex items-center justify-between px-3 py-2 bg-[#141722] border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-gradient-to-tr from-orange-500 to-red-500 text-white shrink-0">
            <MonitorSmartphone size={14} />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold tracking-tight">Screen Mentor</span>
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  isPaused
                    ? "bg-amber-400"
                    : isAnalyzingVision
                    ? "bg-blue-400 animate-ping"
                    : "bg-emerald-400 animate-pulse"
                }`}
                title={
                  isPaused
                    ? "Capture Paused"
                    : isAnalyzingVision
                    ? "Analyzing Vision"
                    : "Active & Observing"
                }
              />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10px] text-slate-400 block font-mono">
                {isPaused
                  ? "Paused"
                  : isAnalyzingVision
                  ? "Analyzing IDE..."
                  : activeAppName
                  ? `${activeAppName} (${Math.round(activeConfidence * 100)}%)`
                  : "Observing Desktop"}
              </span>
              {activeFramework ? (
                <span className="text-[9px] text-orange-400 font-mono">
                  • {activeFramework} {activeLang ? `(${activeLang})` : ""}
                </span>
              ) : activeLang ? (
                <span className="text-[9px] text-blue-400 font-mono">
                  • {activeLang}
                </span>
              ) : null}
              {activeFile && (
                <span className="text-[9px] text-cyan-400 font-mono truncate max-w-[90px]">
                  • {activeFile}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Cloud AI Toggle Pill */}
          {onToggleCloudConsent && (
            <button
              type="button"
              onClick={onToggleCloudConsent}
              className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold flex items-center gap-1 transition cursor-pointer ${
                isCloudActive
                  ? "bg-blue-500/20 text-blue-300 border border-blue-500/40 hover:bg-blue-500/30"
                  : "bg-white/5 text-slate-400 border border-white/10 hover:bg-white/10"
              }`}
              title={
                isCloudActive
                  ? "Cloud AI active (Click to revoke)"
                  : "Local analysis only (Click to enable Cloud AI)"
              }
            >
              <Cloud size={10} />
              <span>{isCloudActive ? "AI:ON" : "AI:OFF"}</span>
            </button>
          )}

          {isPiPSupported && onTogglePiP && !pipWindow && (
            <button
              type="button"
              onClick={onTogglePiP}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
              title="Pop out to Picture-in-Picture window (floats over other apps)"
            >
              <ExternalLink size={13} />
            </button>
          )}

          <button
            type="button"
            onClick={onExpandStudio}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Expand to Full Screen Mentor Studio"
          >
            <Maximize2 size={13} />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-red-400 hover:bg-white/10 transition cursor-pointer"
            title="Close Assistant"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* JARVIS MULTILINGUAL VOICE STATUS & CONTROL BAR (Phase 2.4) */}
      {/* ========================================================= */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#0A0C12] border-b border-white/10 text-xs shrink-0 select-none">
        {/* Voice State Badge */}
        <div className="flex items-center gap-1.5">
          {voiceState === "OFFLINE" ? (
            <button
              type="button"
              onClick={startVoiceSession}
              className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 hover:bg-orange-500/20 text-slate-400 hover:text-orange-400 border border-white/10 text-[10px] font-mono font-semibold transition cursor-pointer"
              title="Activate JARVIS multilingual voice engine"
            >
              <Mic size={11} className="text-orange-400" />
              <span>Enable Voice</span>
            </button>
          ) : voiceState === "REQUESTING_PERMISSIONS" ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/40 text-[10px] font-mono text-amber-200">
              <Loader2 size={11} className="text-amber-400 animate-spin" />
              <span>Requesting Mic...</span>
            </div>
          ) : voiceState === "CONNECTING" ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-950/60 border border-blue-500/40 text-[10px] font-mono text-blue-200">
              <Loader2 size={11} className="text-blue-400 animate-spin" />
              <span>Connecting to JARVIS...</span>
            </div>
          ) : voiceState === "CONNECTED" ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-[10px] font-mono text-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>JARVIS Live Connected</span>
            </div>
          ) : voiceState === "SPEAKING" ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-purple-950/60 border border-purple-500/40 text-[10px] font-mono text-purple-200">
              <Radio size={11} className="text-purple-400 animate-pulse" />
              <span>Speaking</span>
              <button
                type="button"
                onClick={interrupt}
                className="ml-1 px-1.5 py-0.2 rounded bg-purple-500/30 hover:bg-purple-500 text-white text-[9px] font-bold cursor-pointer transition"
                title="Interrupt speech output"
              >
                Interrupt
              </button>
            </div>
          ) : voiceState === "THINKING" ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-950/60 border border-blue-500/40 text-[10px] font-mono text-blue-200">
              <Loader2 size={11} className="text-blue-400 animate-spin" />
              <span>Thinking...</span>
            </div>
          ) : voiceState === "LISTENING" ? (
            <div
              className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-500/40 text-[10px] font-mono text-emerald-200"
              title="Genuine JARVIS Live Engine listening via 16 kHz Int16 PCM"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              <span>Listening...</span>
            </div>
          ) : voiceState === "INTERRUPTED" ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/40 text-[10px] font-mono text-amber-200">
              <AlertCircle size={11} className="text-amber-400" />
              <span>Interrupted</span>
            </div>
          ) : voiceState === "MUTED" ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-950/60 border border-red-500/40 text-[10px] font-mono text-red-200">
              <MicOff size={11} className="text-red-400" />
              <span>Voice Muted</span>
            </div>
          ) : voiceState === "PAUSED" ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/40 text-[10px] font-mono text-amber-200">
              <Pause size={11} className="text-amber-400" />
              <span>Voice Paused</span>
            </div>
          ) : voiceState === "ERROR" ? (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-950/60 border border-red-500/40 text-[10px] font-mono text-red-200">
              <AlertCircle size={11} className="text-red-400" />
              <span title={voiceError || "Voice error"}>Voice Error</span>
              <button
                type="button"
                onClick={startVoiceSession}
                className="ml-1 text-[9px] underline font-bold hover:text-white cursor-pointer"
                title="Retry connecting to JARVIS voice gateway"
              >
                Retry
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-mono text-slate-400">
              <span>{voiceState}</span>
            </div>
          )}
        </div>

        {/* Voice Controls: Language Selector, Proactive Toggle, Mute Button */}
        <div className="flex items-center gap-1.5">
          {/* Multilingual Selector (English, Telugu, Hindi) */}
          <div className="flex items-center rounded-md bg-black/60 border border-white/10 p-0.5 text-[9px] font-mono font-bold">
            {(["en", "te", "hi"] as VoiceLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => changeLanguage(lang)}
                className={`px-1.5 py-0.5 rounded transition uppercase cursor-pointer ${
                  selectedLanguage === lang
                    ? "bg-orange-500 text-white shadow-xs"
                    : "text-slate-400 hover:text-white"
                }`}
                title={`JARVIS language: ${
                  lang === "en" ? "English" : lang === "te" ? "Telugu (తెలుగు)" : "Hindi (हिन्दी)"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          {/* Proactive IDE Announcement Toggle */}
          <button
            type="button"
            onClick={toggleProactiveAnnouncements}
            className={`p-1 rounded text-xs transition cursor-pointer ${
              proactiveAnnouncementsEnabled
                ? "text-orange-400 hover:bg-orange-500/10"
                : "text-slate-500 hover:bg-white/5"
            }`}
            title={
              proactiveAnnouncementsEnabled
                ? "Contextual IDE announcements enabled (Click to disable)"
                : "Contextual IDE announcements disabled (Click to enable)"
            }
          >
            {proactiveAnnouncementsEnabled ? <Bell size={12} /> : <BellOff size={12} />}
          </button>

          {/* Speaker Output Mute Toggle */}
          <button
            type="button"
            onClick={toggleSpeakerMute}
            className={`p-1 rounded text-xs transition cursor-pointer ${
              isSpeakerMuted
                ? "bg-red-500/20 text-red-400 border border-red-500/30"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            }`}
            title={isSpeakerMuted ? "Unmute JARVIS Speaker" : "Mute JARVIS Speaker"}
          >
            {isSpeakerMuted ? <VolumeX size={12} /> : <Volume2 size={12} />}
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* MINI VIDEO PREVIEW & VISUAL HIGHLIGHTS OVERLAY */}
      {/* ========================================================= */}
      <div className="relative aspect-video w-full bg-black shrink-0 overflow-hidden border-b border-white/10 flex items-center justify-center">
        <video
          ref={miniVideoRef}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-contain ${
            isPaused ? "opacity-30 filter grayscale" : "opacity-100"
          }`}
        />

        {/* Visual Highlights Overlay (Pins, boxes, labels) */}
        <VisualHighlightOverlay
          highlights={cloudResult?.visualHighlights}
          activeStep={stepProgression?.currentStep}
          isMiniPreview={true}
        />

        {/* IDE Recognition Badge Overlay */}
        <div className="absolute top-2 left-2 z-20 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-[10px] font-mono pointer-events-none max-w-[70%]">
          {activeAppName === "Android Studio" ? (
            <Code2 size={11} className="text-emerald-400 shrink-0" />
          ) : activeAppName === "Microsoft Visual Studio" ? (
            <Code2 size={11} className="text-purple-400 shrink-0" />
          ) : activeAppName === "Visual Studio Code" ? (
            <Code2 size={11} className="text-blue-400 shrink-0" />
          ) : activeAppName ? (
            <Code2 size={11} className="text-orange-400 shrink-0" />
          ) : (
            <AlertTriangle size={11} className="text-amber-400 shrink-0" />
          )}
          <span className="font-bold truncate">{activeAppName || ideResult.ideName}</span>
          <span className="opacity-70 shrink-0">({Math.round((activeConfidence || ideResult.confidence) * 100)}%)</span>
        </div>

        {/* Diagnostics & Redaction Status Badge */}
        <div className="absolute top-2 right-2 z-20 flex items-center gap-1 pointer-events-none">
          {detectedErrorsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-red-950/80 border border-red-500/40 text-[9px] font-bold text-red-300">
              {detectedErrorsCount} {detectedErrorsCount === 1 ? "Error" : "Errors"}
            </span>
          )}
          {redactedSecretsCount > 0 && (
            <span
              className="px-1.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-500/40 text-[9px] font-mono text-emerald-300 flex items-center gap-0.5"
              title={`${redactedSecretsCount} sensitive credentials automatically masked`}
            >
              <ShieldCheck size={9} />
              {redactedSecretsCount}
            </span>
          )}
        </div>

        {/* Stream Paused Overlay */}
        {isPaused && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/60 backdrop-blur-xs text-white">
            <Pause size={20} className="text-amber-400" />
            <span className="text-[11px] font-bold mt-1">Capture Paused</span>
          </div>
        )}

        {/* Vision Analysis Overlay */}
        {isAnalyzingVision && !isPaused && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/50 backdrop-blur-xs text-white">
            <Loader2 size={20} className="text-orange-400 animate-spin" />
            <span className="text-[10px] font-bold mt-1">Analyzing Screen...</span>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* SCROLLABLE INTERACTION BODY: INPUT + ACTIONS + GUIDANCE */}
      {/* ========================================================= */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2 space-y-2 flex flex-col justify-between">
        <div className="space-y-2">
          {/* Voice Error or Action Notice */}
          {voiceError && (
            <div className="p-1.5 rounded-lg bg-red-500/15 border border-red-500/30 text-[10px] text-red-200 flex items-center gap-1.5">
              <AlertCircle size={12} className="shrink-0 text-red-400" />
              <span>{voiceError}</span>
            </div>
          )}

          {/* Active Spoken Speech Live Subtitle */}
          {voiceState === "SPEAKING" && lastSpokenText && (
            <div className="p-1.5 rounded-lg bg-purple-950/40 border border-purple-500/40 text-[10px] text-purple-200 flex items-center justify-between gap-1.5 animate-in fade-in duration-200">
              <div className="flex items-center gap-1.5 overflow-hidden">
                <Radio size={12} className="shrink-0 text-purple-400 animate-pulse" />
                <span className="truncate italic">"{lastSpokenText}"</span>
              </div>
              <button
                type="button"
                onClick={interrupt}
                className="shrink-0 px-1.5 py-0.5 rounded bg-purple-500/30 hover:bg-purple-500 text-white text-[9px] font-bold cursor-pointer transition"
                title="Interrupt spoken response"
              >
                Interrupt
              </button>
            </div>
          )}

          {actionNotice && (
            <div className="p-1.5 rounded-lg bg-orange-500/15 border border-orange-500/30 text-[10px] text-orange-200 animate-in fade-in duration-200">
              {actionNotice}
            </div>
          )}

          {/* ========================================================= */}
          {/* FLOATING ASK CODEXA INPUT AREA */}
          {/* ========================================================= */}
          <div className="rounded-xl bg-[#141722] border border-white/10 p-1.5 focus-within:border-orange-500/50 transition flex flex-col gap-1.5 shadow-inner">
            <div className="relative flex items-start">
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                placeholder="Ask Codexa anything about your screen..."
                className="w-full bg-transparent text-xs text-white placeholder-slate-500 resize-none outline-none pr-6 font-sans leading-relaxed"
                aria-label="Ask Codexa question input"
              />
              {question.length > 0 && (
                <button
                  type="button"
                  onClick={() => setQuestion("")}
                  className="absolute right-0 top-0.5 p-0.5 text-slate-500 hover:text-slate-300 rounded cursor-pointer"
                  title="Clear question"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between pt-1 border-t border-white/5">
              <div className="flex items-center gap-1.5">
                {/* Microphone Input Mute Toggle */}
                <button
                  type="button"
                  onClick={voiceState === "OFFLINE" ? startVoiceSession : toggleMicMute}
                  className={`p-1 rounded-lg text-xs transition cursor-pointer flex items-center gap-1 ${
                    voiceState === "LISTENING"
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 animate-pulse"
                      : voiceState === "SPEAKING"
                      ? "bg-purple-500/20 text-purple-400 border border-purple-500/40"
                      : isMicMuted
                      ? "bg-red-500/20 text-red-400 border border-red-500/40"
                      : "text-slate-400 hover:text-white hover:bg-white/5"
                  }`}
                  title={
                    voiceState === "OFFLINE"
                      ? "Start JARVIS voice interaction"
                      : voiceState === "LISTENING"
                      ? "Listening... click to mute"
                      : isMicMuted
                      ? "Muted. Click to unmute voice"
                      : "Voice active"
                  }
                >
                  {isMicMuted ? (
                    <MicOff size={13} className="text-red-400" />
                  ) : voiceState === "LISTENING" ? (
                    <Mic size={13} className="text-emerald-400" />
                  ) : voiceState === "SPEAKING" ? (
                    <Radio size={13} className="text-purple-400 animate-pulse" />
                  ) : (
                    <Mic size={13} />
                  )}
                  {voiceState === "LISTENING" && (
                    <span className="text-[9px] font-mono font-bold text-emerald-400">
                      Listening...
                    </span>
                  )}
                </button>
                <span className="text-[9px] text-slate-500 hidden sm:inline">
                  Enter to ask • Shift+Enter newline
                </span>
              </div>

              {/* Quick Submit Arrow */}
              {question.trim().length > 0 && (
                <button
                  type="button"
                  onClick={() => handleTeachClick()}
                  disabled={!isSharing || isPaused || isAnalyzingVision}
                  className="p-1 rounded-lg bg-orange-500 text-white hover:bg-orange-400 transition cursor-pointer disabled:opacity-50"
                  title="Ask Codexa (TEACH)"
                >
                  <Send size={11} />
                </button>
              )}
            </div>
          </div>

          {/* ========================================================= */}
          {/* PRIMARY WORKFLOW BUTTONS: TEACH & AUTO CODE */}
          {/* ========================================================= */}
          <div className="grid grid-cols-2 gap-2">
            {/* TEACH BUTTON */}
            <button
              type="button"
              onClick={() => handleTeachClick()}
              disabled={!isSharing || isPaused || isAnalyzingVision}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-orange-500 to-amber-600 hover:from-orange-400 hover:to-amber-500 active:scale-95 text-white shadow-md shadow-orange-500/20 transition cursor-pointer touch-manipulation disabled:opacity-50 disabled:cursor-not-allowed"
              title="Analyze screen and provide step-by-step guidance"
            >
              <GraduationCap size={14} />
              <span>TEACH</span>
            </button>

            {/* AUTO CODE BUTTON */}
            <button
              type="button"
              onClick={() => handleAutoCodeClick()}
              disabled={!isSharing || isPaused || isAnalyzingVision}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl font-bold text-xs bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 active:scale-95 text-white shadow-md shadow-blue-500/20 transition cursor-pointer touch-manipulation disabled:opacity-50 disabled:cursor-not-allowed"
              title="Generate code proposal for your visible IDE context"
            >
              <Wand2 size={14} />
              <span>AUTO CODE</span>
            </button>
          </div>

          {/* ========================================================= */}
          {/* WRONG FILE ALERT */}
          {/* ========================================================= */}
          {isWrongFile && (
            <div className="p-2 rounded-xl bg-amber-950/40 border border-amber-500/40 text-amber-200 text-xs space-y-1 animate-in fade-in duration-200">
              <div className="flex items-center gap-1.5 font-bold text-[11px] text-amber-300">
                <AlertTriangle size={13} className="shrink-0" />
                <span>Wrong File Opened</span>
              </div>
              <p className="text-[10px] leading-relaxed opacity-90">
                You are currently viewing{" "}
                <span className="font-mono text-amber-100">
                  {cloudResult?.visibleContext?.file || "this file"}
                </span>
                . Please navigate to{" "}
                <strong className="text-white">
                  {suggestedCorrectFile || "the required file"}
                </strong>
                .
              </p>
            </div>
          )}

          {/* ========================================================= */}
          {/* TEACH STEP PROGRESSION CARD */}
          {/* ========================================================= */}
          {stepProgression && (
            <div className="p-2.5 rounded-xl bg-[#141722] border border-orange-500/30 space-y-2 text-xs shadow-md animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <span className="px-1.5 py-0.5 rounded-md bg-orange-500/20 text-orange-400 font-mono font-bold text-[10px] border border-orange-500/30">
                  {stepProgression.completed
                    ? "✓ All Steps Complete"
                    : `Step ${stepProgression.currentStep} of ${stepProgression.totalSteps}`}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {Math.round((stepProgression.currentStep / stepProgression.totalSteps) * 100)}%
                </span>
              </div>

              {/* Progress track */}
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-500 to-amber-400 transition-all duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      (stepProgression.currentStep / stepProgression.totalSteps) * 100
                    )}%`,
                  }}
                />
              </div>

              {/* Active Step Headline */}
              <div>
                <h4 className="font-bold text-xs text-white flex items-center gap-1.5">
                  <Sparkles size={12} className="text-orange-400 shrink-0" />
                  <span>
                    {stepProgression.activeStepTitle ||
                      cloudResult?.pedagogicalGuidance?.headline ||
                      "Follow Highlighted Pin"}
                  </span>
                </h4>
              </div>

              {/* Why This Is Required */}
              {stepProgression.whyRequired && (
                <div className="p-1.5 rounded-lg bg-white/5 border border-white/5 text-[10px] text-slate-300 flex items-start gap-1.5">
                  <HelpCircle size={11} className="text-amber-400 shrink-0 mt-0.5" />
                  <span className="leading-snug">
                    <strong>Why this is required:</strong> {stepProgression.whyRequired}
                  </span>
                </div>
              )}

              {/* Step Action or Completion */}
              {stepProgression.completed ? (
                <div className="p-2 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span className="text-[11px] font-semibold">
                    Activity created successfully! Proceed with your implementation.
                  </span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={onCheckNextStep}
                  disabled={isAnalyzingVision}
                  className="w-full py-1.5 px-3 rounded-lg font-bold text-[11px] bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-98 text-white shadow-sm flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  title="Check screen and advance to next step"
                >
                  {isAnalyzingVision ? (
                    <>
                      <Loader2 size={12} className="animate-spin" />
                      <span>Checking Screen...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={13} />
                      <span>I Completed This Step (Check My Screen)</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* AUTO CODE PROPOSAL CARD */}
          {/* ========================================================= */}
          {codeSuggestion && (
            <div className="p-2.5 rounded-xl bg-[#141722] border border-blue-500/30 space-y-2 text-xs shadow-md animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <span className="px-1.5 py-0.5 rounded-md bg-blue-500/20 text-blue-300 font-mono font-bold text-[10px] border border-blue-500/30 flex items-center gap-1">
                  <Code2 size={10} />
                  <span>Proposal: {codeSuggestion.targetFile}</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(codeSuggestion.codeSnippet)}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer flex items-center gap-1 text-[10px]"
                  title="Copy code snippet"
                >
                  {copiedCode ? (
                    <>
                      <Check size={11} className="text-emerald-400" />
                      <span className="text-emerald-400 font-mono">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy size={11} />
                      <span className="font-mono">Copy</span>
                    </>
                  )}
                </button>
              </div>

              {codeSuggestion.explanation && (
                <p className="text-[10px] text-slate-300 leading-snug">
                  {codeSuggestion.explanation}
                </p>
              )}

              {/* Code snippet preview */}
              <pre className="p-2 rounded-lg bg-black/60 border border-white/10 font-mono text-[9px] text-emerald-300 max-h-24 overflow-x-auto overflow-y-auto leading-relaxed select-text">
                <code>{codeSuggestion.codeSnippet}</code>
              </pre>

              <p className="text-[9px] text-slate-500 italic">
                Review in Codexa editor before applying. External IDE files are never modified.
              </p>
            </div>
          )}
        </div>

        {/* ========================================================= */}
        {/* CONTROLS BAR: PAUSE / RESUME & STOP */}
        {/* ========================================================= */}
        <div className="flex items-center justify-between pt-1.5 border-t border-white/10 text-xs shrink-0">
          <button
            type="button"
            onClick={onTogglePause}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
              isPaused
                ? "bg-amber-500 text-white shadow-sm"
                : "bg-white/10 hover:bg-white/15 text-slate-300"
            }`}
          >
            {isPaused ? <Play size={12} /> : <Pause size={12} />}
            <span>{isPaused ? "Resume" : "Pause"}</span>
          </button>

          <button
            type="button"
            onClick={onStopSharing}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-red-600/80 hover:bg-red-600 text-white transition cursor-pointer"
          >
            <Square size={12} />
            <span>Stop</span>
          </button>
        </div>
      </div>
    </div>
  );

  // If Document Picture-in-Picture window is active, portal into it
  if (pipWindow) {
    return createPortal(content, pipWindow.document.body);
  }

  // Otherwise, render as an in-page floating widget pinned to bottom-right
  return (
    <div className="fixed bottom-4 right-4 z-50 w-84 sm:w-96 max-h-[88vh] h-[520px] animate-in slide-in-from-bottom-4 duration-200 flex flex-col">
      {content}
    </div>
  );
}
