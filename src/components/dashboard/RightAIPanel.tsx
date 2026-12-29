"use client";

import React, { useState, useEffect, useRef } from "react";
import { getCachedAuthMe, getSnapshotAuthMe } from "@/lib/app-client-store";
import {
  Sparkles,
  Bot,
  Send,
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Clock,
  Code2,
  ChevronRight,
  ChevronLeft,
  Flame,
  Zap,
  Target,
  MessageSquare,
  BookOpen,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface RightAIPanelProps {
  isLight?: boolean;
}

type PanelMessage = {
  id: string;
  sender: "user" | "ai" | string;
  text: string;
  time: string;
};

const detectLanguageFromQuestion = (text: string): string => {
  const q = text.toLowerCase();
  if (/\bc\+\+\b|\bcpp\b|\bstd::|\bcout\b|\bcin\b|\bvector</.test(q)) return "C++";
  if (/\bpython\b|\bdef\s+\w+|\bprint\(|\blist comprehension\b|\bpytest\b/.test(q)) return "Python";
  if (/\bjava\b|\bsystem\.out\b|\bpublic class\b|\bspring boot\b|\bjvm\b/.test(q)) return "Java";
  if (/\bin c\b|\bc program\b|\bc language\b|\bprintf\b|\bscanf\b|\bmalloc\b|\bpointer\b/.test(q)) return "C";
  return "Java";
};

const dedupeMessages = (list: PanelMessage[]): PanelMessage[] => {
  const seen = new Set<string>();
  const out: PanelMessage[] = [];
  for (const item of list) {
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out.slice(-60);
};

const getStorageKey = (uid: string) => `ksai_right_ai_chat_v1_${uid}`;

const renderMessageContent = (text: string) => {
  const segments = text.split(/(```[\w+\-#]*\r?\n[\s\S]*?```)/g);
  return segments.map((seg, idx) => {
    const codeMatch = seg.match(/^```([\w+\-#]*)\r?\n([\s\S]*?)```$/);
    if (codeMatch) {
      const lang = codeMatch[1] || "code";
      const codeBody = codeMatch[2].replace(/\s+$/, "");
      return (
        <div
          key={`code-${idx}`}
          className="my-1.5 rounded-lg overflow-hidden border border-[var(--border-subtle)] bg-[#0B1120] text-slate-100"
        >
          <div className="px-2 py-1 text-[9px] font-mono uppercase tracking-wider text-cyan-300 bg-slate-900 border-b border-white/10">
            {lang}
          </div>
          <pre className="p-2 overflow-x-auto text-[11px] font-mono leading-relaxed">
            <code>{codeBody}</code>
          </pre>
        </div>
      );
    }
    return (
      <span key={`txt-${idx}`} className="whitespace-pre-wrap break-words">
        {seg}
      </span>
    );
  });
};

export function RightAIPanel(_props: RightAIPanelProps) {
  const [isOpen, setIsOpen] = useState(true);

  const [authUser, setAuthUser] = useState<{ id?: string; name?: string } | null>(() =>
    getSnapshotAuthMe()
  );
  useEffect(() => {
    let active = true;
    getCachedAuthMe().then(({ status, user }) => {
      if (!active) return;
      if (status === 200 && user) {
        setAuthUser(user);
      } else if (status === 401 || !user) {
        setAuthUser(null);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  const userName = authUser?.name;
  const firstName = userName && userName.trim() ? userName.trim().split(" ")[0] : "";

  const [initialSeconds, setInitialSeconds] = useState(1500);
  const [timerSeconds, setTimerSeconds] = useState(1500);
  const [timerActive, setTimerActive] = useState(false);
  const [customInputMins, setCustomInputMins] = useState("25");
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const chatInFlightRef = useRef(false);
  const chatAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      chatAbortRef.current?.abort();
    };
  }, []);

  const setCustomMinutes = (mins: number) => {
    const validMins = Math.max(1, Math.min(360, mins || 1));
    const totalSec = validMins * 60;
    setInitialSeconds(totalSec);
    setTimerSeconds(totalSec);
    setCustomInputMins(validMins.toString());
    setTimerActive(false);
  };

  const handleCustomInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomInputMins(val);
    const num = parseInt(val, 10);
    if (!isNaN(num) && num > 0 && num <= 360) {
      const totalSec = num * 60;
      setInitialSeconds(totalSec);
      setTimerSeconds(totalSec);
      setTimerActive(false);
    }
  };

  const adjustMinutes = (delta: number) => {
    const currentMins = Math.round(initialSeconds / 60);
    setCustomMinutes(currentMins + delta);
  };

  const createInitialMessage = (name?: string) => ({
    id: "initial-welcome",
    sender: "ai",
    text: `Hello ${name ? name : "there"}! I'm KnowledgeStream AI Copilot. How can I help you with your courses, concepts, or code today?`,
    time: "Just now",
  });

  const [messages, setMessages] = useState<PanelMessage[]>([createInitialMessage(firstName)]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  const currentUserId = authUser?.id || "anonymous";
  const prevUserIdRef = useRef<string | null>(null);
  const hydratedUserIdRef = useRef<string | null>(null);
  const msgSeqRef = useRef<number>(0);

  useEffect(() => {
    const loadForUser = (uid: string): PanelMessage[] | null => {
      if (typeof window === "undefined" || uid === "anonymous") return null;
      try {
        const raw = window.localStorage.getItem(getStorageKey(uid));
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return dedupeMessages(parsed);
        }
      } catch {
        return null;
      }
      return null;
    };

    if (prevUserIdRef.current !== currentUserId) {
      // Immediately clear previous account's messages before restoring the new account's history
      const restored = loadForUser(currentUserId);
      if (restored && restored.length > 0) {
        setMessages(restored);
      } else {
        setMessages([createInitialMessage(firstName)]);
      }
      hydratedUserIdRef.current = currentUserId;
    } else if (firstName && prevUserIdRef.current === currentUserId) {
      setMessages((prev) => {
        if (prev.length === 1 && prev[0].id === "initial-welcome") {
          return [createInitialMessage(firstName)];
        }
        return prev;
      });
    }
    prevUserIdRef.current = currentUserId;
  }, [currentUserId, firstName]);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      currentUserId === "anonymous" ||
      hydratedUserIdRef.current !== currentUserId
    ) {
      return;
    }
    try {
      window.localStorage.setItem(getStorageKey(currentUserId), JSON.stringify(dedupeMessages(messages)));
    } catch {
      // Ignore storage quota errors safely
    }
  }, [messages, currentUserId]);

  const [tasks, setTasks] = useState([
    { id: "1", label: "Complete System Design Chapter 4", done: false, icon: BookOpen },
    { id: "2", label: "Solve 1 SQL Indexing Challenge", done: true, icon: Code2 },
    { id: "3", label: "Generate AI Practice Quiz", done: false, icon: Zap },
  ]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  useEffect(() => {
    if (!timerActive) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timerActive]);

  const handleSend = async (userText: string) => {
    if (!userText.trim() || chatInFlightRef.current) return;
    chatInFlightRef.current = true;
    chatAbortRef.current?.abort();
    const controller = new AbortController();
    chatAbortRef.current = controller;

    msgSeqRef.current += 1;
    const nowId = `msg-${msgSeqRef.current}-${userText.length}`;
    const userMsg: PanelMessage = {
      id: `u-${nowId}`,
      sender: "user",
      text: userText,
      time: "Now",
    };

    const historyPayload = messages
      .filter((m) => m.id !== "initial-welcome")
      .slice(-10)
      .map((m) => ({
        role: m.sender === "user" ? "user" : "assistant",
        content: m.text,
      }));

    const detectedLanguage = detectLanguageFromQuestion(userText);

    setMessages((prev) => dedupeMessages([...prev, userMsg]));
    setInput("");
    setIsTyping(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          question: userText,
          message: userText,
          language: detectedLanguage,
          learningLevel: "intermediate",
          history: historyPayload,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const responseText =
          data?.response ||
          data?.data?.response ||
          "";

        if (!responseText) {
          throw new Error("Empty response");
        }

        setMessages((prev) =>
          dedupeMessages([
            ...prev,
            {
              id: `a-${nowId}`,
              sender: "ai",
              text: responseText,
              time: "Just now",
            },
          ])
        );
      } else {
        throw new Error(`Server error ${res.status}`);
      }
    } catch {
      if (controller.signal.aborted) return;
      setMessages((prev) =>
        dedupeMessages([
          ...prev,
          {
            id: `e-${nowId}`,
            sender: "ai",
            text: "Sorry, I couldn't reach the AI assistant right now. Please try asking again in a moment.",
            time: "Just now",
          },
        ])
      );
    } finally {
      chatInFlightRef.current = false;
      setIsTyping(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const toggleTask = (id: string) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const progressPercent = Math.min(
    100,
    Math.max(0, ((initialSeconds - timerSeconds) / initialSeconds) * 100)
  );

  if (!isOpen) {
    return (
      <aside className="w-12 h-[100dvh] border-l border-[var(--border-subtle)] bg-[var(--bg-secondary)] py-4 flex-col items-center sticky top-0 right-0 z-30 hidden xl:flex select-none">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Expand AI Copilot"
          className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[var(--brand-blue)] to-[var(--brand-cyan)] hover:opacity-90 text-white flex items-center justify-center transition-all shadow-xs cursor-pointer"
          title="Expand AI Copilot"
        >
          <ChevronLeft size={16} aria-hidden="true" />
        </button>
      </aside>
    );
  }

  return (
    <aside
      aria-label="KnowledgeStream AI Copilot"
      className="w-80 h-[100dvh] border-l border-[var(--border-subtle)] bg-[var(--bg-secondary)] p-3.5 flex-col sticky top-0 right-0 z-30 hidden xl:flex select-none font-sans overflow-hidden text-[var(--text-primary)] shrink-0"
    >
      {/* Top Copilot Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)] shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white shrink-0">
            <Bot size={17} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-xs text-[var(--text-primary)] truncate">
              KnowledgeStream AI
            </h3>
            <p className="text-[10px] font-medium text-[var(--text-muted)]">Learning Copilot</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/12 px-2 py-0.5 rounded-full border border-emerald-500/25 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Online
          </span>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Collapse AI Copilot"
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 rounded-lg hover:bg-[var(--bg-card)] transition-colors cursor-pointer"
            title="Collapse Sidebar"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Content Area: Pomodoro + Goals + Chat */}
      <div className="flex-1 min-h-0 flex flex-col gap-3 py-3 overflow-hidden">
        {/* Focus Pomodoro Widget */}
        <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-3 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-1.5">
              <Clock size={13} className="text-[var(--brand-cyan)]" aria-hidden="true" /> Focus Timer
            </span>
            <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/12 px-2 py-0.5 rounded-full border border-amber-500/25 flex items-center gap-1">
              <Flame size={10} className="fill-amber-400 text-amber-400" aria-hidden="true" />{" "}
              {Math.round(initialSeconds / 60)}m
            </span>
          </div>

          <div className="flex items-center justify-between gap-1 bg-[var(--bg-secondary)] p-0.5 rounded-xl border border-[var(--border-subtle)] text-[10px] font-semibold">
            {[15, 25, 45, 60, 90].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => setCustomMinutes(mins)}
                disabled={timerActive}
                className={`flex-1 py-1 rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
                  initialSeconds === mins * 60
                    ? "bg-[var(--brand-blue)] text-white font-bold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                }`}
              >
                {mins}m
              </button>
            ))}
          </div>

          <div className="bg-[var(--bg-secondary)] rounded-xl border border-[var(--border-subtle)] p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--text-muted)]">
              <span>Custom:</span>
              <div className="flex items-center gap-1">
                {[-5, -1, 1, 5].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => adjustMinutes(delta)}
                    disabled={
                      timerActive ||
                      (delta < 0
                        ? Math.round(initialSeconds / 60) <= Math.abs(delta)
                        : Math.round(initialSeconds / 60) > 360 - delta)
                    }
                    className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] text-[var(--text-secondary)] font-bold text-[10px] disabled:opacity-40 cursor-pointer"
                  >
                    {delta > 0 ? `+${delta}m` : `${delta}m`}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-1 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-lg px-1.5 py-0.5">
                <input
                  type="number"
                  min="1"
                  max="360"
                  value={customInputMins}
                  onChange={handleCustomInputChange}
                  disabled={timerActive}
                  aria-label="Custom focus minutes"
                  className="w-9 text-center font-bold text-xs text-[var(--brand-cyan)] bg-transparent focus:outline-none disabled:opacity-50"
                />
                <span className="text-[10px] font-semibold text-[var(--text-muted)] uppercase">
                  min
                </span>
              </div>

              <div className="text-xl font-bold font-mono text-[var(--text-primary)] tracking-tight tabular-nums">
                {formatTimer(timerSeconds)}
              </div>
            </div>

            <div className="w-full bg-[var(--bg-elevated)] rounded-full h-1 overflow-hidden">
              <div
                className="bg-gradient-to-r from-[var(--brand-blue)] to-[var(--brand-cyan)] h-full transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTimerActive(!timerActive)}
              className={`flex-1 py-1.5 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                timerActive
                  ? "bg-amber-600 hover:bg-amber-500"
                  : "bg-[var(--brand-blue)] hover:opacity-90"
              }`}
            >
              {timerActive ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
              {timerActive ? "Pause" : `Start ${Math.round(initialSeconds / 60)}m Focus`}
            </button>

            <button
              type="button"
              onClick={() => {
                setTimerActive(false);
                setTimerSeconds(initialSeconds);
              }}
              aria-label="Reset focus timer"
              className="p-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
              title="Reset Session"
            >
              <RotateCcw size={13} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Recommended Goals */}
        <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-3 space-y-2 shrink-0">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-1.5">
              <Target size={13} className="text-[var(--brand-cyan)]" aria-hidden="true" /> Study Checklist
            </span>
            <span className="text-[10px] font-semibold text-[var(--text-muted)]">
              {tasks.filter((t) => t.done).length}/{tasks.length} Done
            </span>
          </div>

          <div className="space-y-1.5">
            {tasks.map((task) => {
              const IconComponent = task.icon;
              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  className={`w-full p-2 rounded-xl border text-left text-xs flex items-center justify-between cursor-pointer transition-colors ${
                    task.done
                      ? "bg-emerald-500/10 border-emerald-500/25 text-[var(--text-muted)] line-through"
                      : "bg-[var(--bg-secondary)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--brand-cyan)]/40 font-medium"
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0 pr-1">
                    <IconComponent
                      size={13}
                      aria-hidden="true"
                      className={task.done ? "text-emerald-400 shrink-0" : "text-[var(--brand-cyan)] shrink-0"}
                    />
                    <span className="truncate text-[11px]">{task.label}</span>
                  </span>
                  <CheckCircle2
                    size={14}
                    aria-hidden="true"
                    className={
                      task.done ? "text-emerald-400 shrink-0" : "text-[var(--text-muted)]/50 shrink-0"
                    }
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Chat Stream */}
        <div className="flex-1 min-h-0 flex flex-col space-y-2 pt-1">
          <div className="flex items-center justify-between text-[11px] font-bold text-[var(--text-primary)] uppercase tracking-wider shrink-0">
            <span className="flex items-center gap-1.5">
              <MessageSquare size={13} className="text-[var(--brand-cyan)]" aria-hidden="true" />
              KnowledgeStream Chat
            </span>
            <Sparkles size={12} className="text-amber-400" aria-hidden="true" />
          </div>

          <div className="flex flex-wrap gap-1.5 shrink-0">
            {[
              { label: "Best course?", query: "Which course is best for developer jobs?" },
              { label: "Java features", query: "What features does Java Full Stack offer?" },
              { label: "Certificates", query: "How to earn Skill Passport Certificate?" },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleSend(chip.query)}
                className="px-2 py-1 rounded-lg bg-[var(--brand-blue)]/12 border border-[var(--brand-blue)]/25 text-[var(--brand-cyan)] text-[10px] font-semibold hover:bg-[var(--brand-blue)]/20 transition-colors cursor-pointer"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
            <AnimatePresence>
              {messages.map((m) => (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-2.5 rounded-2xl text-xs leading-relaxed border ${
                    m.sender === "user"
                      ? "bg-[var(--brand-blue)]/15 border-[var(--brand-blue)]/30 ml-4"
                      : "bg-[var(--bg-card)] border-[var(--border-subtle)] mr-2"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] mb-1">
                    <span
                      className={`font-bold uppercase tracking-wider ${
                        m.sender === "user" ? "text-[var(--brand-cyan)]" : "text-[var(--text-muted)]"
                      }`}
                    >
                      {m.sender === "user" ? "You" : "KnowledgeStream AI"}
                    </span>
                    <span className="text-[var(--text-muted)]">{m.time}</span>
                  </div>
                  <div className="text-xs text-[var(--text-primary)] leading-relaxed">
                    {renderMessageContent(m.text)}
                  </div>
                </motion.div>
              ))}

              {isTyping && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="p-2.5 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-xl text-[11px] text-[var(--text-muted)] flex items-center gap-2"
                >
                  <Bot size={13} className="text-[var(--brand-cyan)]" aria-hidden="true" />
                  KnowledgeStream AI is thinking...
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={chatBottomRef} />
          </div>
        </div>
      </div>

      {/* Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend(input);
        }}
        className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center gap-1.5 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask KnowledgeStream AI..."
          aria-label="Ask KnowledgeStream AI"
          className="flex-1 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] text-xs font-medium focus:outline-none focus:border-[var(--brand-cyan)] transition-colors"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="p-2 rounded-xl bg-[var(--brand-blue)] hover:opacity-90 text-white transition-opacity cursor-pointer shrink-0"
          title="Send Message"
        >
          <Send size={14} aria-hidden="true" />
        </button>
      </form>
    </aside>
  );
}
