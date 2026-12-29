"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen } from "lucide-react";
import {
  formatLanguageLabel,
  getCourseStartOrder,
  type CourseSlide,
} from "./types";

interface MyCoursesSectionProps {
  courses: CourseSlide[];
}

export function MyCoursesSection({ courses }: MyCoursesSectionProps) {
  const router = useRouter();
  const [failedThumbnails, setFailedThumbnails] = useState<Set<string>>(() => new Set());
  if (courses.length === 0) return null;

  const visibleCourses = courses.slice(0, 4);

  return (
    <section aria-labelledby="my-courses-heading" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="my-courses-heading"
          className="text-base font-bold text-[var(--text-primary)]"
        >
          My Courses
        </h2>
        <button
          type="button"
          onClick={() => router.push("/courses")}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-cyan)] hover:underline cursor-pointer"
        >
          <span>View all ({courses.length})</span>
          <ArrowRight size={13} aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {visibleCourses.map((course) => {
          const pct = Math.max(0, Math.min(100, course.progressPercent ?? 0));
          const startOrder = getCourseStartOrder(course);
          return (
            <button
              key={course.courseId}
              type="button"
              onClick={() =>
                router.push(`/courses/${course.courseLanguage}/chapter/${startOrder}`)
              }
              className="group text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--brand-cyan)]/50 transition-colors p-4 flex items-center gap-3.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-cyan)]"
            >
              <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-hidden flex items-center justify-center shrink-0">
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
                  <BookOpen size={18} aria-hidden="true" className="text-[var(--brand-cyan)]" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--brand-cyan)] transition-colors">
                    {course.courseTitle}
                  </p>
                  <span className="text-xs font-semibold text-[var(--text-muted)] shrink-0">
                    {pct}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--brand-blue)] transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  {formatLanguageLabel(course.courseLanguage)} &middot;{" "}
                  {course.completedChaptersCount}/{course.totalChaptersCount} chapters
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
