"use client";

import { useState, useCallback, useRef, useEffect } from "react";

export interface UseDocumentPiPReturn {
  isSupported: boolean;
  isPiPActive: boolean;
  pipWindow: Window | null;
  requestPiPWindow: (options?: { width?: number; height?: number }) => Promise<Window | null>;
  closePiPWindow: () => void;
}

/**
 * Hook for managing Chrome Document Picture-in-Picture (documentPictureInPicture).
 * Allows rendering interactive HTML/React floating widgets outside the browser tab.
 */
export function useDocumentPiP(): UseDocumentPiPReturn {
  const [isPiPActive, setIsPiPActive] = useState(false);
  const pipWindowRef = useRef<Window | null>(null);

  const isSupported =
    typeof window !== "undefined" &&
    "documentPictureInPicture" in window &&
    typeof (window as any).documentPictureInPicture?.requestWindow === "function";

  const closePiPWindow = useCallback(() => {
    if (pipWindowRef.current) {
      try {
        pipWindowRef.current.close();
      } catch (e) {
        console.warn("[DocumentPiP] Error closing window:", e);
      }
      pipWindowRef.current = null;
    }
    setIsPiPActive(false);
  }, []);

  const requestPiPWindow = useCallback(
    async (options?: { width?: number; height?: number }): Promise<Window | null> => {
      if (!isSupported) return null;

      try {
        if (pipWindowRef.current && !pipWindowRef.current.closed) {
          return pipWindowRef.current;
        }

        const width = options?.width || 360;
        const height = options?.height || 500;

        const pipWin = await (window as any).documentPictureInPicture.requestWindow({
          width,
          height,
        });

        // Inherit stylesheets from parent document so Tailwind/fonts work inside PiP window
        try {
          [...document.styleSheets].forEach((styleSheet) => {
            try {
              if (styleSheet.href) {
                const link = pipWin.document.createElement("link");
                link.rel = "stylesheet";
                link.href = styleSheet.href;
                pipWin.document.head.appendChild(link);
              } else if (styleSheet.cssRules) {
                const cssRules = [...styleSheet.cssRules].map((rule) => rule.cssText).join("");
                const style = pipWin.document.createElement("style");
                style.textContent = cssRules;
                pipWin.document.head.appendChild(style);
              }
            } catch {
              if (styleSheet.href) {
                const link = pipWin.document.createElement("link");
                link.rel = "stylesheet";
                link.href = styleSheet.href;
                pipWin.document.head.appendChild(link);
              }
            }
          });
        } catch (e) {
          console.warn("[DocumentPiP] Style copy warning:", e);
        }

        pipWin.document.title = "Codexa AI — Screen Mentor";
        pipWin.document.body.className =
          "bg-[#0E1017] text-white overflow-hidden m-0 p-0 font-sans antialiased select-none";

        // Listen for close/pagehide
        pipWin.addEventListener("pagehide", () => {
          pipWindowRef.current = null;
          setIsPiPActive(false);
        });

        pipWindowRef.current = pipWin;
        setIsPiPActive(true);
        return pipWin;
      } catch (err) {
        console.warn("[DocumentPiP] Failed to open Document Picture-in-Picture window:", err);
        setIsPiPActive(false);
        return null;
      }
    },
    [isSupported]
  );

  useEffect(() => {
    return () => {
      if (pipWindowRef.current) {
        try {
          pipWindowRef.current.close();
        } catch {}
        pipWindowRef.current = null;
      }
    };
  }, []);

  return {
    isSupported,
    isPiPActive,
    pipWindow: pipWindowRef.current,
    requestPiPWindow,
    closePiPWindow,
  };
}
