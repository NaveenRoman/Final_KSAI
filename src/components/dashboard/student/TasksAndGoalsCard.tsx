"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Edit3, Lock, AlertCircle } from "lucide-react";
import type { RecommendedCourse, WeeklyGoalsData } from "./types";

interface TasksAndGoalsCardProps {
  weeklyGoals?: WeeklyGoalsData;
  reviewCourses: RecommendedCourse[];
  isGoalsLocked: boolean;
  weekendPendingText: string | null;
  onOpenGoalsModal: () => void;
}

export function TasksAndGoalsCard({
  weeklyGoals,
  reviewCourses,
  isGoalsLocked,
  weekendPendingText,
  onOpenGoalsModal,
}: TasksAndGoalsCardProps) {
  const router = useRouter();

  const items = [
    {
      label: "Chapters completed",
      current: weeklyGoals?.chapters?.current ?? 0,
      target: Math.max(1, weeklyGoals?.chapters?.target ?? 2),
      barClass: "bg-[var(--brand-blue)]",
    },
    {
      label: "Quiz questions solved",
      current: weeklyGoals?.quizzes?.current ?? 0,
      target: Math.max(1, weeklyGoals?.quizzes?.target ?? 10),
      barClass: "bg-[var(--accent-purple)]",
    },
    {
      label: "AI practice sessions",
      current: weeklyGoals?.aiSessions?.current ?? 0,
      target: Math.max(1, weeklyGoals?.aiSessions?.target ?? 5),
      barClass: "bg-[var(--brand-cyan)]",
    },
  ];

  return (
    <section
      aria-labelledby="tasks-goals-heading"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2
            id="tasks-goals-heading"
            className="text-base font-bold text-[var(--text-primary)]"
          >
            Weekly Goals &amp; Tasks
          </h2>
          {isGoalsLocked && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/25">
              <Lock size={10} aria-hidden="true" /> Locked
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenGoalsModal}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--brand-cyan)] hover:underline cursor-pointer shrink-0"
        >
          {isGoalsLocked ? (
            <>
              <Lock size={12} aria-hidden="true" />
              <span>View Lock</span>
            </>
          ) : (
            <>
              <Edit3 size={12} aria-hidden="true" />
              <span>Edit Goals</span>
            </>
          )}
        </button>
      </div>

      {weekendPendingText && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-start gap-2">
          <AlertCircle size={15} aria-hidden="true" className="text-amber-400 shrink-0 mt-0.5" />
          <span>Remaining before Monday reset: {weekendPendingText}.</span>
        </div>
      )}

      <div className="space-y-3.5">
        {items.map((item) => {
          const pct = Math.min(100, Math.round((item.current / item.target) * 100));
          return (
            <div key={item.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-secondary)]">{item.label}</span>
                <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                  {item.current}/{item.target}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${item.barClass}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Real review-required items derived from low quiz accuracy */}
      {reviewCourses.length > 0 && (
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Recommended Review
          </p>
          {reviewCourses.slice(0, 2).map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => router.push(`/courses/${course.language}/curriculum`)}
              className="w-full text-left p-2.5 rounded-xl border border-amber-500/25 bg-amber-500/8 hover:bg-amber-500/12 transition-colors cursor-pointer"
            >
              <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {course.title}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 line-clamp-1">
                Review chapter materials and retry quizzes to strengthen recall.
              </p>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
