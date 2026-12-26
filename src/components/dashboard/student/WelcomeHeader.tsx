"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Bell,
  Settings,
  LogOut,
  Menu,
  ArrowRight,
  Compass,
  BookOpen,
} from "lucide-react";
import {
  formatLanguageLabel,
  getCourseStartOrder,
  type CourseSlide,
  type DashboardUser,
  type NotificationItem,
  type RecommendedCourse,
} from "./types";

interface WelcomeHeaderProps {
  user: DashboardUser;
  streak: number;
  courses: CourseSlide[];
  recommended: RecommendedCourse[];
  notifications: { unreadCount: number; list: NotificationItem[] };
  onMarkNotificationRead: (id: string) => void;
  onLogout: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function WelcomeHeader({
  user,
  streak,
  courses,
  recommended,
  notifications,
  onMarkNotificationRead,
  onLogout,
}: WelcomeHeaderProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (notificationsRef.current && !notificationsRef.current.contains(target)) {
        setNotificationsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutsideClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onOutsideClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const firstName = user.name?.trim().split(/\s+/)[0] || "Student";
  const activeCourse = courses[0] || null;
  const greeting = getGreeting();

  // Search strictly real enrolled + catalog courses returned by /api/dashboard
  const searchableCourses = useMemo(() => {
    const seen = new Set<string>();
    const items: Array<{ id: string; title: string; label: string; path: string }> = [];

    for (const c of courses) {
      if (seen.has(c.courseId)) continue;
      seen.add(c.courseId);
      items.push({
        id: c.courseId,
        title: c.courseTitle,
        label: `Enrolled · ${formatLanguageLabel(c.courseLanguage)}`,
        path: `/courses/${c.courseLanguage}/curriculum`,
      });
    }
    for (const r of recommended) {
      if (seen.has(r.id)) continue;
      seen.add(r.id);
      items.push({
        id: r.id,
        title: r.title,
        label: r.badge || formatLanguageLabel(r.language),
        path: `/courses/${r.language}/curriculum`,
      });
    }
    return items;
  }, [courses, recommended]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return searchableCourses.filter(
      (item) =>
        item.title.toLowerCase().includes(q) || item.label.toLowerCase().includes(q)
    );
  }, [searchQuery, searchableCourses]);

  const primaryAction = activeCourse
    ? {
        label: "Continue Learning",
        onClick: () =>
          router.push(
            `/courses/${activeCourse.courseLanguage}/chapter/${getCourseStartOrder(
              activeCourse
            )}`
          ),
      }
    : {
        label: "Explore Courses",
        onClick: () => router.push("/courses/catalog"),
      };

  const academicMetaParts: string[] = [];
  if (activeCourse) academicMetaParts.push(activeCourse.courseTitle);
  academicMetaParts.push(`Level ${user.level ?? 1}`);
  if (streak > 0) academicMetaParts.push(`${streak}-day streak`);

  return (
    <header className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between pb-5 border-b border-[var(--border-subtle)]">
      {/* Left: Mobile drawer button + Greeting */}
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent("ksai-toggle-mobile-sidebar"))}
          aria-label="Open navigation menu"
          className="md:hidden w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--brand-cyan)] transition-colors cursor-pointer shrink-0"
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] leading-tight">
            {greeting}, {firstName}
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1 truncate">
            {academicMetaParts.join(" · ")}
          </p>
        </div>
      </div>

      {/* Right: Search, Bell, Profile, Primary CTA */}
      <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap min-w-0 shrink-0">
        {/* Search */}
        <div className="relative flex-1 min-w-[160px] xl:flex-none xl:w-56" ref={searchRef}>
          <Search
            size={15}
            aria-hidden="true"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                if (searchResults.length > 0) {
                  router.push(searchResults[0].path);
                  setSearchOpen(false);
                } else if (searchQuery.trim()) {
                  router.push(`/courses/catalog?search=${encodeURIComponent(searchQuery.trim())}`);
                  setSearchOpen(false);
                }
              }
            }}
            aria-label="Search your courses"
            placeholder="Search courses..."
            className="w-full h-10 pl-9 pr-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--brand-cyan)] transition-colors"
          />

          {searchOpen && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 sm:left-auto sm:right-0 top-12 w-full sm:w-80 max-h-72 overflow-y-auto bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl shadow-xl z-50 p-2 space-y-1">
              {searchResults.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    router.push(`/courses/catalog?search=${encodeURIComponent(searchQuery.trim())}`);
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center justify-between gap-2 p-3 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer text-left"
                >
                  <span className="truncate">Search catalog for &ldquo;{searchQuery.trim()}&rdquo;</span>
                  <Compass size={15} aria-hidden="true" className="text-[var(--brand-cyan)] shrink-0" />
                </button>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      router.push(item.path);
                      setSearchOpen(false);
                      setSearchQuery("");
                    }}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--bg-elevated)] text-left cursor-pointer"
                  >
                    <BookOpen size={16} aria-hidden="true" className="text-[var(--brand-cyan)] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] truncate">{item.label}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative" ref={notificationsRef}>
          <button
            type="button"
            onClick={() => setNotificationsOpen((prev) => !prev)}
            aria-label={`Notifications (${notifications.unreadCount} unread)`}
            aria-expanded={notificationsOpen}
            className="relative w-10 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--brand-cyan)] transition-colors cursor-pointer"
          >
            <Bell size={17} aria-hidden="true" />
            {notifications.unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center border-2 border-[var(--bg-primary)]">
                {notifications.unreadCount > 9 ? "9+" : notifications.unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] max-h-80 overflow-y-auto bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl shadow-xl z-50 p-2 space-y-1">
              <div className="px-3 py-2 border-b border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-sm font-semibold text-[var(--text-primary)]">Notifications</span>
                <span className="text-xs text-[var(--text-muted)]">
                  {notifications.unreadCount} unread
                </span>
              </div>
              {notifications.list.length === 0 ? (
                <p className="p-4 text-center text-sm text-[var(--text-muted)]">
                  No notifications yet.
                </p>
              ) : (
                notifications.list.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onMarkNotificationRead(n.id)}
                    className={`w-full p-3 rounded-xl text-left transition-colors cursor-pointer ${
                      n.read
                        ? "hover:bg-[var(--bg-elevated)] text-[var(--text-muted)]"
                        : "bg-[var(--brand-blue)]/8 hover:bg-[var(--brand-blue)]/14 text-[var(--text-primary)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{n.title}</span>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-[var(--brand-cyan)] shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
                      {n.message}
                    </p>
                  </button>
                ))
              )}
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-label="Account menu"
            aria-expanded={profileOpen}
            className="w-10 h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--brand-blue)]/15 text-[var(--text-primary)] flex items-center justify-center font-bold text-sm hover:border-[var(--brand-cyan)] transition-colors cursor-pointer overflow-hidden"
          >
            {user.image ? (
              <img
                src={user.image}
                alt={user.name || "Student profile"}
                className="w-full h-full object-cover"
              />
            ) : (
              firstName.charAt(0).toUpperCase()
            )}
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 w-64 max-w-[calc(100vw-2rem)] bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl shadow-xl z-50 p-3 space-y-3">
              <div className="pb-3 border-b border-[var(--border-subtle)] space-y-0.5">
                <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {user.name || "Student"}
                </p>
                {user.email && (
                  <p className="text-xs text-[var(--text-muted)] truncate">{user.email}</p>
                )}
                <p className="text-xs font-medium text-[var(--brand-cyan)] pt-0.5">
                  {user.role || "Student"}
                  {user.college ? ` · ${user.college}` : ""}
                </p>
              </div>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    router.push("/settings");
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                >
                  <Settings size={15} aria-hidden="true" />
                  <span>Account Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-red-500 hover:bg-red-500/10 cursor-pointer"
                >
                  <LogOut size={15} aria-hidden="true" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ONE Clear Primary Action (omit duplicate when empty-state card already shows Explore Catalog) */}
        {activeCourse && (
          <button
            type="button"
            onClick={primaryAction.onClick}
            className="ks-btn-primary hidden sm:inline-flex rounded-xl h-10 px-4 text-sm font-semibold whitespace-nowrap shrink-0"
          >
            <span>{primaryAction.label}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  );
}
