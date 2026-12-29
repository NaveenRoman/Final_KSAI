"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { useRouter, usePathname } from "next/navigation";
import { handleUserLogout } from "@/lib/auth-logout";
import {
  getCachedAuthMe,
  getCachedSubscriptionStatus,
  getSnapshotAuthMe,
  getSnapshotSubscription,
} from "@/lib/app-client-store";
import { Lock, X, LogOut } from "lucide-react";
import {
  STUDENT_NAV_ITEMS,
  STUDENT_SETTINGS_ITEM,
  type StudentNavItem,
} from "@/components/dashboard/student-nav-config";

export interface MobileNavigationDrawerProps {
  isOpen?: boolean;
  onClose?: () => void;
  activeTab?: string;
  onTabChange?: (tab: string) => void;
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
  subscription?: {
    hasActiveSubscription?: boolean;
    plan?: "BASIC" | "PRO" | null;
    isDemoQa?: boolean;
    subscription?: {
      daysRemaining?: number;
      endDate?: string | null;
      status?: string;
    } | null;
  } | null;
  isPro?: boolean;
}

const PRIMARY_ITEMS = STUDENT_NAV_ITEMS.filter((item) => item.group === "primary");
const SECONDARY_ITEMS = STUDENT_NAV_ITEMS.filter((item) => item.group === "secondary");

