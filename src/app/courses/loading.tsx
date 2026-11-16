import React from "react";

export default function CoursesLoading() {
  return (
    <div className="min-h-screen bg-[#09090B] text-white p-4 sm:p-8 flex flex-col items-center">
      <div className="max-w-7xl w-full space-y-8 pt-8">
        {/* Header Skeleton */}
        <div className="space-y-4 text-center max-w-2xl mx-auto">
          <div className="h-4 w-32 bg-cyan-500/20 rounded-full mx-auto animate-pulse" />
          <div className="h-9 w-3/4 bg-white/10 rounded-2xl mx-auto animate-pulse" />
          <div className="h-4 w-full bg-white/5 rounded-lg mx-auto animate-pulse" />
        </div>

        {/* Filter Tabs Skeleton */}
        <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-10 w-24 rounded-full bg-white/5 border border-white/10 animate-pulse"
            />
          ))}
        </div>

        {/* Course Cards Grid Skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 pt-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="rounded-3xl bg-white/[0.03] border border-white/10 overflow-hidden flex flex-col justify-between p-5 space-y-4 shadow-xl"
            >
              {/* Thumbnail */}
              <div className="h-40 w-full rounded-2xl bg-white/5 animate-pulse" />

              {/* Title & Desc */}
              <div className="space-y-2 flex-1">
                <div className="h-5 w-3/4 bg-white/10 rounded animate-pulse" />
                <div className="h-3.5 w-full bg-white/5 rounded animate-pulse" />
                <div className="h-3.5 w-2/3 bg-white/5 rounded animate-pulse" />
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                <div className="h-4 w-16 bg-white/5 rounded animate-pulse" />
                <div className="h-9 w-28 bg-gradient-to-r from-blue-600/30 to-cyan-500/30 rounded-xl animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
