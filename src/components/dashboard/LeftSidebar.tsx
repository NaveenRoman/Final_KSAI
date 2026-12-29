"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import {
  LayoutDashboard,
  BookOpen,
  Code2,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Lock,
  Menu,
  ChevronDown,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { handleUserLogout } from "@/lib/auth-logout";
import { MobileNavigationDrawer } from "@/components/navigation/MobileNavigationDrawer";
import {
  getCachedAuthMe,
  getCachedSubscriptionStatus,
  getSnapshotAuthMe,
  getSnapshotSubscription,
  installBfcacheSessionGuard,
} from "@/lib/app-client-store";
import {
  STUDENT_NAV_ITEMS,
  STUDENT_SETTINGS_ITEM,
  STUDENT_SIDEBAR_ROUTES,
  type StudentNavItem,
} from "@/components/dashboard/student-nav-config";

interface LeftSidebarProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  onChange?: (tab: string) => void;
  userProfile?: {
    name?: string;
    role?: string;
    level?: number;
    xp?: number;
    levelProgressXp?: number;
    targetXp?: number;
    image?: string | null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
  };
  isLight?: boolean;
  fullHeight?: boolean;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const SIDEBAR_ROUTES: Record<string, string> = STUDENT_SIDEBAR_ROUTES;

const PRIMARY_ITEMS = STUDENT_NAV_ITEMS.filter((item) => item.group === "primary");
const SECONDARY_ITEMS = STUDENT_NAV_ITEMS.filter((item) => item.group === "secondary");

