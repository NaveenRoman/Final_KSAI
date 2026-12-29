import React from "react";

export default function DashboardLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading student dashboard"
      className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col md:flex-row"
    >
      {/* Sidebar Skeleton */}
      <aside className="hidden md:flex flex-col w-60 border-r border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3 space-y-5 shrink-0 h-screen sticky top-0">
        <div className="h-10 flex items-center gap-2.5 px-2">
          <div className="w-8 h-8 rounded-lg bg-[var(--bg-elevated)] animate-pulse shrink-0" />
          <div className="h-4 w-28 rounded bg-[var(--bg-elevated)] animate-pulse" />
        </div>
        <div className="space-y-2 flex-1">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-9 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse"
            />
          ))}
        </div>
        <div className="h-14 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
      </aside>

      {/* Main Content Skeleton */}
      <main className="flex-1 w-full min-w-0 px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header Skeleton */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
            <div className="space-y-2">
              <div className="h-8 w-56 rounded-lg bg-[var(--bg-card)] animate-pulse" />
              <div className="h-4 w-44 rounded bg-[var(--bg-card)] animate-pulse" />
            </div>
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-48 rounded-xl bg-[var(--bg-card)] animate-pulse" />
              <div className="h-10 w-10 rounded-xl bg-[var(--bg-card)] animate-pulse" />
              <div className="h-10 w-36 rounded-xl bg-[var(--bg-card)] animate-pulse hidden sm:block" />
            </div>
          </div>

          {/* Two-Column Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 space-y-6">
              <div className="h-52 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="h-24 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
                <div className="h-24 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
              </div>
              <div className="h-48 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
            </div>

            <div className="lg:col-span-4 space-y-6">
              <div className="h-56 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
              <div className="h-52 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
              <div className="h-40 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] animate-pulse" />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
