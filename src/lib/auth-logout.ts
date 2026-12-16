"use client";

import { authClient } from "@/lib/auth-client";
import { clearAppClientStore } from "@/lib/app-client-store";

/**
 * Universal client-side logout utility.
 * 1. Clears shared client cache to prevent cross-user leakage.
 * 2. Calls Better Auth client signOut to clear client store and session cache.
 * 3. Informs the server to destroy DB sessions and clear HTTP-only cookies.
 * 4. Purges localStorage and sessionStorage.
 * 5. Uses window.location.replace to redirect to /auth and eliminate back-button re-entry.
 */
export async function handleUserLogout(): Promise<void> {
  clearAppClientStore();
  try {
    await authClient.signOut();
  } catch (clientErr) {
    console.warn("Client signOut notice:", clientErr);
  }

  try {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Logout error:", err);
  }

  if (typeof window !== "undefined") {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {}

    // Force navigation to /auth replacing the current history entry
    window.location.replace("/auth");
  }
}
