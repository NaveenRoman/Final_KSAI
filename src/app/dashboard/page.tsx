"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, BookOpen, Lock, RefreshCw, Star, Target, X } from "lucide-react";
import { normalizeUserRole, getRoleDashboardPath } from "@/lib/roles";
import { LeftSidebar } from "@/components/dashboard/LeftSidebar";
import DashboardLoading from "./loading";
import { handleUserLogout } from "@/lib/auth-logout";
import {
  getCachedDashboardData,
  getSnapshotDashboard,
} from "@/lib/app-client-store";
import { WelcomeHeader } from "@/components/dashboard/student/WelcomeHeader";
import { ContinueLearningCard } from "@/components/dashboard/student/ContinueLearningCard";
import { MyCoursesSection } from "@/components/dashboard/student/MyCoursesSection";
import { LearningProgressCard } from "@/components/dashboard/student/LearningProgressCard";
import { TasksAndGoalsCard } from "@/components/dashboard/student/TasksAndGoalsCard";
import { RecentActivityCard } from "@/components/dashboard/student/RecentActivityCard";
import { AnnouncementsCard } from "@/components/dashboard/student/AnnouncementsCard";
import type { DashboardPayload, NotificationItem } from "@/components/dashboard/student/types";

let lastDashboardHeartbeatAt = 0;

