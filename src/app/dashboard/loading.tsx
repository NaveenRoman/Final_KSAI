import React from "react";

export default function DashboardLoading() {
  return (
    <div className="min-h-screen md:h-screen bg-[#F8FAFC] text-slate-800 flex flex-col md:flex-row overflow-hidden font-sans antialiased select-none">
      {/* Sidebar Skeleton (Desktop) */}
      <aside className="hidden md:flex flex-col w-64 border-r border-slate-200/80 bg-white p-4 space-y-6 shrink-0 h-full">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-slate-200 animate-pulse shrink-0" />
          <div className="space-y-1.5 flex-1">
            <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
            <div className="h-2.5 w-16 bg-slate-100 rounded animate-pulse" />
          </div>
        </div>

        {/* Nav Items */}
        <div className="space-y-2 flex-1 pt-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-100"
            >
              <div className="w-4 h-4 rounded bg-slate-200 animate-pulse shrink-0" />
              <div
                className="h-3 rounded bg-slate-200 animate-pulse"
                style={{ width: `${60 + (i % 3) * 15}%` }}
              />
            </div>
          ))}
        </div>

        {/* User Card Skeleton */}
        <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse shrink-0" />
          <div className="space-y-1 flex-1">
            <div className="h-3 w-20 bg-slate-200 rounded animate-pulse" />
            <div className="h-2 w-12 bg-slate-100 rounded animate-pulse" />
          </div>
        </div>
      </aside>

      {/* Main Content Skeleton */}
      <main className="flex-1 w-full min-w-0 p-4 sm:p-6 overflow-y-auto flex flex-col gap-4">
        {/* Top Header Skeleton */}
        <div className="flex items-center justify-between pb-2 border-b border-slate-200/60">
          <div className="space-y-2">
            <div className="h-6 w-48 bg-slate-200 rounded-lg animate-pulse" />
            <div className="h-3.5 w-64 bg-slate-100 rounded animate-pulse" />
          </div>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-slate-200 animate-pulse" />
            <div className="w-9 h-9 rounded-xl bg-slate-200 animate-pulse" />
          </div>
        </div>

        {/* 4 Stat Cards Grid Skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-slate-100 animate-pulse" />
                <div className="w-12 h-4 rounded-full bg-slate-100 animate-pulse" />
              </div>
              <div className="space-y-1.5">
                <div className="h-6 w-16 bg-slate-200 rounded animate-pulse" />
                <div className="h-3 w-24 bg-slate-100 rounded animate-pulse" />
              </div>
            </div>
          ))}
        </div>

        {/* Continue Learning + Targets Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1">
          {/* Continue Learning Hero Card */}
          <div className="lg:col-span-2 p-6 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="h-4 w-32 bg-slate-200 rounded animate-pulse" />
              <div className="h-6 w-20 bg-slate-100 rounded-full animate-pulse" />
            </div>
            <div className="space-y-2">
              <div className="h-6 w-3/4 bg-slate-200 rounded-lg animate-pulse" />
              <div className="h-4 w-1/2 bg-slate-100 rounded animate-pulse" />
            </div>
            <div className="space-y-2 pt-4">
              <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-indigo-200 rounded-full animate-pulse" />
              </div>
              <div className="flex justify-between">
                <div className="h-3 w-20 bg-slate-100 rounded animate-pulse" />
                <div className="h-3 w-12 bg-slate-100 rounded animate-pulse" />
              </div>
            </div>
          </div>

          {/* Weekly Goals Card Skeleton */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
            <div className="h-4 w-28 bg-slate-200 rounded animate-pulse" />
            <div className="space-y-3 pt-2">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between">
                    <div className="h-3 w-24 bg-slate-100 rounded animate-pulse" />
                    <div className="h-3 w-8 bg-slate-100 rounded animate-pulse" />
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Heatmap Row Skeleton */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="h-4 w-36 bg-slate-200 rounded animate-pulse" />
            <div className="h-3 w-24 bg-slate-100 rounded animate-pulse" />
          </div>
          <div className="h-16 w-full bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-center">
            <div className="w-6 h-6 rounded-full border-2 border-slate-300 border-t-indigo-600 animate-spin" />
          </div>
        </div>
      </main>
    </div>
  );
}
