import React from "react";

export default function AppPageLoading() {
  return (
    <div className="h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex overflow-hidden font-sans">
      <aside className="hidden md:flex flex-col w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 space-y-3 shrink-0">
        <div className="h-10 rounded-xl bg-white/5 animate-pulse" />
        {[...Array(8)].map((_, i) => (
          <div key={i} className="h-8 rounded-xl bg-white/5 animate-pulse" />
        ))}
      </aside>
      <main className="flex-1 p-6 space-y-5 overflow-hidden">
        <div className="h-16 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-36 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
      </main>
    </div>
  );
}
