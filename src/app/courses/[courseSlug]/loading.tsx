import React from "react";

export default function CourseSlugLoading() {
  return (
    <div className="min-h-screen bg-[#09090B] text-white flex flex-col">
      <header className="w-full border-b border-white/10 bg-[#09090D] px-6 py-4 flex items-center justify-between">
        <div className="h-8 w-48 rounded-xl bg-white/10 animate-pulse" />
        <div className="h-8 w-36 rounded-xl bg-white/10 animate-pulse" />
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto p-6 space-y-6">
        <div className="h-44 rounded-3xl bg-white/5 border border-white/10 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-48 rounded-3xl bg-white/5 border border-white/10 animate-pulse" />
          <div className="md:col-span-2 h-48 rounded-3xl bg-white/5 border border-white/10 animate-pulse" />
        </div>
      </main>
    </div>
  );
}
