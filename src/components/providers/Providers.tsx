"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { installPerfObservers, recordRouteTiming, sanitizePerfRoute } from "@/lib/perf-monitor";

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  const pathname = usePathname() || "/";
  const pathnameRef = useRef(pathname);
  const lastNavTimeRef = useRef<number>(0);
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (prevPathRef.current !== pathname && typeof performance !== "undefined") {
      const now = performance.now();
      const delta = now - lastNavTimeRef.current;
      // Record reasonable client navigation interval (<= 15s) to exclude idle reads
      if (delta > 0 && delta < 15000) {
        recordRouteTiming(sanitizePerfRoute(pathname), delta);
      }
      lastNavTimeRef.current = now;
      prevPathRef.current = pathname;
    } else if (typeof performance !== "undefined") {
      lastNavTimeRef.current = performance.now();
    }
  }, [pathname]);

  useEffect(() => {
    return installPerfObservers(() => pathnameRef.current);
  }, []);

  return <>{children}</>;
}