export function MobileNavigationDrawer({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
  userProfile,
  subscription,
  isPro,
}: MobileNavigationDrawerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const snapshotUser = !userProfile ? getSnapshotAuthMe() : null;

  const [internalOpen, setInternalOpen] = useState(false);
  const isDrawerOpen = isOpen !== undefined ? isOpen : internalOpen;

  const closeDrawer = useCallback(() => {
    setInternalOpen(false);
    if (onClose) onClose();
  }, [onClose]);

  useEffect(() => {
    const handleToggle = () => setInternalOpen((prev) => !prev);
    const handleClose = () => {
      setInternalOpen(false);
      if (onClose) onClose();
    };

    window.addEventListener("ksai-toggle-mobile-sidebar", handleToggle);
    window.addEventListener("ksai-close-mobile-sidebar", handleClose);

    return () => {
      window.removeEventListener("ksai-toggle-mobile-sidebar", handleToggle);
      window.removeEventListener("ksai-close-mobile-sidebar", handleClose);
    };
  }, [onClose]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  useEffect(() => {
    if (!isDrawerOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isDrawerOpen]);

  const [prevPath, setPrevPath] = useState(pathname);
  if (pathname !== prevPath) {
    setPrevPath(pathname);
    setInternalOpen(false);
    if (onClose) onClose();
  }

  const [localSub, setLocalSub] = useState<typeof subscription | null>(() =>
    subscription !== undefined ? subscription : getSnapshotSubscription()
  );
  useEffect(() => {
    if (subscription !== undefined || !isDrawerOpen) return;
    let active = true;
    getCachedSubscriptionStatus()
      .then((data) => {
        if (active && data) setLocalSub(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [subscription, isDrawerOpen]);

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
    if (userProfile || !isDrawerOpen) return;
    let active = true;
    async function loadProfile() {
      try {
        const { status, user } = await getCachedAuthMe();
        if (active && status === 200 && user) {
          setLocalProfile({
            name: user.name,
            role: user.role,
            level: user.level ?? 1,
            xp: user.xp ?? 0,
            levelProgressXp: user.levelProgressXp ?? user.xp ?? 0,
            targetXp: user.targetXp ?? 1000,
            image: user.image ?? null,
          });
        }
      } catch {
        // ignore
      }
    }
    void loadProfile();
    return () => {
      active = false;
    };
  }, [userProfile, isDrawerOpen]);

  const activeProfile = userProfile || localProfile;
  const activeSub = subscription !== undefined ? subscription : localSub;
  const userRole = activeProfile?.role ?? "Student";
  const isDemoQaUser = Boolean(activeSub?.isDemoQa);
  const isProUser = isPro !== undefined ? isPro : activeSub?.plan === "PRO" || userRole === "Admin";
  const isBasicUser = activeSub?.plan === "BASIC";

  if (!isDrawerOpen) return null;

  const isItemActive = (item: StudentNavItem) =>
    pathname ? item.match(pathname) : activeTab === item.id || activeTab === item.label;

  const renderItem = (item: StudentNavItem) => {
    const Icon = item.icon;
    const isActive = isItemActive(item);
    const isLocked = Boolean(item.proOnly) && !isProUser;

    return (
      <button
        key={item.id}
        type="button"
        aria-current={isActive ? "page" : undefined}
        onClick={() => {
          closeDrawer();
          if (onTabChange) onTabChange(item.id);
          router.push(item.route);
        }}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] cursor-pointer text-left ${
          isActive
            ? "bg-[var(--brand-blue)]/12 border border-[var(--brand-blue)]/30 text-[var(--text-primary)] font-semibold"
            : "text-[var(--text-secondary)] border border-transparent hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
        }`}
      >
        <Icon
          size={18}
          aria-hidden="true"
          className={isActive ? "text-[var(--brand-cyan)]" : "text-[var(--text-muted)]"}
        />
        <span className="truncate flex-1">{item.label}</span>
        {isLocked && (
          <span className="ml-auto inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--accent-purple)]/15 text-[var(--accent-purple)] text-[10px] font-semibold border border-[var(--accent-purple)]/25 shrink-0">
            <Lock size={10} aria-hidden="true" /> Pro
          </span>
        )}
      </button>
    );
  };

  const SettingsIcon = STUDENT_SETTINGS_ITEM.icon;

  return (
    <div className="md:hidden fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Menu"
        className="relative w-72 max-w-[85vw] h-full bg-[var(--bg-secondary)] border-r border-[var(--border-subtle)] flex flex-col justify-between text-[var(--text-primary)] z-10 shadow-2xl overflow-hidden pl-safe pt-safe pb-safe"
      >
        {/* Header */}
        <div className="h-16 px-4 border-b border-[var(--border-subtle)] flex items-center justify-between bg-[var(--bg-card)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-cyan-500 p-[1px] overflow-hidden shrink-0">
              <Image
                src="/logo.png"
                alt="KnowledgeStream AI"
                width={32}
                height={32}
                className="w-full h-full object-cover rounded-[7px]"
              />
            </div>
            <span className="font-bold text-sm text-[var(--text-primary)] truncate">
              Knowledge<span className="text-[var(--brand-cyan)]">Stream</span>
            </span>
          </div>

          <button
            type="button"
            onClick={closeDrawer}
            className="w-10 h-10 min-h-[44px] min-w-[44px] rounded-xl text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            aria-label="Close Navigation Menu"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {/* Grouped Navigation */}
        <div className="p-3 overflow-y-auto flex-1 space-y-5">
          <div className="space-y-1">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Learning
            </p>
            {PRIMARY_ITEMS.map(renderItem)}
          </div>

          <div className="space-y-1 pt-3 border-t border-[var(--border-subtle)]">
            <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Career &amp; More
            </p>
            {SECONDARY_ITEMS.map(renderItem)}
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2 shrink-0">
          {activeProfile && (
            <div className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center font-bold text-white text-xs shrink-0">
                  {(activeProfile.name || "S").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 leading-tight">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {activeProfile.name || "Student"}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    {isDemoQaUser
                      ? "QA Sandbox (Pro)"
                      : isProUser
                      ? "Pro Plan"
                      : isBasicUser
                      ? `Basic (${activeSub?.subscription?.daysRemaining ?? 0}d left)`
                      : `Level ${activeProfile.level ?? 1}`}
                  </p>
                </div>
              </div>
              {!isProUser && (
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer();
                    router.push(isBasicUser ? "/plans/duration?plan=pro" : "/plans");
                  }}
                  className="text-xs font-semibold text-[var(--brand-cyan)] shrink-0 cursor-pointer"
                >
                  {isBasicUser ? "Upgrade" : "Plans"}
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              closeDrawer();
              router.push(STUDENT_SETTINGS_ITEM.route);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors min-h-[44px] cursor-pointer"
          >
            <SettingsIcon size={17} aria-hidden="true" className="text-[var(--text-muted)]" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              closeDrawer();
              void handleUserLogout();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-colors min-h-[44px] cursor-pointer"
          >
            <LogOut size={17} aria-hidden="true" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}
