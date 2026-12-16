import React from "react";

export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex font-sans antialiased">
      <aside className="hidden lg:flex flex-col w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 space-y-4 shrink-0">
        <div className="h-12 rounded-xl bg-white/5 animate-pulse" />
        <div className="space-y-2 pt-2">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-9 rounded-xl bg-white/5 animate-pulse" />
          ))}
        </div>
      </aside>
      <div className="flex-1 p-6 lg:p-8 space-y-6">
        <div className="h-14 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-24 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
