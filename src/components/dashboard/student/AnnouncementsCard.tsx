"use client";

import React from "react";
import { Bell } from "lucide-react";
import type { NotificationItem } from "./types";

interface AnnouncementsCardProps {
  notifications: NotificationItem[];
  unreadCount: number;
  onMarkRead: (id: string) => void;
}

export function AnnouncementsCard({
  notifications,
  unreadCount,
  onMarkRead,
}: AnnouncementsCardProps) {
  const visible = notifications.slice(0, 4);

  return (
    <section
      aria-labelledby="announcements-heading"
      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-3"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="announcements-heading"
          className="text-base font-bold text-[var(--text-primary)]"
        >
          Announcements &amp; Updates
        </h2>
        {unreadCount > 0 && (
          <span className="text-xs font-semibold text-[var(--brand-cyan)]">
            {unreadCount} unread
          </span>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="py-4 flex items-center gap-2.5 text-sm text-[var(--text-muted)]">
          <Bell size={16} aria-hidden="true" className="shrink-0" />
          <span>No announcements right now.</span>
        </div>
      ) : (
        <ul className="space-y-2">
          {visible.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onMarkRead(item.id)}
                className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                  item.read
                    ? "bg-transparent border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
                    : "bg-[var(--brand-blue)]/8 border-[var(--brand-blue)]/25 text-[var(--text-primary)] hover:bg-[var(--brand-blue)]/12"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold truncate">{item.title}</p>
                  {!item.read && (
                    <span className="w-2 h-2 rounded-full bg-[var(--brand-cyan)] shrink-0" />
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed line-clamp-2">
                  {item.message}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
