"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import type { DailyRecapData, HeatmapWeek } from "./types";

interface RecentActivityCardProps {
  dailyRecap?: DailyRecapData;
  heatmap: HeatmapWeek[];
}

function getIntensityClass(intensity: number): string {
  if (intensity >= 4) return "bg-emerald-500";
  if (intensity === 3) return "bg-emerald-500/75";
  if (intensity === 2) return "bg-emerald-500/50";
  if (intensity === 1) return "bg-emerald-500/25";
  return "bg-[var(--bg-elevated)]";
}

export function RecentActivityCard({ dailyRecap, heatmap }: RecentActivityCardProps) {
  const router = useRouter();
  const totalSubmissions = heatmap.reduce(
    (sum, week) => sum + week.days.reduce((dSum, day) => dSum + day.count, 0),
    0
  );

  const hasTodayActivity = Boolean(dailyRecap?.hasActivity);

  return (
    <section
      aria-labelledby="recent-activity-heading"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="recent-activity-heading"
            className="text-base font-bold text-[var(--text-primary)]"
          >
            Recent Learning Activity
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            {totalSubmissions} logged {totalSubmissions === 1 ? "action" : "actions"} (past 12 weeks: chapters, quizzes, challenges, editor &amp; AI chat)
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/editor")}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-cyan)] hover:underline cursor-pointer"
        >
          <span>Open Editor</span>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>

      {/* Today's summary — calm, uncluttered */}
      {hasTodayActivity && dailyRecap ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-4 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-[var(--text-primary)]">
              {dailyRecap.summary}
            </p>
            <span className="text-xs text-[var(--text-muted)]">Today (Learning Events)</span>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)]">
            <span>
              <strong className="text-[var(--text-primary)]">{dailyRecap.events.questions}</strong> questions
            </span>
            <span>
              <strong className="text-[var(--text-primary)]">{dailyRecap.events.practice}</strong> practice
            </span>
            <span>
              <strong className="text-[var(--text-primary)]">{dailyRecap.events.corrections}</strong> corrections
            </span>
            <span>
              <strong className="text-[var(--text-primary)]">{dailyRecap.topicsCount}</strong> topics
            </span>
          </div>

          {(dailyRecap.strengths.length > 0 || dailyRecap.weakConcepts.length > 0) && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
              {dailyRecap.strengths.slice(0, 3).map((topic) => (
                <span
                  key={`strength-${topic}`}
                  className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/12 text-emerald-400 border border-emerald-500/20"
                >
                  Practiced: {topic}
                </span>
              ))}
              {dailyRecap.weakConcepts.slice(0, 3).map((topic) => (
                <span
                  key={`review-${topic}`}
                  className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/12 text-amber-400 border border-amber-500/20"
                >
                  Review: {topic}
                </span>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-[var(--text-muted)]">
            No learning activity recorded yet today. Complete a chapter or run code to start your streak.
          </p>
        </div>
      )}

      {/* 12-week heatmap */}
      {heatmap.length > 0 && (
        <div className="space-y-2">
          <div className="overflow-x-auto pb-1">
            <div className="inline-flex gap-1.5 min-w-fit">
              {heatmap.map((week) => (
                <div key={week.weekIndex} className="flex flex-col gap-1.5">
                  {week.days.map((day) => (
                    <div
                      key={day.date}
                      title={`${day.date}: ${day.count} ${day.count === 1 ? "activity" : "activities"}`}
                      className={`w-3.5 h-3.5 rounded-[4px] border border-[var(--border-subtle)] ${getIntensityClass(
                        day.intensity
                      )}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5 text-[11px] text-[var(--text-muted)]">
            <span>Less</span>
            {[0, 1, 2, 3, 4].map((level) => (
              <span
                key={level}
                className={`w-2.5 h-2.5 rounded-[2px] border border-[var(--border-subtle)] ${getIntensityClass(
                  level
                )}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      )}
    </section>
  );
}
