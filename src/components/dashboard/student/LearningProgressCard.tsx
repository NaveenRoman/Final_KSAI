"use client";

import React from "react";
import type { DashboardStats, LearningProgressData } from "./types";

interface LearningProgressCardProps {
  stats?: DashboardStats;
  learningProgress?: LearningProgressData;
}

export function LearningProgressCard({
  stats,
  learningProgress,
}: LearningProgressCardProps) {
  const overall = learningProgress?.overallProgressPercent ?? stats?.chaptersPercentage ?? 0;
  const completedCount = learningProgress?.completedCount ?? stats?.completedChaptersCount ?? 0;
  const inProgressCount = learningProgress?.inProgressCount ?? 0;
  const remainingCount = learningProgress?.remainingCount ?? 0;
  const totalChapters = stats?.totalChaptersCount ?? completedCount + inProgressCount + remainingCount;
  const quizAccuracy = stats?.quizAccuracy ?? 0;
  const streak = stats?.streak ?? 0;

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const completedOffset = circumference - (Math.min(100, overall) / 100) * circumference;

  return (
    <section
      aria-labelledby="learning-progress-heading"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="learning-progress-heading"
          className="text-base font-bold text-[var(--text-primary)]"
        >
          Learning Progress
        </h2>
        <span className="text-xs font-medium text-[var(--text-muted)]">
          {completedCount}/{totalChapters} chapters
        </span>
      </div>

      {/* Ring + breakdown */}
      <div className="flex items-center gap-5">
        <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke="var(--bg-elevated)"
              strokeWidth="8"
            />
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke="var(--brand-cyan)"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={completedOffset}
            />
          </svg>
          <span className="absolute text-base font-bold text-[var(--text-primary)]">
            {overall}%
          </span>
        </div>

        <dl className="flex-1 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-2 text-[var(--text-secondary)]">
              <span className="w-2 h-2 rounded-full bg-[var(--brand-cyan)] shrink-0" />
              Completed
            </dt>
            <dd className="font-semibold text-[var(--text-primary)]">{completedCount}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-2 text-[var(--text-secondary)]">
              <span className="w-2 h-2 rounded-full bg-[var(--accent-purple)] shrink-0" />
              In Progress
            </dt>
            <dd className="font-semibold text-[var(--text-primary)]">{inProgressCount}</dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="flex items-center gap-2 text-[var(--text-secondary)]">
              <span className="w-2 h-2 rounded-full bg-[var(--text-muted)]/40 shrink-0" />
              Remaining
            </dt>
            <dd className="font-semibold text-[var(--text-primary)]">{remainingCount}</dd>
          </div>
        </dl>
      </div>

      {/* Single clean summary pair (no duplicate stat cards elsewhere) */}
      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-[var(--border-subtle)]">
        <div>
          <p className="text-xs text-[var(--text-muted)]">Quiz Accuracy</p>
          <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
            {quizAccuracy}%
          </p>
        </div>
        <div>
          <p className="text-xs text-[var(--text-muted)]">Current Streak</p>
          <p className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
            {streak} {streak === 1 ? "day" : "days"}
          </p>
        </div>
      </div>
    </section>
  );
}