export default function DashboardPage() {
  const router = useRouter();
  const initialSnapshot = getSnapshotDashboard() as DashboardPayload | null;

  const [data, setData] = useState<DashboardPayload | null>(initialSnapshot);
  const [loading, setLoading] = useState(!initialSnapshot);
  const [error, setError] = useState<string | null>(null);
  const [selectedCourseIndex, setSelectedCourseIndex] = useState(0);

  // Kept for controlled manual selection cooldown cleanup
  const learnResumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Weekly goals modal & lock state
  const [isGoalsModalOpen, setIsGoalsModalOpen] = useState(false);
  const [editTargetChapters, setEditTargetChapters] = useState(2);
  const [editTargetQuizzes, setEditTargetQuizzes] = useState(10);
  const [editTargetAIChats, setEditTargetAIChats] = useState(5);
  const [savingGoals, setSavingGoals] = useState(false);
  const [isGoalsLocked, setIsGoalsLocked] = useState(false);
  const [failedThumbnails, setFailedThumbnails] = useState<Set<string>>(() => new Set());
  const [lockAlertMessage, setLockAlertMessage] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const lockedUntil = localStorage.getItem("ksai_goals_locked_until");
        if (lockedUntil) {
          const lockTime = parseInt(lockedUntil, 10);
          if (Date.now() < lockTime) {
            setIsGoalsLocked(true);
          } else {
            localStorage.removeItem("ksai_goals_locked_until");
            setIsGoalsLocked(false);
          }
        }
      } catch {
        setIsGoalsLocked(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (learnResumeTimerRef.current) clearTimeout(learnResumeTimerRef.current);
    };
  }, []);

  // Close modals on Escape
  useEffect(() => {
    if (!isGoalsModalOpen && !lockAlertMessage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsGoalsModalOpen(false);
        setLockAlertMessage(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isGoalsModalOpen, lockAlertMessage]);

  // Throttled heartbeat ping (skipped when tab is hidden)
  useEffect(() => {
    const sendHeartbeat = async () => {
      if (typeof document !== "undefined" && document.hidden) return;
      const now = Date.now();
      if (now - lastDashboardHeartbeatAt < 55_000) return;
      lastDashboardHeartbeatAt = now;
      try {
        await fetch("/api/activity/log", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ actionType: "HEARTBEAT" }),
        });
      } catch (err) {
        console.error("Heartbeat log failed:", err);
      }
    };

    const initialDelay = window.setTimeout(sendHeartbeat, 1500);
    const interval = window.setInterval(sendHeartbeat, 60_000);
    return () => {
      window.clearTimeout(initialDelay);
      window.clearInterval(interval);
    };
  }, []);

  const fetchDashboardData = async (force = false, isActive = () => true) => {
    if (force) setError(null);
    try {
      const { status, data: json } = await getCachedDashboardData(force);
      if (!isActive()) return;
      if (status === 401) {
        router.replace("/auth");
        return;
      }
      const payload = json as DashboardPayload | null;
      if (!payload) {
        if (!data) setError("Unable to load your dashboard right now.");
        return;
      }
      if (payload.success) {
        if (payload.user?.role) {
          const normRole = normalizeUserRole(payload.user.role);
          if (normRole !== "STUDENT") {
            router.replace(getRoleDashboardPath(normRole));
            return;
          }
        }
        setData(payload);
      } else {
        setError(payload.error || "Unable to load your dashboard right now.");
      }
    } catch (err: unknown) {
      if (isActive()) {
        const message = err instanceof Error ? err.message : "Network error loading dashboard.";
        console.warn("Dashboard fetch warning:", message);
        setError(message);
      }
    } finally {
      if (isActive()) setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    async function loadInitial() {
      try {
        const { status, data: json } = await getCachedDashboardData(false);
        if (!active) return;
        if (status === 401) {
          router.replace("/auth");
          return;
        }
        const payload = json as DashboardPayload | null;
        if (!payload) {
          setError((prev) => prev || "Unable to load your dashboard right now.");
          return;
        }
        if (payload.success) {
          if (payload.user?.role) {
            const normRole = normalizeUserRole(payload.user.role);
            if (normRole !== "STUDENT") {
              router.replace(getRoleDashboardPath(normRole));
              return;
            }
          }
          setData(payload);
        } else {
          setError(payload.error || "Unable to load your dashboard right now.");
        }
      } catch (err: unknown) {
        if (active) {
          const message = err instanceof Error ? err.message : "Network error loading dashboard.";
          console.warn("Dashboard fetch warning:", message);
          setError(message);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitial();
    return () => {
      active = false;
    };
  }, [router]);

  const handleMarkAsRead = async (notificationId: string) => {
    if (notificationId === "weekly-goal-weekend-alert") return;
    try {
      const res = await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notificationId }),
      });
      if (res.ok) {
        void fetchDashboardData(true);
      }
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  };

  const handleOpenGoalsModal = () => {
    if (isGoalsLocked) {
      setLockAlertMessage(
        "Weekly goals are locked for the current week to keep your focus steady. Customization unlocks next Monday."
      );
      return;
    }
    setEditTargetChapters(data?.weeklyGoals?.chapters?.target ?? 2);
    setEditTargetQuizzes(data?.weeklyGoals?.quizzes?.target ?? 10);
    setEditTargetAIChats(data?.weeklyGoals?.aiSessions?.target ?? 5);
    setIsGoalsModalOpen(true);
  };

  const handleSaveGoals = () => {
    if (isGoalsLocked) {
      setIsGoalsModalOpen(false);
      setLockAlertMessage(
        "This week's goals are already locked. Customization unlocks next Monday."
      );
      return;
    }

    setSavingGoals(true);
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        weeklyGoals: {
          chapters: {
            current: prev.weeklyGoals?.chapters?.current ?? 0,
            target: editTargetChapters,
          },
          quizzes: {
            current: prev.weeklyGoals?.quizzes?.current ?? 0,
            target: editTargetQuizzes,
          },
          aiSessions: {
            current: prev.weeklyGoals?.aiSessions?.current ?? 0,
            target: editTargetAIChats,
          },
        },
      };
    });

    const d = new Date();
    const day = d.getDay();
    const daysUntilMonday = (7 - day + 1) % 7 || 7;
    const nextMonday = new Date(d.setDate(d.getDate() + daysUntilMonday));
    nextMonday.setHours(0, 0, 0, 0);

    try {
      localStorage.setItem("ksai_goals_locked_until", nextMonday.getTime().toString());
    } catch {
      // ignore storage errors
    }
    setIsGoalsLocked(true);

    learnResumeTimerRef.current = setTimeout(() => {
      setSavingGoals(false);
      setIsGoalsModalOpen(false);
    }, 200);
  };

  const stats = data?.stats;
  const continueLearningCourses = data?.continueLearningCourses ?? [];
  const learningProgress = data?.learningProgress;
  const weeklyGoals = data?.weeklyGoals;
  const dailyRecap = data?.dailyRecap;
  const heatmap = data?.heatmap ?? [];
  const recommended = useMemo(() => data?.recommended ?? [], [data?.recommended]);
  const activeUser = data?.user ?? {};

  const reviewCourses = useMemo(
    () => recommended.filter((c) => c.badge === "Review Required"),
    [recommended]
  );
  const discoveryCourses = useMemo(
    () => recommended.filter((c) => c.badge !== "Review Required"),
    [recommended]
  );

  const rawNotifList = data?.notifications?.list;
  const rawNotifUnread = data?.notifications?.unreadCount ?? 0;
  const chaptersCurrent = weeklyGoals?.chapters?.current ?? 0;
  const chaptersTarget = weeklyGoals?.chapters?.target ?? 2;
  const quizzesCurrent = weeklyGoals?.quizzes?.current ?? 0;
  const quizzesTarget = weeklyGoals?.quizzes?.target ?? 10;
  const aiCurrent = weeklyGoals?.aiSessions?.current ?? 0;
  const aiTarget = weeklyGoals?.aiSessions?.target ?? 5;

  const notifications = useMemo(() => {
    const rawList: NotificationItem[] = rawNotifList ?? [];
    let unreadCount = rawNotifUnread;

    const d = new Date();
    const day = d.getDay();
    const isWeekend = day === 0 || day === 6;

    const chaptersLeft = Math.max(0, chaptersTarget - chaptersCurrent);
    const quizzesLeft = Math.max(0, quizzesTarget - quizzesCurrent);
    const aiLeft = Math.max(0, aiTarget - aiCurrent);

    const pendingItems: string[] = [];
    if (chaptersLeft > 0) pendingItems.push(`${chaptersLeft} chapters`);
    if (quizzesLeft > 0) pendingItems.push(`${quizzesLeft} quiz questions`);
    if (aiLeft > 0) pendingItems.push(`${aiLeft} AI sessions`);

    if (isWeekend && pendingItems.length > 0) {
      const daysLeft = day === 6 ? 2 : 1;
      const weekendNotice: NotificationItem = {
        id: "weekly-goal-weekend-alert",
        title: daysLeft === 1 ? "1 day left for weekly goals" : "2 days left for weekly goals",
        message: `Pending targets: ${pendingItems.join(", ")}.`,
        read: false,
        createdAt: new Date().toISOString(),
        isUrgent: true,
      };
      unreadCount += 1;
      return {
        unreadCount,
        list: [weekendNotice, ...rawList],
        weekendPendingText: pendingItems.join(", "),
      };
    }

    return {
      unreadCount,
      list: rawList,
      weekendPendingText: null,
    };
  }, [
    rawNotifList,
    rawNotifUnread,
    chaptersCurrent,
    chaptersTarget,
    quizzesCurrent,
    quizzesTarget,
    aiCurrent,
    aiTarget,
  ]);

  if (loading) return <DashboardLoading />;

  if (error) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex items-center justify-center p-6">
        <div className="rounded-2xl border border-red-500/30 bg-[var(--bg-card)] max-w-md w-full p-8 text-center space-y-4">
          <AlertTriangle className="text-red-500 mx-auto" size={34} aria-hidden="true" />
          <h1 className="text-lg font-bold">Could not load dashboard</h1>
          <p className="text-sm text-[var(--text-muted)] leading-relaxed">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              void fetchDashboardData(true);
            }}
            className="ks-btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold mx-auto"
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Try Again</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)] flex flex-col md:flex-row">
      <LeftSidebar
        activeTab="Dashboard"
        userProfile={activeUser as Record<string, unknown>}
        fullHeight={true}
      />

      <main
        id="dashboard-main"
        className="flex-1 w-full min-w-0 px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10"
      >
        <div className="max-w-7xl mx-auto space-y-6">
          <WelcomeHeader
            user={activeUser}
            streak={stats?.streak ?? 0}
            courses={continueLearningCourses}
            recommended={recommended}
            notifications={notifications}
            onMarkNotificationRead={handleMarkAsRead}
            onLogout={() => void handleUserLogout()}
          />

          {/* Balanced Two-Column Hierarchy */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Primary Column: Action & Courses */}
            <div className="lg:col-span-8 space-y-6 min-w-0">
              <ContinueLearningCard
                courses={continueLearningCourses}
                selectedIndex={selectedCourseIndex}
                onSelectIndex={setSelectedCourseIndex}
              />

              <MyCoursesSection courses={continueLearningCourses} />

              <RecentActivityCard dailyRecap={dailyRecap} heatmap={heatmap} />

              {discoveryCourses.length > 0 && (
                <section aria-labelledby="explore-more-heading" className="space-y-3">
                  <h2
                    id="explore-more-heading"
                    className="text-base font-bold text-[var(--text-primary)]"
                  >
                    Explore More Courses
                  </h2>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                    {discoveryCourses.slice(0, 4).map((course) => (
                      <button
                        key={course.id}
                        type="button"
                        onClick={() => router.push(`/courses/${course.language}/curriculum`)}
                        className="group text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--brand-cyan)]/50 transition-colors p-4 flex items-center gap-3.5 cursor-pointer"
                      >
                        <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-hidden flex items-center justify-center shrink-0">
                          {course.thumbnail && !failedThumbnails.has(course.id) ? (
                            <img
                              src={course.thumbnail}
                              alt={course.title}
                              onError={() =>
                                setFailedThumbnails((prev) => {
                                  const next = new Set(prev);
                                  next.add(course.id);
                                  return next;
                                })
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <BookOpen
                              size={18}
                              aria-hidden="true"
                              className="text-[var(--brand-cyan)]"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--brand-cyan)] transition-colors">
                            {course.title}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                            {course.level && <span>{course.level}</span>}
                            {typeof course.rating === "number" && (
                              <span className="inline-flex items-center gap-0.5 text-amber-400">
                                <Star size={11} className="fill-amber-400" aria-hidden="true" />
                                {course.rating}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Secondary Column: Progress, Goals, Announcements */}
            <div className="lg:col-span-4 space-y-6 min-w-0">
              <LearningProgressCard stats={stats} learningProgress={learningProgress} />

              <TasksAndGoalsCard
                weeklyGoals={weeklyGoals}
                reviewCourses={reviewCourses}
                isGoalsLocked={isGoalsLocked}
                weekendPendingText={notifications.weekendPendingText}
                onOpenGoalsModal={handleOpenGoalsModal}
              />

              <AnnouncementsCard
                notifications={notifications.list}
                unreadCount={notifications.unreadCount}
                onMarkRead={handleMarkAsRead}
              />
            </div>
          </div>
        </div>

        {/* Edit Weekly Goals Modal */}
        {isGoalsModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="goals-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          >
            <div className="bg-[var(--bg-card)] text-[var(--text-primary)] rounded-2xl border border-[var(--border-subtle)] p-6 max-w-md w-full shadow-2xl space-y-5">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                <h2
                  id="goals-modal-title"
                  className="text-base font-bold flex items-center gap-2"
                >
                  <Target size={18} aria-hidden="true" className="text-[var(--brand-cyan)]" />
                  <span>Weekly Goals</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setIsGoalsModalOpen(false)}
                  aria-label="Close weekly goals dialog"
                  className="w-9 h-9 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center justify-center cursor-pointer"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4">
                <label className="block space-y-1.5 text-sm">
                  <span className="flex justify-between font-medium">
                    <span>Chapters per week</span>
                    <span className="text-[var(--brand-cyan)] font-semibold tabular-nums">
                      {editTargetChapters}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={20}
                    value={editTargetChapters}
                    onChange={(e) => setEditTargetChapters(Number(e.target.value))}
                    className="w-full h-2 rounded-full bg-[var(--bg-elevated)] accent-cyan-500 appearance-none cursor-pointer"
                  />
                </label>

                <label className="block space-y-1.5 text-sm">
                  <span className="flex justify-between font-medium">
                    <span>Quiz questions per week</span>
                    <span className="text-[var(--brand-cyan)] font-semibold tabular-nums">
                      {editTargetQuizzes}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={50}
                    step={5}
                    value={editTargetQuizzes}
                    onChange={(e) => setEditTargetQuizzes(Number(e.target.value))}
                    className="w-full h-2 rounded-full bg-[var(--bg-elevated)] accent-cyan-500 appearance-none cursor-pointer"
                  />
                </label>

                <label className="block space-y-1.5 text-sm">
                  <span className="flex justify-between font-medium">
                    <span>AI practice sessions per week</span>
                    <span className="text-[var(--brand-cyan)] font-semibold tabular-nums">
                      {editTargetAIChats}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={30}
                    value={editTargetAIChats}
                    onChange={(e) => setEditTargetAIChats(Number(e.target.value))}
                    className="w-full h-2 rounded-full bg-[var(--bg-elevated)] accent-cyan-500 appearance-none cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setIsGoalsModalOpen(false)}
                  className="ks-btn-ghost rounded-xl px-4 py-2 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveGoals}
                  disabled={savingGoals}
                  className="ks-btn-primary rounded-xl px-5 py-2 text-sm font-semibold disabled:opacity-50"
                >
                  {savingGoals ? (
                    <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                  ) : (
                    <span>Save &amp; Lock for Week</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Goals Locked Notice Modal */}
        {lockAlertMessage && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="goals-locked-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          >
            <div className="bg-[var(--bg-card)] text-[var(--text-primary)] rounded-2xl border border-amber-500/30 p-6 max-w-sm w-full shadow-2xl space-y-4 text-center">
              <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
                <Lock size={22} aria-hidden="true" />
              </div>
              <h2 id="goals-locked-title" className="text-base font-bold">
                Weekly Goals Locked
              </h2>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {lockAlertMessage}
              </p>
              <button
                type="button"
                onClick={() => setLockAlertMessage(null)}
                className="ks-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
