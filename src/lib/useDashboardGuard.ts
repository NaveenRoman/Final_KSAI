"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { UserRole, normalizeUserRole, getRoleDashboardPath, AuthContextUser } from "@/lib/roles";
import { getCachedAuthMe, getSnapshotAuthMe } from "@/lib/app-client-store";

/**
 * Enforces role-based dashboard access on client components.
 * - Unauthenticated users are redirected immediately to /auth.
 * - Authenticated users with the wrong role are redirected immediately to their verified dashboard.
 * - No access notification popups are shown.
 */
export function useDashboardGuard(allowedRoles: UserRole[]) {
  const router = useRouter();
  const snap = getSnapshotAuthMe();
  const snapNorm = snap ? normalizeUserRole(snap.role) : null;
  const snapAllowed = Boolean(snap && snapNorm && allowedRoles.includes(snapNorm));

  const [currentUser, setCurrentUser] = useState<AuthContextUser | null>(() =>
    snapAllowed && snap && snapNorm
      ? {
          id: snap.id,
          name: snap.name,
          email: snap.email,
          rawRole: snap.role,
          role: snapNorm,
          college: snap.college ?? null,
          department: snap.department ?? null,
          currentYear: snap.currentYear ?? null,
        }
      : null
  );
  const [isAuthorized, setIsAuthorized] = useState(snapAllowed);

  useEffect(() => {
    let active = true;

    async function verifySession() {
      try {
        const { status, user } = await getCachedAuthMe();
        if (status === 401 || !user) {
          router.replace("/auth");
          return;
        }

        const normRole = normalizeUserRole(user.role);

        if (!allowedRoles.includes(normRole)) {
          const destination = getRoleDashboardPath(normRole);
          router.replace(destination);
          return;
        }

        if (active) {
          setCurrentUser({
            id: user.id,
            name: user.name,
            email: user.email,
            rawRole: user.role,
            role: normRole,
            college: user.college ?? null,
            department: user.department ?? null,
            currentYear: user.currentYear ?? null,
          });
          setIsAuthorized(true);
        }
      } catch (err) {
        console.error("Dashboard guard error:", err);
        router.replace("/auth");
      }
    }

    verifySession();

    return () => {
      active = false;
    };
  }, [router]);

  return { isAuthorized, currentUser };
}
