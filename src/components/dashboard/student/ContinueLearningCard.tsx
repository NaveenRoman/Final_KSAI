"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Play } from "lucide-react";
import {
  formatLanguageLabel,
  getCourseStartOrder,
  type CourseSlide,
} from "./types";

interface ContinueLearningCardProps {
  courses: CourseSlide[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
}

export function ContinueLearningCard({
  courses,
  selectedIndex,
  onSelectIndex,
}: ContinueLearningCardProps) {
  const router = useRouter();
  const [failedThumbnails, setFailedThumbnails] = useState<Set<string>>(() => new Set());

  if (courses.length === 0) {
    return (
      <section
        aria-labelledby="continue-learning-heading"
        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
      >
        <div className="space-y-2 max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-cyan)]">
            Continue Learning
          </p>
          <h2
            id="continue-learning-heading"
            className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]"
          >
            Start your first course
          </h2>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">
            Enroll in Python, Java, C++, or C from the course catalog to track your chapters, quizzes, and coding progress here.
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/courses/catalog")}
          className="ks-btn-primary rounded-xl px-5 py-3 text-sm font-semibold shrink-0"
        >
          <span>Explore Catalog</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </section>
    );
  }

  const safeIndex = Math.min(selectedIndex, courses.length - 1);
  const course = courses[safeIndex];
  const progressPct = Math.max(0, Math.min(100, course.progressPercent ?? 0));
  const chapterOrder = getCourseStartOrder(course);

  return (
    <section
      aria-labelledby="continue-learning-heading"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--brand-cyan)]">
            Continue Learning
          </p>
          <h2
            id="continue-learning-heading"
            className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-1"
          >
            {course.courseTitle}
          </h2>
        </div>

        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--brand-blue)]/12 text-[var(--brand-cyan)] border border-[var(--brand-blue)]/25">
          {formatLanguageLabel(course.courseLanguage)}
        </span>
      </div>

      {/* Course detail row */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-hidden flex items-center justify-center shrink-0">
          {course.courseThumbnail && !failedThumbnails.has(course.courseId) ? (
            <img
              src={course.courseThumbnail}
              alt={course.courseTitle}
              onError={() =>
                setFailedThumbnails((prev) => {
                  const next = new Set(prev);
                  next.add(course.courseId);
                  return next;
                })
              }
              className="w-full h-full object-cover"
            />
          ) : (
            <BookOpen size={22} aria-hidden="true" className="text-[var(--brand-cyan)]" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-medium text-[var(--text-secondary)] truncate">
              Chapter {chapterOrder}:{" "}
              {(course.currentChapter?.title || "Overview").replace(
                /^(Chapter|Topic)\s+\d+:\s*/i,
                ""
              )}
            </p>
            <span className="text-xs font-semibold text-[var(--text-muted)] shrink-0">
              {course.completedChaptersCount} of {course.totalChaptersCount} chapters &middot;{" "}
              <span className="text-[var(--text-primary)]">{progressPct}%</span>
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${course.courseTitle} completion`}
            className="h-2 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--brand-blue)] to-[var(--brand-cyan)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {course.upNext?.title && (
            <p className="text-xs text-[var(--text-muted)] truncate">
              Up next: {course.upNext.title}
            </p>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              router.push(`/courses/${course.courseLanguage}/chapter/${chapterOrder}`)
            }
            className="ks-btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            <Play size={14} aria-hidden="true" className="fill-current" />
            <span>Resume Chapter</span>
          </button>
          <button
            type="button"
            onClick={() => router.push(`/courses/${course.courseLanguage}/curriculum`)}
            className="ks-btn-secondary rounded-xl px-4 py-2.5 text-sm font-medium"
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>Curriculum</span>
          </button>
        </div>

        {/* Calm manual switcher — NO auto-rotating carousel */}
        {courses.length > 1 && (
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Switch active course">
            {courses.map((c, idx) => (
              <button
                key={c.courseId}
                type="button"
                role="tab"
                aria-selected={idx === safeIndex}
                onClick={() => onSelectIndex(idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  idx === safeIndex
                    ? "bg-[var(--brand-blue)]/15 border-[var(--brand-blue)]/40 text-[var(--text-primary)]"
                    : "bg-transparent border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {formatLanguageLabel(c.courseLanguage)}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
