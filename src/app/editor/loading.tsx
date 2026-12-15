import React from "react";

export default function EditorLoading() {
  return (
    <div className="h-[100dvh] bg-[#09090B] text-white flex flex-col overflow-hidden font-sans">
      <div className="h-14 sm:h-16 border-b border-white/10 bg-[#0B0D14] px-6 flex items-center justify-between">
        <div className="h-7 w-40 rounded-lg bg-white/10 animate-pulse" />
        <div className="flex items-center gap-3">
          <div className="h-9 w-24 rounded-xl bg-white/10 animate-pulse" />
          <div className="h-9 w-24 rounded-xl bg-white/10 animate-pulse" />
        </div>
      </div>
      <div className="flex-1 flex overflow-hidden">
        <div className="hidden md:block w-60 border-r border-white/10 bg-[#0D0F17] p-4 space-y-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-6 rounded bg-white/5 animate-pulse" />
          ))}
        </div>
        <div className="flex-1 bg-[#09090B] flex items-center justify-center text-xs text-slate-400 font-mono">
          Preparing Codexa IDE Workspace...
        </div>
      </div>
    </div>
  );
}