export function LeftSidebar({
  activeTab = "Dashboard",
  onTabChange,
  onChange,
  userProfile,
  fullHeight = false,
  mobileOpen,
  onMobileClose,
}: LeftSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [secondaryOpen, setSecondaryOpen] = useState(true);
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isMobileDrawerOpen = mobileOpen !== undefined ? mobileOpen : internalMobileOpen;

  const closeMobileDrawer = () => {
    setInternalMobileOpen(false);
    if (onMobileClose) onMobileClose();
  };

  const openMobileDrawer = () => {
    setInternalMobileOpen(true);
  };

  const router = useRouter();
  const pathname = usePathname();
  const snapshotUser = !userProfile ? getSnapshotAuthMe() : null;

  useEffect(() => installBfcacheSessionGuard(), []);

  useEffect(() => {
    const handleToggle = () => setInternalMobileOpen((prev) => !prev);
    const handleClose = () => setInternalMobileOpen(false);

    window.addEventListener("ksai-toggle-mobile-sidebar", handleToggle);
    window.addEventListener("ksai-close-mobile-sidebar", handleClose);

    return () => {
      window.removeEventListener("ksai-toggle-mobile-sidebar", handleToggle);
      window.removeEventListener("ksai-close-mobile-sidebar", handleClose);
    };
  }, []);

  // Auto-close mobile drawer on route change
  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setInternalMobileOpen(false);
  }

  useEffect(() => {
    if (isMobileDrawerOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileDrawerOpen]);

  const [subscription, setSubscription] = useState<{
    hasActiveSubscription: boolean;
    plan: "BASIC" | "PRO" | null;
    isDemoQa?: boolean;
    subscription?: {
      daysRemaining: number;
      endDate: string | null;
      status?: string;
    } | null;
  } | null>(() => getSnapshotSubscription());

  useEffect(() => {
    let active = true;
    getCachedSubscriptionStatus()
      .then((data) => {
        if (active && data) setSubscription(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const [localProfile, setLocalProfile] = useState<{
    name: string;
    role: string;
    level: number;
    xp: number;
    levelProgressXp?: number;
    targetXp: number;
    image?: string | null;
  } | null>(() =>
    snapshotUser
      ? {
          name: snapshotUser.name,
          role: snapshotUser.role,
          level: snapshotUser.level ?? 1,
          xp: snapshotUser.xp ?? 0,
          levelProgressXp: snapshotUser.levelProgressXp ?? snapshotUser.xp ?? 0,
          targetXp: snapshotUser.targetXp ?? 1000,
          image: snapshotUser.image ?? null,
        }
      : null
  );

  useEffect(() => {
    if (userProfile) return;
    let active = true;

    async function loadProfile() {
      try {
        const { status, user } = await getCachedAuthMe();
        if (!active || status !== 200 || !user) return;
        setLocalProfile({
          name: user.name,
          role: user.role,
          level: user.level ?? 1,
          xp: user.xp ?? 0,
          levelProgressXp: user.levelProgressXp ?? user.xp ?? 0,
          targetXp: user.targetXp ?? 1000,
          image: user.image ?? null,
        });
      } catch (err: unknown) {
        if (active) {
          const message = err instanceof Error ? err.message : "Unknown error";
          console.warn("Could not load sidebar profile data:", message);
        }
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [userProfile]);

  const activeProfile = userProfile || localProfile;
  const userRole = activeProfile?.role ?? "Student";
  const isDemoQa = Boolean(subscription?.isDemoQa);
  const isPro = subscription?.plan === "PRO" || userRole === "Admin";
  const isBasic = subscription?.plan === "BASIC";

  const isItemActive = (item: StudentNavItem): boolean => {
    if (pathname) return item.match(pathname);
    return activeTab === item.id || activeTab === item.label;
  };

  const navigateTo = (item: StudentNavItem) => {
    if (typeof onTabChange === "function") {
      try {
        onTabChange(item.id);
      } catch (e) {
        console.warn("onTabChange error:", e);
      }
    }
    if (typeof onChange === "function") {
      try {
        onChange(item.id);
      } catch (e) {
        console.warn("onChange error:", e);
      }
    }
    router.push(item.route);
  };

  const renderNavButton = (item: StudentNavItem) => {
    const Icon = item.icon;
    const isActive = isItemActive(item);
    const isLocked = Boolean(item.proOnly) && !isPro;

    return (
      <button
        key={item.id}
        type="button"
        onMouseEnter={() => router.prefetch(item.route)}
        onFocus={() => router.prefetch(item.route)}
        onClick={() => navigateTo(item)}
        aria-current={isActive ? "page" : undefined}
        title={collapsed ? item.label : undefined}
        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-cyan)] ${
          collapsed ? "justify-center px-2" : ""
        } ${
          isActive
            ? "bg-[var(--brand-blue)]/12 text-[var(--text-primary)] font-semibold border border-[var(--brand-blue)]/30"
            : "text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
        }`}
      >
        <Icon
          size={17}
          aria-hidden="true"
          className={`shrink-0 ${
            isActive ? "text-[var(--brand-cyan)]" : "text-[var(--text-muted)]"
          }`}
        />
        {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
        {!collapsed && isLocked && (
          <span className="ml-auto inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--accent-purple)]/15 text-[var(--accent-purple)] text-[10px] font-semibold border border-[var(--accent-purple)]/25 shrink-0">
            <Lock size={10} aria-hidden="true" /> Pro
          </span>
        )}
      </button>
    );
  };

  const SettingsIcon = STUDENT_SETTINGS_ITEM.icon;
  const settingsActive = isItemActive(STUDENT_SETTINGS_ITEM);

  return (
    <>
      <aside
        aria-label="Student sidebar navigation"
        className={`hidden md:flex flex-col justify-between transition-all duration-200 z-30 border-r shrink-0 bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-primary)] ${
          fullHeight ? "h-[100dvh] sticky top-0 self-start" : "h-[calc(100dvh-4rem)] sticky top-16 self-start"
        } ${collapsed ? "w-16" : "w-60"}`}
      >
        {/* Top Brand + Collapse Control */}
        {fullHeight && (
          <div className="h-16 px-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2 shrink-0">
            {!collapsed ? (
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className="flex items-center gap-2.5 min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-cyan)] rounded-xl"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-cyan-500 p-[1px] overflow-hidden shrink-0">
                  <Image
                    src="/logo.png"
                    alt="KnowledgeStream AI"
                    width={32}
                    height={32}
                    priority
                    className="w-full h-full object-cover rounded-[7px]"
                  />
                </div>
                <span className="font-bold text-sm tracking-tight text-[var(--text-primary)] truncate">
                  Knowledge<span className="text-[var(--brand-cyan)]">Stream</span>
                </span>
              </button>
            ) : (
              <div className="w-full flex justify-center">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-cyan-500 p-[1px] overflow-hidden">
                  <Image
                    src="/logo.png"
                    alt="KnowledgeStream AI"
                    width={32}
                    height={32}
                    priority
                    className="w-full h-full object-cover rounded-[7px]"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Primary & Grouped Secondary Navigation */}
        <nav
          data-lenis-prevent
          aria-label="Workspace sections"
          className="p-2.5 overflow-y-auto flex-1 space-y-5"
        >
          <div className="space-y-1">
            {!collapsed && (
              <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Learning
              </p>
            )}
            {PRIMARY_ITEMS.map(renderNavButton)}
          </div>

          <div className="space-y-1 pt-2 border-t border-[var(--border-subtle)]">
            {!collapsed ? (
              <button
                type="button"
                onClick={() => setSecondaryOpen((prev) => !prev)}
                aria-expanded={secondaryOpen}
                className="w-full flex items-center justify-between px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] hover:text-[var(--text-secondary)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-cyan)] rounded"
              >
                <span>Career &amp; More</span>
                <ChevronDown
                  size={13}
                  aria-hidden="true"
                  className={`transition-transform duration-150 ${secondaryOpen ? "" : "-rotate-90"}`}
                />
              </button>
            ) : null}
            {(collapsed || secondaryOpen) && (
              <div className="space-y-1">{SECONDARY_ITEMS.map(renderNavButton)}</div>
            )}
          </div>
        </nav>

        {/* Footer: Plan chip, Settings, Logout, Collapse */}
        <div className="p-2.5 border-t border-[var(--border-subtle)] space-y-1.5 shrink-0">
          {!collapsed && (
            <div className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-between gap-2 mb-1">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {isDemoQa
                    ? "QA Sandbox (Pro)"
                    : isPro
                    ? "Pro Plan"
                    : isBasic
                    ? `Basic (${subscription?.subscription?.daysRemaining ?? 0}d left)`
                    : "Free Tier"}
                </p>
                {activeProfile && (
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    Level {activeProfile.level ?? 1} &middot; {activeProfile.xp ?? 0} XP
                  </p>
                )}
              </div>
              {!isPro && (
                <button
                  type="button"
                  onClick={() => router.push(isBasic ? "/plans/duration?plan=pro" : "/plans")}
                  className="text-[11px] font-semibold text-[var(--brand-cyan)] hover:underline shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-cyan)] rounded"
                >
                  {isBasic ? "Upgrade" : "Plans"}
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onMouseEnter={() => router.prefetch(STUDENT_SETTINGS_ITEM.route)}
            onClick={() => navigateTo(STUDENT_SETTINGS_ITEM)}
            aria-current={settingsActive ? "page" : undefined}
            title={collapsed ? "Settings" : undefined}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-cyan)] ${
              collapsed ? "justify-center px-2" : ""
            } ${
              settingsActive
                ? "bg-[var(--brand-blue)]/12 text-[var(--text-primary)] font-semibold border border-[var(--brand-blue)]/30"
                : "text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
            }`}
          >
            <SettingsIcon
              size={17}
              aria-hidden="true"
              className={settingsActive ? "text-[var(--brand-cyan)]" : "text-[var(--text-muted)]"}
            />
            {!collapsed && <span>Settings</span>}
          </button>

          <button
            type="button"
            onClick={handleUserLogout}
            title={collapsed ? "Log Out" : undefined}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 ${
              collapsed ? "justify-center px-2" : ""
            }`}
          >
            <LogOut size={17} aria-hidden="true" className="shrink-0" />
            {!collapsed && <span>Log Out</span>}
          </button>

          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-full flex items-center justify-center py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-cyan)]"
          >
            {collapsed ? (
              <ChevronRight size={15} aria-hidden="true" />
            ) : (
              <ChevronLeft size={15} aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Shared Mobile Slide-Over Navigation Drawer (< 768px) */}
      <MobileNavigationDrawer
        isOpen={isMobileDrawerOpen}
        onClose={closeMobileDrawer}
        activeTab={activeTab}
        onTabChange={(tab) => {
          if (typeof onTabChange === "function") onTabChange(tab);
          if (typeof onChange === "function") onChange(tab);
        }}
        userProfile={activeProfile || undefined}
        subscription={subscription}
        isPro={isPro}
      />

      {/* Simplified Mobile Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-secondary)]/95 backdrop-blur-xl border-t border-[var(--border-subtle)] px-2 py-1 pb-safe shadow-lg"
      >
        <div className="flex items-center justify-around h-14 max-w-md mx-auto">
          <button
            type="button"
            onTouchStart={() => router.prefetch("/dashboard")}
            onClick={() => {
              closeMobileDrawer();
              router.push("/dashboard");
            }}
            aria-current={pathname === "/dashboard" || pathname === "/dashboard/student" ? "page" : undefined}
            className={`flex flex-col items-center justify-center flex-1 h-full min-h-[44px] min-w-[44px] transition-colors cursor-pointer ${
              pathname === "/dashboard" || pathname === "/dashboard/student"
                ? "text-[var(--brand-cyan)] font-semibold"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <LayoutDashboard size={19} aria-hidden="true" />
            <span className="text-[11px] mt-0.5">Home</span>
          </button>

          <button
            type="button"
            onTouchStart={() => router.prefetch("/courses")}
            onClick={() => {
              closeMobileDrawer();
              router.push("/courses");
            }}
            aria-current={pathname?.startsWith("/courses") ? "page" : undefined}
            className={`flex flex-col items-center justify-center flex-1 h-full min-h-[44px] min-w-[44px] transition-colors cursor-pointer ${
              pathname?.startsWith("/courses")
                ? "text-[var(--brand-cyan)] font-semibold"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <BookOpen size={19} aria-hidden="true" />
            <span className="text-[11px] mt-0.5">Courses</span>
          </button>

          <button
            type="button"
            onTouchStart={() => router.prefetch("/editor")}
            onClick={() => {
              closeMobileDrawer();
              router.push("/editor");
            }}
            aria-current={pathname?.startsWith("/editor") ? "page" : undefined}
            className={`flex flex-col items-center justify-center flex-1 h-full min-h-[44px] min-w-[44px] transition-colors cursor-pointer ${
              pathname?.startsWith("/editor")
                ? "text-[var(--brand-cyan)] font-semibold"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Code2 size={19} aria-hidden="true" />
            <span className="text-[11px] mt-0.5">Editor</span>
          </button>

          <button
            type="button"
            onClick={() => (isMobileDrawerOpen ? closeMobileDrawer() : openMobileDrawer())}
            aria-expanded={isMobileDrawerOpen}
            className={`flex flex-col items-center justify-center flex-1 h-full min-h-[44px] min-w-[44px] transition-colors cursor-pointer ${
              isMobileDrawerOpen
                ? "text-[var(--brand-cyan)] font-semibold"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            }`}
          >
            <Menu size={19} aria-hidden="true" />
            <span className="text-[11px] mt-0.5">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
