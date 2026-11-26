"use client";

import React from "react";
import {
  Monitor,
  Mic,
  Cloud,
  Volume2,
  ShieldCheck,
  X,
  Sparkles,
  ArrowRight,
} from "lucide-react";

export interface InitialVoiceConsentModalProps {
  open: boolean;
  studentName?: string | null;
  onAllow: () => void;
  onScreenOnly: () => void;
  onCancel: () => void;
}

/**
 * InitialVoiceConsentModal
 * Provides one clear initial consent interface before activating genuine JARVIS voice & cloud processing.
 * Satisfies Phase 2.4.2 informed consent requirement:
 * 1. Screen analysis
 * 2. Microphone capture
 * 3. Cloud AI processing
 * 4. Continuous voice conversation during the active session
 */
export function InitialVoiceConsentModal({
  open,
  studentName,
  onAllow,
  onScreenOnly,
  onCancel,
}: InitialVoiceConsentModalProps) {
  if (!open) return null;

  const displayName = studentName && studentName.toLowerCase() !== "student" ? studentName : "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="initial-consent-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="flex flex-col w-full max-w-lg rounded-2xl shadow-2xl border border-white/10 bg-[#0E1017] text-white overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#141722]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-orange-500 to-indigo-600 text-white shadow-md shadow-orange-500/20">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 id="initial-consent-title" className="text-sm sm:text-base font-bold">
                Codexa Screen Mentor & Voice AI Consent
              </h2>
              <p className="text-[11px] text-slate-400">
                {displayName ? `Welcome, ${displayName}. ` : ""}
                Select your preferred mentoring mode for this session.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Cancel and close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 text-xs sm:text-sm text-slate-300">
          <p className="leading-relaxed text-slate-200 text-xs">
            To provide continuous AI mentoring, Codexa can observe your coding environment and converse with you in real time. Please review the permissions below:
          </p>

          <div className="grid grid-cols-1 gap-2.5">
            {/* 1. Screen Analysis */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="p-1.5 rounded-lg bg-orange-500/10 text-orange-400 shrink-0 mt-0.5">
                <Monitor size={16} />
              </div>
              <div className="space-y-0.5">
                <strong className="text-white block text-xs">1. Screen Analysis</strong>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Continuously observes your active IDE window, syntax errors, and build output to provide targeted context.
                </p>
              </div>
            </div>

            {/* 2. Microphone Capture */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0 mt-0.5">
                <Mic size={16} />
              </div>
              <div className="space-y-0.5">
                <strong className="text-white block text-xs">2. Microphone Audio Capture</strong>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Captures 16 kHz audio for spoken questions and hands-free dialogue. You can mute or interrupt anytime.
                </p>
              </div>
            </div>

            {/* 3. Cloud AI Processing */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 shrink-0 mt-0.5">
                <Cloud size={16} />
              </div>
              <div className="space-y-0.5">
                <strong className="text-white block text-xs">3. Cloud AI Processing (Gemini Live)</strong>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Processes audio via genuine Gemini Live. Passwords, API keys, and sensitive tokens are masked locally before transmission.
                </p>
              </div>
            </div>

            {/* 4. Continuous Voice Conversation */}
            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/5 border border-white/10">
              <div className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400 shrink-0 mt-0.5">
                <Volume2 size={16} />
              </div>
              <div className="space-y-0.5">
                <strong className="text-white block text-xs">4. Continuous Spoken Dialogue</strong>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Codexa automatically speaks personalized guidance and answers in 24 kHz audio during the active session without repeated clicking.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-950/30 border border-emerald-500/20 text-[11px] text-emerald-300">
            <ShieldCheck size={14} className="shrink-0 text-emerald-400" />
            <span>Opt-in consent. You can withdraw consent or switch to screen-only mode at any time.</span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-2.5 px-5 py-3.5 border-t border-white/10 bg-[#141722] flex-wrap">
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onScreenOnly}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-200 border border-white/10 transition cursor-pointer"
              title="Observe screen locally without microphone or cloud voice processing"
            >
              Screen-Only Mode (No Voice)
            </button>

            <button
              type="button"
              onClick={onAllow}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-orange-500 via-amber-500 to-indigo-600 hover:from-orange-400 hover:to-indigo-500 text-white shadow-md shadow-orange-500/20 transition cursor-pointer"
            >
              <span>Allow Cloud & Start Voice Mentor</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
