"use client";

import React from "react";
import { Target, Info } from "lucide-react";
import { VisualHighlight } from "./types";

export interface VisualHighlightOverlayProps {
  highlights?: VisualHighlight[];
  activeStep?: number;
  className?: string;
  isMiniPreview?: boolean;
}

export function VisualHighlightOverlay({
  highlights = [],
  activeStep = 1,
  className = "",
  isMiniPreview = false,
}: VisualHighlightOverlayProps) {
  if (!highlights || highlights.length === 0) {
    return null;
  }

  // Filter to active step highlights or all if not step-specific
  const relevantHighlights = highlights.filter(
    (h) => !h.stepNumber || h.stepNumber === activeStep
  );

  const displayHighlights =
    relevantHighlights.length > 0 ? relevantHighlights : highlights;

  return (
    <div
      className={`absolute inset-0 pointer-events-none overflow-hidden z-20 ${className}`}
      aria-label="Visual Highlight Guidance Overlay"
    >
      {displayHighlights.map((hl, idx) => {
        const stepNum = hl.stepNumber ?? idx + 1;
        const coords = hl.normalizedCoords;

        if (coords) {
          const left = Math.max(2, Math.min(95, coords.xPercent));
          const top = Math.max(2, Math.min(95, coords.yPercent));
          const width = Math.max(4, Math.min(60, coords.widthPercent));
          const height = Math.max(3, Math.min(50, coords.heightPercent));

          return (
            <div
              key={hl.id || idx}
              style={{
                left: `${left}%`,
                top: `${top}%`,
                width: `${width}%`,
                height: `${height}%`,
              }}
              className="absolute animate-in fade-in duration-300"
            >
              {/* Pulsing Target Bounding Box */}
              <div className="absolute inset-0 rounded-lg border-2 border-amber-400 bg-amber-400/15 shadow-[0_0_15px_rgba(251,191,36,0.6)] animate-pulse" />

              {/* Numbered Step Pin */}
              <div className="absolute -top-3 -left-3 flex items-center justify-center w-6 h-6 rounded-full bg-gradient-to-tr from-orange-500 to-amber-500 text-white font-black text-[11px] shadow-lg border border-white/60 animate-bounce">
                {stepNum}
              </div>

              {/* Tooltip Tag */}
              {!isMiniPreview && (
                <div className="absolute top-full left-0 mt-1 max-w-xs px-2 py-1 rounded bg-black/90 backdrop-blur-md border border-amber-400/40 text-[10px] text-amber-200 font-sans shadow-xl whitespace-normal z-30">
                  <div className="font-bold flex items-center gap-1">
                    <Target size={11} className="text-amber-400" />
                    <span>{hl.targetElement}</span>
                  </div>
                  {hl.instruction && (
                    <p className="text-[9px] text-slate-300 mt-0.5 leading-tight font-normal">
                      {hl.instruction}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        }

        // If no coordinates available, render floating target pill
        return (
          <div
            key={hl.id || idx}
            className="absolute top-2 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-black/85 backdrop-blur-md border border-amber-400/50 text-[10px] text-amber-200 font-sans shadow-lg flex items-center gap-1.5 z-30"
          >
            <span className="flex items-center justify-center w-4 h-4 rounded-full bg-amber-500 text-black font-black text-[9px]">
              {stepNum}
            </span>
            <span className="font-bold">{hl.targetElement}</span>
            <span className="text-slate-300 opacity-80 text-[9px] truncate max-w-[160px]">
              {hl.instruction}
            </span>
          </div>
        );
      })}

      {/* Transparent Disclaimer Subtitle */}
      <div className="absolute bottom-1 left-2 right-2 flex items-center justify-center gap-1 px-2 py-0.5 rounded bg-black/70 backdrop-blur-xs text-[9px] text-slate-300 font-mono text-center opacity-85">
        <Info size={10} className="text-amber-400 shrink-0" />
        <span className="truncate">
          Highlight guide on preview. Perform action in your IDE.
        </span>
      </div>
    </div>
  );
}
export default VisualHighlightOverlay;
