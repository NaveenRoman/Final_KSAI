"use client";

import { useEffect, useRef } from "react";

import "xterm/css/xterm.css";

export default function XTermInstance() {
  const terminalRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let terminal: import("xterm").Terminal | null = null;
    let resizeHandler: (() => void) | null = null;

    async function initializeTerminal() {
      if (!terminalRef.current) {
        return;
      }

      const [{ Terminal }, { FitAddon }] = await Promise.all([
        import("xterm"),
        import("xterm-addon-fit"),
      ]);

      if (cancelled || !terminalRef.current) {
        return;
      }

      terminal = new Terminal({
        cursorBlink: true,
        fontSize: 14,
        rows: 20,
        theme: {
          background: "#FFFFFF",
          foreground: "#111827",
          cursor: "#2563EB",
          selectionBackground: "#BFDBFE",
        },
      });

      const fitAddon = new FitAddon();
      terminal.loadAddon(fitAddon);
      terminal.open(terminalRef.current);
      fitAddon.fit();

      terminal.writeln("");
      terminal.writeln("KnowledgeStream AI Terminal");
      terminal.writeln("--------------------------------");
      terminal.write("$ ");

      resizeHandler = () => {
        try {
          fitAddon.fit();
        } catch {}
      };

      window.addEventListener("resize", resizeHandler);
    }

    void initializeTerminal();

    return () => {
      cancelled = true;
      if (resizeHandler) {
        window.removeEventListener("resize", resizeHandler);
        resizeHandler = null;
      }
      if (terminal) {
        try {
          terminal.dispose();
        } catch {}
        terminal = null;
      }
    };
  }, []);

  return (
    <div
      ref={terminalRef}
      className="h-full w-full"
    />
  );
}
