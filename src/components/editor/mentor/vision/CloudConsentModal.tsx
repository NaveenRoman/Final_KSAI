"use client";

import React from "react";
import { ShieldCheck, Cloud, Lock, EyeOff, Sparkles, X } from "lucide-react";

export interface CloudConsentModalProps {
  open: boolean;
  intent: "teach" | "autocode" | null;
  onAllow: () => void;
  onLocalOnly: () => void;
  onCancel: () => void;
}

export function CloudConsentModal({
  open,
  intent,
  onAllow,
  onLocalOnly,
  onCancel,
}: CloudConsentModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="flex flex-col w-full max-w-lg rounded-2xl shadow-2xl border border-white/10 bg-[#0E1017] text-white overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#141722]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md">
              <Cloud size={18} />
            </div>
            <div>
              <h2 id="consent-title" className="text-sm sm:text-base font-bold">
                Cloud AI Vision Analysis
              </h2>
              <span className="text-[11px] text-slate-400">
                Action: {intent === "teach" ? "TEACH Guidance" : "AUTO CODE Assistance"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Cancel"
          >
            <X size={16} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 text-xs sm:text-sm text-slate-300">
          <p className="leading-relaxed">
            Codexa Screen Mentor can use Cloud AI reasoning to analyze your visible IDE editor,
            diagnose compiler errors, and provide step-by-step guidance.
          </p>

          <div className="space-y-2.5 p-3.5 rounded-xl bg-white/5 border border-white/10">
            <div className="flex items-start gap-2.5">
              <ShieldCheck size={16} className="text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white block text-xs">Strict Data Minimization</strong>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Only the active editor region and visible error snippets are analyzed. Your personal windows, browser tabs, and desktop background are excluded.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Lock size={16} className="text-blue-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white block text-xs">Automatic Local Secret Redaction</strong>
                <p className="text-[11px] text-slate-400 leading-snug">
                  Detected API keys, passwords, auth tokens, and connection strings are masked locally in your browser before any data is sent.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <EyeOff size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white block text-xs">Instant Permission Revocation</strong>
                <p className="text-[11px] text-slate-400 leading-snug">
                  You can pause or revoke this permission at any moment using the Cloud AI toggle in the assistant toolbar.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-white/10 bg-[#141722]">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onLocalOnly}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/15 text-slate-200 border border-white/10 transition cursor-pointer"
            title="Analyze using only client-side browser heuristics without sending data to Cloud AI"
          >
            Use Local Analysis Only
          </button>

          <button
            type="button"
            onClick={onAllow}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-md shadow-blue-500/20 transition cursor-pointer"
          >
            <Sparkles size={14} />
            <span>Allow Cloud AI Analysis</span>
          </button>
        </div>
      </div>
    </div>
  );
}
