"use client";

import React, {
  useState,
  useEffect,
  useRef
} from "react";
import LiveTeacher, {
  LiveTeacherHandle,
} from "@/components/learning/LiveTeacher";

import { useParams, useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { renderMarkdown } from "@/lib/markdown";
import {
  DEFAULT_CHAPTER_SECTIONS,
  extractClientChapterTopics as extractChapterTopics,
} from "@/lib/progression-sections";
import {
  extractLessonTitles as parseLessonTitles,
  getFirstUncompletedLesson,
  isLessonUnlocked,
} from "@/lib/curriculum-parser";
import { CourseSwitcher } from "@/components/courses/CourseSwitcher";
import { VisionAttachment } from "@/components/learning/VisionAttachment";


import {
  AlertCircle,
  Award,
  Clock,
  ArrowLeft,
  GraduationCap,
  Sparkles,
  BookOpen,
  HelpCircle,
  CheckCircle2,
  Lock,
  Unlock,
  Bot,
  FileText,
  MessageSquare,
  Send,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Code2,
} from "lucide-react";
import { CheckpointEvaluation, parseCheckpointEvaluation } from "@/types/teaching-types";
import { ChapterLearningAnalysis } from "@/lib/adaptive/types";
import { LockedChapterCard } from "@/components/learning/LockedChapterCard";
import { ChapterRecapModal } from "@/components/learning/ChapterRecapModal";

interface ChapterItem {
  id: string;
  title: string;
  orderNumber: number;
}

interface ProgressItem {
  chapterId: string;
  isCompleted: boolean;
  quizScore: number;
}

type LearningStatus =
  | "NOT_STARTED"
  | "LEARNING"
  | "PRACTICED"
  | "NEEDS_REVIEW"
  | "MASTERED";

interface LessonProgress {
  lesson: string;
  status: LearningStatus;
  score: number;
  attempts: number;
  questionsAsked: number;
  correctAnswers: number;
}

interface QuizQuestion {
  id: number;
  question: string;
  options: string[];
}

function getChapterSections(slug: string, orderNum: number, markdownContent?: string): string[] {
  const norm = (slug || "c").toLowerCase().trim();
  const predefined = DEFAULT_CHAPTER_SECTIONS[norm]?.[orderNum];
  if (predefined && predefined.length > 0) {
    return [...predefined, "Quiz Assessment"];
  }
  const extracted = extractChapterTopics(norm, orderNum, markdownContent);
  return [...extracted, "Quiz Assessment"];
}


function stripMarkdown(md: string): string {
  if (!md) return "";
  return md
    .replace(/[#*`>_\-]/g, "") // strip headers, bold, code, blockquotes, bullets
    .replace(/\[!NOTE\]/gi, "Note:")
    .replace(/\[!TIP\]/gi, "Tip:")
    .replace(/\[!IMPORTANT\]/gi, "Important:")
    .replace(/\[!WARNING\]/gi, "Warning:")
    .replace(/\[!CAUTION\]/gi, "Caution:")
    .replace(/\[.*?\]\(.*?\)/g, "") // strip links
    .replace(/\|.*?\|/g, "") // strip table rows
    .replace(/```[\s\S]*?```/g, "") // strip code blocks
    .replace(/graph (TD|LR)[\s\S]*?/g, "") // strip mermaid graphs
    .replace(/\s+/g, " ") // clean whitespace
    .trim();
}

function extractLessonTitles(content: string, order?: number): string[] {
  return parseLessonTitles(content, order);
}

function findLessonIndex(lessons: string[], current: string | null | undefined): number {
  if (!current || !lessons || lessons.length === 0) return -1;
  const exact = lessons.indexOf(current);
  if (exact !== -1) return exact;

  const normCurrent = current.trim().toLowerCase();
  const caseMatch = lessons.findIndex((l) => l.trim().toLowerCase() === normCurrent);
  if (caseMatch !== -1) return caseMatch;

  const cleanCurrent = current.replace(/^(\d+(\.\d+)*|[a-z]\.)\s*[-:.)]?\s*/i, "").trim().toLowerCase();
  if (cleanCurrent) {
    const cleanMatch = lessons.findIndex((l) => {
      const cl = l.replace(/^(\d+(\.\d+)*|[a-z]\.)\s*[-:.)]?\s*/i, "").trim().toLowerCase();
      return cl === cleanCurrent || cl.includes(cleanCurrent) || cleanCurrent.includes(cl);
    });
    if (cleanMatch !== -1) return cleanMatch;
  }
  return -1;
}

const safeJson = async (res: Response) => {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    try {
      return await res.json();
    } catch {
      return null;
    }
  }
  return null;
};

export default function CourseChapterPage() {
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const lessonContentRef = useRef<HTMLElement | null>(null);
  const liveTeacherRef = useRef<LiveTeacherHandle | null>(null);
  const topicChatMapRef = useRef<Record<string, Array<{ question: string; answer: string }>>>({});

  const router = useRouter();
  const params = useParams();
  const courseSlug = params?.courseSlug ? String(params.courseSlug).toLowerCase() : "c";
  const firstChapterOrder = (courseSlug === "cpp" || courseSlug === "java") ? 1 : 0;
  const chapterIdStr = params?.id ? String(params.id) : String(firstChapterOrder);
  const chapterOrder = parseInt(chapterIdStr, 10);

  const sessionData = useSession();
  const session = (sessionData?.data as any) ?? null;
  const isPending = sessionData?.isPending ?? false;

  const defaultCourseTitle =
    courseSlug === "c"
      ? "C Language Mastery & System Programming"
      : courseSlug === "cpp"
      ? "C++ High Performance System Architecture"
      : courseSlug === "java"
      ? "Java Enterprise Masterclass"
      : "Python AI & Data Structures Architecture";

  // State Variables
  const [user, setUser] = useState<{ name: string; email: string; role: string } | null>(null);
  const [courseTitle, setCourseTitle] = useState(defaultCourseTitle);
  const [courseId, setCourseId] = useState("");
  const [coursePrice, setCoursePrice] = useState(50);
  const [isEnrolled, setIsEnrolled] = useState(true);
  const [buying, setBuying] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  const [currentChapter, setCurrentChapter] = useState<{
    id: string;
    title: string;
    orderNumber: number;
    content: string;
    estimatedTime: string;
    difficulty: string;
  } | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [progresses, setProgresses] = useState<ProgressItem[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);

  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chapter Recap Modal
  const [chapterRecapOpen, setChapterRecapOpen] = useState(false);
  const [chapterRecapDone, setChapterRecapDone] = useState(false);

  // Floating panel tabs state
  const [leftSidebarExpanded, setLeftSidebarExpanded] = useState(true);
  const [rightPanelExpanded, setRightPanelExpanded] = useState(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileAssistantOpen, setMobileAssistantOpen] = useState(false);
  const [expandedSummary, setExpandedSummary] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mime: string;
    fileName: string;
  } | null>(null);
  const [chatMessages, setChatMessages] = useState<
    Array<{ sender: "user" | "ai"; text: string; image?: string; fileName?: string }>
  >([
    {
      sender: "ai",
      text: "Hi! Ask me any questions or doubts about this chapter's notes, or upload a diagram/code screenshot.",
    },
  ]);

  const [chatLoading, setChatLoading] = useState(false);
  const [currentLesson, setCurrentLesson] = useState<string | null>(null);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [lessonProgress, setLessonProgress] = useState<Record<string, LessonProgress>>({});
  const [currentLessonIndex, setCurrentLessonIndex] = useState(0);
  const [autoResumeTopic, setAutoResumeTopic] = useState<string | undefined>(undefined);
  const [chapterAnalysis, setChapterAnalysis] = useState<ChapterLearningAnalysis | null>(null);
  const [shouldAutoChapterRecap, setShouldAutoChapterRecap] = useState(false);
  const [lockedInfo, setLockedInfo] = useState<any>(null);

  const explainLiveTeacherUnit = async (
    content: string,
    title: string,
    learningMemory?: string
  ): Promise<string> => {
    try {
      const response = await fetch(
        "/api/teach",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            course: courseSlug.toUpperCase(),
            chapter: currentChapter?.title || `${courseSlug.toUpperCase()} Chapter`,
            topic: title,
            content,
            learningMemory: learningMemory || "",

            question: `
You are the Live Teacher inside KnowledgeStream AI.

You are teaching one section of a chapter to a student in real time.

CHAPTER:
${currentChapter?.title || `${courseSlug.toUpperCase()} Chapter`}

SECTION:
${title}

SOURCE CONTENT:
${content}

Your job is to thoroughly teach this section step-by-step.

Teaching behavior:
1. Teach the actual content thoroughly and sequentially.
2. If there are numbered items, application domains, architectural features, or code elements, walk through each one in clear student-friendly detail.
3. Explain why each concept matters with practical context.
4. Sound like an engaging, patient teacher sitting beside the student.
5. Do not skip or gloss over items from the source material.
6. Do not ask a question yet. Interactive checkpoints will be handled separately.
`,

          mode: "live-teaching",
          history: [],
        }),
      }
    );

    const data = await safeJson(response);

    if (data?.success) {
      return (
        data.data?.response ||
        data.response ||
        "Let's understand this section step by step."
      );
    }

    return "Let's understand this section step by step. Focus on the core idea first, and then we'll connect it to practical examples.";
  } catch (error) {
    console.error(
      "Live Teacher AI error:",
      error
    );

    return "Let's understand this section step by step. Focus on the highlighted part first, and then we'll connect it to the bigger concept.";
  }
};

const reteachLiveTeacherSection = async (
  content: string,
  title: string,
  adaptiveContext?: string,
  attemptNumber: number = 2,
  previousAnswer?: string
): Promise<string> => {
  try {
    let reteachInstruction = "";
    if (attemptNumber === 2) {
      reteachInstruction = `Explain this concept in simpler language with shorter sentences and a clear everyday real-world analogy. Avoid complex jargon. Connect the analogy directly to the core idea.`;
    } else if (attemptNumber === 3) {
      reteachInstruction = `Explain this concept in very simple terms with a concrete, 2-line practical code example and a step-by-step trace. Make it impossible to misunderstand.`;
    } else {
      reteachInstruction = `Provide the simplest possible direct explanation addressing the specific misunderstanding. Focus directly on: ${adaptiveContext || "the core principle"}. Keep it concise and crystal clear.`;
    }

    if (adaptiveContext) {
      reteachInstruction += `\nStudent context: ${adaptiveContext}`;
    }
    if (previousAnswer) {
      reteachInstruction += `\nStudent's previous answer was: "${previousAnswer}". Gently correct this without shaming.`;
    }

    const response = await fetch("/api/teach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course: courseSlug.toUpperCase(),
        chapter: currentChapter?.title || `${courseSlug} Chapter`,
        topic: title,
        content: content || getLessonContent(),
        question: reteachInstruction,
        mode: "reteach",
        history: [],
      }),
    });

    let data = await safeJson(response);
    if (!response.ok || !data?.success) {
      try {
        const fallbackRes = await fetch("/api/teach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            course: courseSlug.toUpperCase(),
            chapter: currentChapter?.title || `${courseSlug} Chapter`,
            topic: title,
            content: content || getLessonContent(),
            question: reteachInstruction,
            mode: "reteach",
            history: [],
          }),
        });
        const fbData = await safeJson(fallbackRes);
        if (fbData?.success) data = fbData;
      } catch {}
    }

    if (data?.success) {
      return (
        data.data?.response ||
        data.response ||
        `Let's understand ${title} from a fresh, intuitive perspective with a simple analogy.`
      );
    }

    return `Let's break down ${title} using an intuitive real-world analogy and step-by-step thinking.`;
  } catch (error) {
    console.error("Live teacher reteach error:", error);
    return `Let's break down ${title} using an intuitive real-world analogy and step-by-step thinking.`;
  }
};

const evaluateCheckpointAnswer = async (
  question: string,
  answer: string
): Promise<CheckpointEvaluation> => {
  try {
    const adaptiveRes = await fetch("/api/adaptive/evaluate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course: courseSlug,
        chapter: currentChapter?.title || `${courseSlug} Chapter`,
        chapterId: currentChapter?.id || "general",
        topic: currentLesson || currentChapter?.title || `${courseSlug} Lesson`,
        question,
        studentAnswer: answer,
        topicContent: getLessonContent(),
        userEmail,
        recordEvidence: true,
      }),
    });

    if (adaptiveRes.ok) {
      const data = await safeJson(adaptiveRes);
      if (data?.success && data?.evaluation) {
        const ev = data.evaluation;
        return {
          score: ev.score,
          result: ev.correct ? (ev.score >= 90 ? "CORRECT" : "GOOD") : (ev.score >= 50 ? "PARTIAL" : "INCORRECT"),
          appreciation: ev.appreciation,
          whatWasCorrect: ev.whatWasCorrect,
          whatIsMissing: ev.whatIsMissing,
          explanation: ev.explanation,
          example: ev.example || "",
          needsFollowUp: ev.needsFollowUp,
          followUpQuestion: ev.followUpQuestion || "",
          understood: ev.correct,
          feedback: `${ev.appreciation} ${ev.whatWasCorrect ? `What you got right: ${ev.whatWasCorrect} ` : ""}${ev.whatIsMissing ? `What needs attention: ${ev.whatIsMissing}` : ""}`.trim(),
          misconceptions: ev.misconceptions || [],
          missingConcepts: ev.missingConcepts || [],
          reason: ev.reason,
          understandingLevel: ev.understandingLevel,
          recommendedDifficulty: ev.recommendedDifficulty,
        };
      }
    }
  } catch (err) {
    console.warn("Adaptive evaluate route notice, falling back to teach engine:", err);
  }

  try {
    const response = await fetch("/api/teach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course: courseSlug.toUpperCase(),
        chapter: currentChapter?.title || `${courseSlug} Chapter`,
        topic: currentLesson || currentChapter?.title || `${courseSlug} Lesson`,
        content: getLessonContent(),
        question: `
QUESTION:
${question}

STUDENT ANSWER:
${answer}
`,
        mode: "evaluate",
        history: [],
      }),
    });

    let data = await safeJson(response);
    if (!response.ok || !data?.success) {
      try {
        const fallbackRes = await fetch("/api/teach", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            course: courseSlug.toUpperCase(),
            chapter: currentChapter?.title || `${courseSlug} Chapter`,
            topic: currentLesson || currentChapter?.title || `${courseSlug} Lesson`,
            content: getLessonContent(),
            question: `
QUESTION:
${question}

STUDENT ANSWER:
${answer}
`,
            mode: "evaluate",
            history: [],
          }),
        });
        const fbData = await safeJson(fallbackRes);
        if (fbData?.success) data = fbData;
      } catch {}
    }

    const rawText = data?.data?.response || data?.response || "";
    return parseCheckpointEvaluation(rawText, question, answer);
  } catch (error) {
    console.error("Checkpoint evaluation error:", error);
    return parseCheckpointEvaluation("", question, answer);
  }
};


const generateResumeRecap = async (
  resumeTitle: string
): Promise<{ recap: string; questions: string[] }> => {
  if (!currentChapter) {
    return {
      recap: `Welcome back! You stopped at ${resumeTitle}.`,
      questions: [`What do you remember about ${resumeTitle}?`],
    };
  }

  const completed = getLessons().filter((lesson) =>
    completedLessons.includes(lesson)
  );

  const prompt = `
You are the KnowledgeStream AI Live Teacher.

A student has returned to a C chapter after leaving a previous live teaching session.
Do NOT restart the chapter.
Do NOT teach the resume section yet.

CHAPTER:
${currentChapter.title}

TOPICS THE STUDENT ALREADY COMPLETED:
${completed.length ? completed.join("\\n") : "No fully completed topic was recorded."}

THE STUDENT'S SAVED RESUME POINT:
${resumeTitle}

Create a short return-to-learning checkpoint.

Return ONLY valid JSON in this exact shape:
{
  "recap": "2-4 short sentences summarizing what the student already learned.",
  "questions": [
    "Short question 1",
    "Short question 2"
  ]
}

Rules:
- Ask 2 questions maximum.
- Questions must test previously learned material, not future material.
- Keep the recap concise and student-friendly.
- Do not include markdown fences.
`;

  try {
    const response = await fetch("/api/teach", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        course: courseSlug.toUpperCase(),
        chapter: currentChapter.title,
        topic: resumeTitle,
        content: currentChapter.content,
        question: prompt,
        mode: "resume-check",
        history: [],
      }),
    });

    const data = await safeJson(response);
    const raw = data?.data?.response ?? data?.response ?? "";

    if (!response.ok || !data?.success || !raw) {
      throw new Error(data?.message || "Resume recap generation failed.");
    }

    const cleaned = raw
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let parsed: any = null;
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        parsed = JSON.parse(jsonMatch[0]);
      } catch {
        parsed = null;
      }
    }

    if (parsed && typeof parsed === "object") {
      const recap =
        typeof parsed.recap === "string" && parsed.recap.trim()
          ? parsed.recap.trim()
          : `Welcome back! You were learning ${resumeTitle}.`;
      const questions = Array.isArray(parsed.questions)
        ? parsed.questions.filter((q: unknown): q is string => typeof q === "string" && q.trim().length > 0)
        : [];

      return {
        recap,
        questions:
          questions.length > 0
            ? questions
            : [`What do you remember about ${resumeTitle}?`],
      };
    }

    // If the model or fallback returned plain text, safely use it without crashing
    if (cleaned.length > 15 && !cleaned.startsWith("{")) {
      return {
        recap: cleaned,
        questions: [
          completed.length
            ? `What is one important idea you remember from ${completed[completed.length - 1]}?`
            : `What do you remember about ${resumeTitle}?`,
          `Why is ${resumeTitle} useful?`,
        ],
      };
    }

    return {
      recap: `Welcome back! You were learning ${resumeTitle}.`,
      questions: [`What do you remember about ${resumeTitle}?`],
    };
  } catch (error) {
    console.warn("Resume recap using safe fallback:", error);

    return {
      recap: completed.length
        ? `Welcome back! You previously worked through ${completed.slice(-3).join(", ")}. You stopped at ${resumeTitle}. Let's quickly check what you remember before we continue.`
        : `Welcome back! You stopped at ${resumeTitle}. Let's quickly check what you remember before we continue.`,
      questions: [
        completed.length
          ? `What is one important idea you remember from ${completed[completed.length - 1]}?`
          : `What do you remember about ${resumeTitle}?`,
        `Why is ${completed.length ? completed[completed.length - 1] : resumeTitle} useful?`,
      ],
    };
  }
};

const evaluateResumeAnswer = async (
  question: string,
  answer: string
): Promise<string> => {
  if (!currentChapter) return "Good attempt. Let's continue learning.";

  const response = await fetch("/api/teach", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      course: courseSlug.toUpperCase(),
      chapter: currentChapter.title,
      topic: currentLesson || currentChapter.title,
      content: getLessonContent(),
      question: `
You are evaluating a student's return-to-learning answer.

QUESTION:
${question}

STUDENT ANSWER:
${answer}

Evaluate the answer fairly and briefly.
Start with exactly one of: "Correct", "Almost correct", or "Needs review".
Then give one short reason.
If needed, give one concise correction.
Do not shame the student.
Do not teach the upcoming lesson.
`,
      mode: "resume-answer-evaluation",
      history: [],
    }),
  });

  const data = await safeJson(response);
  if (!response.ok || !data?.success) {
    throw new Error(data?.message || "Answer evaluation failed.");
  }

  return data?.data?.response ?? data?.response ?? "Good attempt. Let's continue learning.";
};

const handleTeachingRequest = async (
  question: string,
  mode: string = "chat",
  imagePayload?: { base64: string; mime: string; fileName: string } | null
) => {
  const activeImage = imagePayload !== undefined ? imagePayload : attachedImage;
  if ((!question.trim() && !activeImage) || chatLoading) return;

  if (!currentChapter) return;

  // Pause Live Teacher while the student is asking a question.
  liveTeacherRef.current?.pause();

  markLessonLearning();

  if (currentLesson) {
    const current =
      lessonProgress[currentLesson];

    const questionsAsked =
      (current?.questionsAsked ?? 0) + 1;

    setLessonProgress((prev) => ({
      ...prev,
      [currentLesson]: {
        ...(prev[currentLesson] || {
          lesson: currentLesson,
          status: "LEARNING",
          score: 0,
          attempts: 0,
          questionsAsked: 0,
          correctAnswers: 0,
        }),
        questionsAsked,
      },
    }));

    void saveLessonProgress(
      currentLesson,
      {
        questionsAsked,
      }
    );
  }

  const promptText = question.trim() || (activeImage ? "Explain this diagram / code screenshot" : "Explain this topic");

  // Show student's message immediately
  setChatMessages((prev) => [
    ...prev,
    {
      sender: "user",
      text: promptText,
      image: activeImage?.base64,
      fileName: activeImage?.fileName,
    },
  ]);

  setChatInput("");
  setAttachedImage(null);
  setChatLoading(true);

  const effectiveMode = activeImage ? "vision" : mode;

  try {
    const response = await fetch(
      "/api/teach",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          course: courseSlug.toUpperCase(),
          chapter: currentChapter.title,
          topic: currentLesson || currentChapter.title,
          content: getLessonContent(),
          question: promptText.trim(),
          mode: effectiveMode,
          image: activeImage?.base64,
          imageMimeType: activeImage?.mime,
          history: chatMessages.slice(-12).map((m) => ({ role: m.sender === "user" ? "user" : "model", content: m.text })),
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.message || "Teaching request failed."
      );
    }

    const aiResponse =
      data.data?.response ??
      data.response ??
      "";

    if (!aiResponse) {
      throw new Error(
        "Codenthra AI returned an empty response."
      );
    }

    // Display AI response
    setChatMessages((prev) => [
      ...prev,
      {
        sender: "ai",
        text: aiResponse,
      },
    ]);

    // Record in Knowledge Graph
    if (userEmail) {
      void fetch("/api/knowledge-graph/evidence", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userEmail,
          course: courseSlug.toLowerCase(),
          chapterId: currentChapter.id,
          topic: currentLesson || currentChapter.title,
          source: activeImage ? "VISION" : "NOTE",
          score: 85,
          summary: promptText,
          visualReference: activeImage?.fileName,
        }),
      }).catch((e) => console.error("Knowledge Graph evidence error:", e));
    }

    // Attach to active topic notes
    const activeLessonKey = currentLesson || currentChapter?.title || "General";
    if (!topicChatMapRef.current[activeLessonKey]) {
      topicChatMapRef.current[activeLessonKey] = [];
    }
    topicChatMapRef.current[activeLessonKey].push({
      question,
      answer: aiResponse,
    });

  } catch (error) {

    console.error(
      "Codenthra AI Teaching Error:",
      error
    );

    const errorMsg =
      error instanceof Error &&
      (error.message.includes("timeout") ||
        error.message.includes("longer than expected") ||
        error.message.includes("AI_TEMPORARILY_UNAVAILABLE"))
        ? "⚠️ Codexa AI took longer than expected to respond. Please try asking your question again."
        : "⚠️ I couldn't reach the teaching service right now. Please check your connection and try again.";

    setChatMessages((prev) => [
      ...prev,
      {
        sender: "ai",
        text: errorMsg,
      },
    ]);

  } finally {
    setChatLoading(false);
  }
};

const initializeLessonProgress = () => {
  const lessons = getLessons();

  setLessonProgress((prev) => {
    const next = { ...prev };

    lessons.forEach((lesson) => {
      if (!next[lesson]) {
        next[lesson] = {
          lesson,
          status: "NOT_STARTED",
          score: 0,
          attempts: 0,
          questionsAsked: 0,
          correctAnswers: 0,
        };
      }
    });

    return next;
  });
};


const getLessons = () => {
  if (currentChapter?.content) {
    const extracted = extractLessonTitles(currentChapter.content, chapterOrder);
    if (extracted.length > 0) {
      return extracted.filter((section) => section !== "Quiz Assessment");
    }
  }
  return getChapterSections(courseSlug, chapterOrder, currentChapter?.content).filter(
    (section) => section !== "Quiz Assessment"
  );
};

const totalLessons = getLessons().length;

const masteredLessons = Object.values(lessonProgress).filter(
  (item) => item.status === "MASTERED"
).length;

const learningPercentage =
  totalLessons > 0
    ? Math.round((masteredLessons / totalLessons) * 100)
    : 0;

const getLessonContent = () => {
  if (!currentChapter?.content) return "";

  const lesson = currentLesson;

  if (!lesson) {
    return currentChapter.content;
  }

  const content = currentChapter.content;

  // Try to find the selected lesson heading in the chapter content.
  const startIndex = content.toLowerCase().indexOf(lesson.toLowerCase());

  if (startIndex === -1) {
    return content;
  }

  const lessons = getLessons();

  const lessonIndex = lessons.indexOf(lesson);

  if (lessonIndex === -1 || lessonIndex === lessons.length - 1) {
    return content.slice(startIndex);
  }

  const nextLesson = lessons[lessonIndex + 1];

  const endIndex = content
    .toLowerCase()
    .indexOf(nextLesson.toLowerCase(), startIndex + lesson.length);

  if (endIndex === -1) {
    return content.slice(startIndex);
  }

  return content.slice(startIndex, endIndex);
};

// =========================================================
// LESSON PROGRESS PERSISTENCE
// =========================================================

const loadLessonProgress = async () => {
  if (!currentChapter?.id || !userEmail) return;

  try {
    const response = await fetch(
      `/api/courses/${courseSlug}/chapters/${currentChapter.id}/lesson-progress?userEmail=${encodeURIComponent(
        userEmail
      )}`
    );

    if (!response.ok) {
      return;
    }

    const data = await safeJson(response);

    if (!data?.success) {
      console.error("Failed to load lesson progress:", data?.error);
      return;
    }

    const progressMap: Record<string, LessonProgress> = {};

    for (const item of data.progress || []) {
      progressMap[item.lesson] = {
        lesson: item.lesson,
        status: item.status as LearningStatus,
        score: item.lastScore ?? 0,
        attempts: item.attempts ?? 0,
        questionsAsked: 0,
        correctAnswers: item.correctAnswers ?? 0,
      };
    }

    setLessonProgress(progressMap);

    const mastered = Object.values(progressMap)
      .filter((item) => item.status === "MASTERED" || item.status === "PRACTICED")
      .map((item) => item.lesson);

    setCompletedLessons(mastered);

    const lessons = getLessons();
    if (lessons.length === 0) return;

    // Resume from the student's last saved unfinished lesson (DB first, then user-scoped localStorage),
    // falling back to the first uncompleted lesson in sequential curriculum order.
    const savedLocalLesson =
      typeof window !== "undefined"
        ? localStorage.getItem(`ksai_last_lesson_${userEmail}_${courseSlug}_${currentChapter.id}`)
        : null;
    const candidateLastLesson = data.lastStudiedLesson || savedLocalLesson;
    const candidateIdx = findLessonIndex(lessons, candidateLastLesson);
    const candidateCanonical = candidateIdx >= 0 ? lessons[candidateIdx] : null;
    const isCandidateUnfinished =
      candidateCanonical !== null && !mastered.includes(candidateCanonical);

    const firstUncompleted = getFirstUncompletedLesson(lessons, mastered);
    const resumeLesson = isCandidateUnfinished
      ? candidateCanonical
      : firstUncompleted || candidateCanonical || lessons[lessons.length - 1] || lessons[0];
    const resumeIdx = findLessonIndex(lessons, resumeLesson);

    if (resumeLesson && resumeIdx >= 0) {
      const canonicalResumeLesson = lessons[resumeIdx];
      setCurrentLesson(canonicalResumeLesson);
      setCurrentLessonIndex(resumeIdx);
    }

    // Call adaptive resume state API to determine genuine last meaningful topic & chapter completion
    try {
      const resumeRes = await fetch("/api/adaptive/resume-state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course: courseSlug,
          chapterId: currentChapter.id,
          chapterTitle: currentChapter.title,
          lessons,
          userEmail,
        }),
      });

      if (resumeRes.ok) {
        const resumeData = await resumeRes.json();
        if (resumeData.success) {
          if (resumeData.chapterAnalysis) {
            setChapterAnalysis(resumeData.chapterAnalysis);
          }

          if (resumeData.shouldChapterRecap) {
            const chapterRecapKey = `ksai_chapter_recap_${userEmail}_${courseSlug}_${currentChapter.id}`;
            const chapterRecapDone = typeof window !== "undefined" && sessionStorage.getItem(chapterRecapKey) === "done";
            if (!chapterRecapDone) {
              setShouldAutoChapterRecap(true);
            }
          } else if (resumeData.shouldQuickRecap && resumeData.lastMeaningfulTopic) {
            const recapTopic = resumeData.lastMeaningfulTopic;
            const recapKey = `ksai_quick_recap_${userEmail}_${courseSlug}_${currentChapter.id}_${recapTopic}`;
            const recapAlreadyDone = typeof window !== "undefined" && sessionStorage.getItem(recapKey) === "done";
            if (!recapAlreadyDone) {
              setAutoResumeTopic(recapTopic);
            }
          }
        }
      }
    } catch (resumeErr) {
      console.warn("Adaptive resume state check notice:", resumeErr);
    }
  } catch (error) {
    console.error("Lesson progress loading error:", error);
  }
};

const saveLessonProgress = async (
  lesson: string,
  updates: Partial<LessonProgress>
) => {
  if (!currentChapter?.id || !userEmail || !lesson) {
    return;
  }

  if (typeof window !== "undefined") {
    localStorage.setItem(`ksai_last_lesson_${userEmail}_${courseSlug}_${currentChapter.id}`, lesson);
  }

  try {
    const current = lessonProgress[lesson];

    const payload = {
      userEmail,
      lesson,
      status: updates.status ?? current?.status ?? "LEARNING",
      attempts: updates.attempts ?? current?.attempts ?? 0,
      correctAnswers: updates.correctAnswers ?? current?.correctAnswers ?? 0,
      totalQuestions: updates.questionsAsked ?? current?.questionsAsked ?? 0,
      lastScore: updates.score ?? current?.score ?? 0,
    };

    // Optimistically update local lesson progress state using functional updater to avoid stale merges
    setLessonProgress((prev) => {
      const existing = prev[lesson];
      return {
        ...prev,
        [lesson]: {
          lesson,
          status: (updates.status ?? existing?.status ?? "LEARNING") as LearningStatus,
          score: updates.score ?? existing?.score ?? 0,
          attempts: updates.attempts ?? existing?.attempts ?? 0,
          questionsAsked: updates.questionsAsked ?? existing?.questionsAsked ?? 0,
          correctAnswers: updates.correctAnswers ?? existing?.correctAnswers ?? 0,
        },
      };
    });

    const response = await fetch(
      `/api/courses/${courseSlug}/chapters/${currentChapter.id}/lesson-progress`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(payload),
      }
    );

    const data = await safeJson(response);

    if (!response.ok || !data?.success) {
      console.error(
        "Failed to save lesson progress:",
        data?.error
      );

      return;
    }

    if (data?.progress) {
      setLessonProgress((prev) => ({
        ...prev,
        [data.progress.lesson]: {
          lesson: data.progress.lesson,
          status: data.progress.status as LearningStatus,
          score: data.progress.lastScore ?? 0,
          attempts: data.progress.attempts ?? 0,
          questionsAsked: data.progress.totalQuestions ?? 0,
          correctAnswers: data.progress.correctAnswers ?? 0,
        },
      }));
      if (data.progress.status === "MASTERED" || data.progress.status === "PRACTICED") {
        setCompletedLessons((prev) =>
          prev.includes(data.progress.lesson) ? prev : [...prev, data.progress.lesson]
        );
      }
    }

    console.log(
      "✅ Lesson progress saved:",
      lesson,
      payload.status
    );
  } catch (error) {
    console.error(
      "Lesson progress save error:",
      error
    );
  }
};

  // Expandable chapters state
  const [expandedChapters, setExpandedChapters] = useState<Record<number, boolean>>({ [chapterOrder]: true });


  // Stop speech / mentor speaking immediately on page unmount or route change
  useEffect(() => {
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
  if (!chatScrollRef.current) return;

  chatScrollRef.current.scrollTo({
    top: chatScrollRef.current.scrollHeight,
    behavior: "smooth",
  });
}, [chatMessages, chatLoading]);


  // Update expanded chapters state on load / chapterOrder changes
  useEffect(() => {
    setExpandedChapters((prev) => ({
      ...prev,
      [chapterOrder]: true,
    }));
  }, [chapterOrder]);

  const toggleChapterExpand = (order: number) => {
    setExpandedChapters((prev) => ({
      ...prev,
      [order]: !prev[order],
    }));
  };

  // Fetch logged in user and page data
  useEffect(() => {
    if (!isPending && session?.user) {
      setUser({
        name: session.user.name ?? "Student",
        email: session.user.email ?? "",
        role: (session.user as any).role ?? "Student",
      });
    }
  }, [session, isPending]);

  // Load notes and quiz details
  const loadPageData = async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Fetch Notes & Metadata
      const chapterRes = await fetch(`/api/courses/${courseSlug}/chapters/${chapterOrder}`);
      if (!chapterRes.ok) {
        let errData: any = null;
        try {
          errData = await safeJson(chapterRes);
        } catch {}

        if (chapterRes.status === 403 || errData?.locked) {
          setLockedInfo(
            errData || {
              locked: true,
              orderNumber: chapterOrder,
              message: `Chapter ${chapterOrder} is locked. Complete Chapter ${chapterOrder - 1} and pass its required assessment to continue.`,
            }
          );
          setLoading(false);
          return;
        }

        setError(errData?.error || "Failed to load chapter contents.");
        setLoading(false);
        return;
      }

      const chapterData = await safeJson(chapterRes);

      if (!chapterData?.success) {
        if (chapterData?.locked) {
          setLockedInfo(chapterData);
          setLoading(false);
          return;
        }
        setError(chapterData?.error || "Failed to load chapter contents.");
        setLoading(false);
        return;
      }

      setLockedInfo(null);

      setCourseTitle(chapterData.courseTitle || defaultCourseTitle);
      setCourseId(chapterData.courseId);
      setCoursePrice(chapterData.coursePrice);
      setIsEnrolled(chapterData.isEnrolled);
      setUserEmail(chapterData.userEmail || "student@gmail.com");
      setCurrentChapter(chapterData.currentChapter);
      setChapters(chapterData.chapters);
      setProgresses(chapterData.progresses);

      // Check recap completion status directly from authoritative chapter response
      if (typeof chapterData.chapterRecapCompleted === "boolean") {
        setChapterRecapDone(chapterData.chapterRecapCompleted);
      } else if (chapterData.requirements?.chapterRecapCompleted) {
        setChapterRecapDone(true);
      }

      // 2. Set Quiz Questions directly from authoritative chapter response (eliminates 1.7s secondary fetch)
      if (Array.isArray(chapterData.quizQuestions) && chapterData.quizQuestions.length > 0) {
        setQuizQuestions(chapterData.quizQuestions);
      } else {
        // Graceful fallback fetch only if not preloaded
        try {
          const quizRes = await fetch(`/api/courses/${courseSlug}/chapters/${chapterOrder}/quiz`);
          if (quizRes.ok) {
            const quizData = await safeJson(quizRes);
            if (quizData?.success) {
              setQuizQuestions(quizData.questions || []);
            }
          }
        } catch (quizErr) {
          console.warn("Quiz load notice:", quizErr);
        }
      }
    } catch (e) {
      console.error(e);
      setError("Network error connecting to learning server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  loadPageData();
}, [chapterOrder]);

useEffect(() => {
  const sections = getLessons();

  initializeLessonProgress();

  if (sections.length > 0 && !currentLesson) {
    setCurrentLesson(sections[0]);
    setCurrentLessonIndex(0);
  }
}, [chapterOrder, currentLesson]);


// Restore saved lesson progress from database
useEffect(() => {
  if (!currentChapter?.id || !userEmail) {
    return;
  }

  loadLessonProgress();
}, [currentChapter?.id, userEmail]);

const markLessonLearning = () => {
  if (!currentLesson) return;

  setLessonProgress((prev) => ({
    ...prev,
    [currentLesson]: {
      ...(prev[currentLesson] || {
        lesson: currentLesson,
        score: 0,
        attempts: 0,
        questionsAsked: 0,
        correctAnswers: 0,
      }),
      status: "LEARNING",
    },
  }));

  void saveLessonProgress(
    currentLesson,
    {
      status: "LEARNING",
    }
  );
};


const markLessonCompleted = () => {
  if (!currentLesson) return;

  setCompletedLessons((prev) => {
    if (prev.includes(currentLesson)) {
      return prev;
    }

    return [...prev, currentLesson];
  });

  setLessonProgress((prev) => ({
    ...prev,

    [currentLesson]: {
      ...(prev[currentLesson] || {
        lesson: currentLesson,
        score: 0,
        attempts: 0,
        questionsAsked: 0,
        correctAnswers: 0,
      }),

      status: "PRACTICED",
    },
  }));

  void saveLessonProgress(
    currentLesson,
    {
      status: "PRACTICED",
    }
  );
};

const getLessonStatus = (
  lesson: string
): LearningStatus => {
  return (
    lessonProgress[lesson]?.status ||
    "NOT_STARTED"
  );
};

const getLessonStatusLabel = (
  lesson: string
): string => {
  const status = getLessonStatus(lesson);

  switch (status) {
    case "LEARNING":
      return "Learning";

    case "PRACTICED":
      return "Practiced";

    case "NEEDS_REVIEW":
      return "Needs Review";

    case "MASTERED":
      return "Mastered";

    default:
      return "Not Started";
  }
};

const markLessonMastered = () => {
  if (!currentLesson) return;

  setLessonProgress((prev) => ({
    ...prev,
    [currentLesson]: {
      ...(prev[currentLesson] || {
        lesson: currentLesson,
        status: "LEARNING",
        score: 0,
        attempts: 0,
        questionsAsked: 0,
        correctAnswers: 0,
      }),
      status: "MASTERED",
      score: 100,
    },
  }));

  setCompletedLessons((prev) => {
    if (prev.includes(currentLesson)) {
      return prev;
    }

    return [...prev, currentLesson];
  });

  void saveLessonProgress(
    currentLesson,
    {
      status: "MASTERED",
      score: 100,
    }
  );
};

const [isMentorSpeaking, setIsMentorSpeaking] =
  useState(false);

const speakMentor = (text: string) => {
  if (
    typeof window === "undefined" ||
    !("speechSynthesis" in window)
  ) {
    return;
  }

  window.speechSynthesis.cancel();

  const cleanText = text
    .replace(/```[\s\S]*?```/g, "code example")
    .replace(/[*#_>`]/g, "")
    .replace(/\n+/g, " ")
    .trim();

  if (!cleanText) return;

  const utterance =
    new SpeechSynthesisUtterance(cleanText);

  utterance.lang = "en-US";
  utterance.rate = 0.95;
  utterance.pitch = 1;
  utterance.volume = 1;

  utterance.onstart = () => {
    setIsMentorSpeaking(true);
  };

  utterance.onend = () => {
    setIsMentorSpeaking(false);
  };

  utterance.onerror = () => {
    setIsMentorSpeaking(false);
  };

  window.speechSynthesis.speak(utterance);
};

const stopMentorSpeaking = () => {
  if (
    typeof window !== "undefined" &&
    "speechSynthesis" in window
  ) {
    window.speechSynthesis.cancel();
  }

  setIsMentorSpeaking(false);
};


const [isListening, setIsListening] =
  useState(false);

const startMentorListening = () => {
  if (typeof window === "undefined") return;

  const SpeechRecognition =
    (window as any).SpeechRecognition ||
    (window as any).webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert(
      "Voice input is not supported in this browser."
    );
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onstart = () => {
    setIsListening(true);
  };

  recognition.onresult = (event: any) => {
    let transcript = "";

    for (
      let i = event.resultIndex;
      i < event.results.length;
      i++
    ) {
      transcript +=
        event.results[i][0].transcript;
    }

    setChatInput(transcript);
  };

  recognition.onerror = () => {
    setIsListening(false);
  };

  recognition.onend = () => {
    setIsListening(false);
  };

  recognition.start();
};

  // Purchase enrollment navigation to shared subscription flow
  const handleBuyCourse = () => {
    const rawClean = (courseSlug || "").toLowerCase().trim();
    const cleanSlug =
      rawClean === "c++" || rawClean === "cpp"
        ? "cpp"
        : rawClean === "c"
        ? "c"
        : rawClean === "java"
        ? "java"
        : "python";
    router.push(`/plans/duration?plan=basic&subject=${cleanSlug}`);
  };

  const handleMarkChapterComplete = async () => {
    setCompleting(true);
    try {
      const res = await fetch(`/api/courses/${courseSlug}/chapters/${chapterOrder}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json();
      if (res.ok && data.success) {
        alert(`🎉 Chapter ${chapterOrder} completed!`);
        router.push(`/courses/${courseSlug}/curriculum`);
      } else {
        alert(data.error || "Failed to mark chapter as complete.");
      }
    } catch (err) {
      console.error(err);
      alert("Network error marking chapter complete.");
    } finally {
      setCompleting(false);
    }
  };

  const isCompleted = !!progresses.find((p) => p.chapterId === currentChapter?.id)?.isCompleted;

  const isChapterUnlockedLocal = (order: number) => {
    const freeLimit = courseSlug === "python" ? 0 : 1;
    if (order <= freeLimit) return true;
    const prevChapter = chapters.find((c) => c.orderNumber === order - 1);
    if (!prevChapter) return false;
    const prevProgress = progresses.find((p) => p.chapterId === prevChapter.id);

    if (order > freeLimit && !isEnrolled) return false;

    return !!prevProgress?.isCompleted;
  };

  const isTopicUnlocked = (secIdx: number, sectionsList: string[]) => {
    if (secIdx === 0) return true;
    for (let i = 0; i < secIdx; i++) {
      const priorSec = sectionsList[i];
      if (!priorSec || priorSec === "Quiz Assessment") continue;
      const priorStatus = lessonProgress[priorSec]?.status;
      if (priorStatus !== "MASTERED" && priorStatus !== "PRACTICED") {
        return false;
      }
    }
    return true;
  };

  const isQuizUnlocked = (sectionsList: string[]) => {
    const topicsOnly = sectionsList.filter((s) => s !== "Quiz Assessment");
    if (topicsOnly.length === 0) return true;
    return topicsOnly.every((s) => {
      const st = lessonProgress[s]?.status;
      return st === "MASTERED" || st === "PRACTICED";
    });
  };

  const renderAssistantContent = (isMobile: boolean = false) => (
    <div className={`w-full h-full flex flex-col ${isMobile ? "p-3 gap-3" : "p-4 gap-4"} overflow-hidden bg-slate-50`}>
      {/* MY LEARNING NOTES */}
      <button
        type="button"
        onClick={() => {
          if (isMobile) setMobileAssistantOpen(false);
          router.push(`/notes?course=${encodeURIComponent(courseSlug)}`);
        }}
        className="w-full text-left bg-white rounded-2xl border border-slate-200 shadow-sm p-4 hover:border-blue-300 hover:shadow-md transition-all group shrink-0 cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 group-hover:bg-blue-100 transition-colors shrink-0">
            <BookOpen size={19} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-extrabold text-slate-800">
              My Learning Notes
            </h3>
            <p className="text-[10px] text-slate-500 mt-0.5">
              Open your notes
            </p>
          </div>
          <ChevronRight
            size={16}
            className="text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all"
          />
        </div>
      </button>

      {/* CODENTHRA AI MENTOR */}
      <div className="flex-1 min-h-0 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Mentor Header */}
        <div className="p-4 border-b border-slate-200 bg-gradient-to-r from-blue-50 to-purple-50 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-blue-100 flex items-center justify-center text-blue-600 shadow-sm">
              <Bot size={19} />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-800">Ask AI</h3>
              <p className="text-[10px] text-slate-500">Ask anything about this lesson</p>
            </div>
          </div>

          {isMentorSpeaking && (
            <div className="px-4 py-2 bg-blue-50 border-b border-blue-100 flex items-center justify-between mt-2 rounded-lg">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-blue-600">
                <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                AI Teacher is speaking...
              </div>
              <button
                type="button"
                onClick={stopMentorSpeaking}
                className="text-[10px] font-bold text-slate-500 hover:text-red-500"
              >
                Stop
              </button>
            </div>
          )}
        </div>

        {/* CODENTHRA AI MENTOR SCROLL AREA */}
        <div
          ref={chatScrollRef}
          className="flex-1 min-h-0 overflow-y-auto custom-scrollbar"
        >
          {/* Teaching Conversation */}
          <div className="p-4 space-y-3">
            {chatMessages.map((message, index) => (
              <div
                key={index}
                className={`flex ${
                  message.sender === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    message.sender === "user"
                      ? "bg-blue-600 text-white rounded-br-md"
                      : "bg-slate-100 text-slate-700 border border-slate-200 rounded-bl-md"
                  }`}
                >
                  {message.image && (
                    <div className="mb-2 rounded-xl overflow-hidden border border-white/20 bg-slate-900 flex items-center justify-center max-h-36">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={message.image}
                        alt="Attached visual"
                        className="max-h-36 w-auto object-contain"
                      />
                    </div>
                  )}
                  {message.text}
                </div>
              </div>
            ))}

            {chatLoading && (
              <div className="flex justify-start">
                <div className="bg-slate-100 border border-slate-200 rounded-2xl rounded-bl-md px-4 py-3 text-sm text-slate-500">
                  AI is thinking...
                </div>
              </div>
            )}
          </div>

          {!chatLoading && (
            <div className="px-4 pb-2">
              <button
                type="button"
                onClick={() => {
                  liveTeacherRef.current?.resume();
                }}
                className="w-full px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-all shadow-xs cursor-pointer"
              >
                ▶ Resume Live Teacher
              </button>
            </div>
          )}

          {/* Learning Actions */}
          <div className="p-4 pt-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">
              How can I help you?
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() =>
                  handleTeachingRequest("Explain this topic in a simple way.", "explain")
                }
                disabled={chatLoading}
                className="w-full text-left px-5 py-4 rounded-xl bg-slate-50 border border-slate-200 hover:bg-blue-50 hover:border-blue-200 transition-all text-sm font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                💡 Explain this topic
              </button>

              <button
                type="button"
                onClick={() =>
                  handleTeachingRequest("Give me a simple example of this topic.", "example")
                }
                disabled={chatLoading}
                className="w-full text-left px-5 py-4 rounded-xl bg-slate-50 border border-slate-200 hover:bg-blue-50 hover:border-blue-200 transition-all text-sm font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                📝 Give me an example
              </button>

              <button
                type="button"
                onClick={() =>
                  handleTeachingRequest(
                    "Show me this concept visually. Use a simple flow, diagram, or structured explanation if appropriate.",
                    "visual"
                  )
                }
                disabled={chatLoading}
                className="w-full text-left px-5 py-4 rounded-xl bg-slate-50 border border-slate-200 hover:bg-blue-50 hover:border-blue-200 transition-all text-sm font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                🎨 Show me visually
              </button>

              <button
                type="button"
                onClick={() =>
                  handleTeachingRequest(
                    "Ask me one question about this topic to check my understanding. Do not give me the answer immediately.",
                    "question"
                  )
                }
                disabled={chatLoading}
                className="w-full text-left px-5 py-4 rounded-xl bg-slate-50 border border-slate-200 hover:bg-blue-50 hover:border-blue-200 transition-all text-sm font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                ❓ Ask me a question
              </button>

              <button
                type="button"
                onClick={() =>
                  handleTeachingRequest(
                    "I'm confused about this topic. Explain it differently using simpler intuition and a small example.",
                    "confused"
                  )
                }
                disabled={chatLoading}
                className="w-full text-left px-5 py-4 rounded-xl bg-slate-50 border border-slate-200 hover:bg-blue-50 hover:border-blue-200 transition-all text-sm font-semibold text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                🤔 I&apos;m confused
              </button>
            </div>

            {/* Current Learning Context */}
            <div className="mt-5 p-3 rounded-xl bg-blue-50 border border-blue-100">
              <div className="flex items-center gap-2 mb-1.5">
                <Sparkles size={13} className="text-blue-600" />
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-700">
                  Currently Learning
                </span>
              </div>

              <p className="text-[11px] font-bold text-slate-700 leading-relaxed">
                {currentLesson || currentChapter?.title || `Chapter ${chapterOrder}`}
              </p>

              {currentLesson && (
                <div className="mt-2 flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      getLessonStatus(currentLesson) === "MASTERED"
                        ? "bg-emerald-500"
                        : getLessonStatus(currentLesson) === "LEARNING"
                        ? "bg-amber-500"
                        : getLessonStatus(currentLesson) === "PRACTICED"
                        ? "bg-blue-500"
                        : getLessonStatus(currentLesson) === "NEEDS_REVIEW"
                        ? "bg-red-500"
                        : "bg-slate-300"
                    }`}
                  />
                  <span className="text-[10px] font-semibold text-slate-500">
                    {getLessonStatusLabel(currentLesson)}
                  </span>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between text-[10px]">
                <span className="text-slate-500">Lesson progress</span>
                <span className="font-bold text-blue-600">
                  {completedLessons.length}/
                  {getChapterSections(courseSlug, chapterOrder, currentChapter?.content).filter(
                    (section) => section !== "Quiz Assessment"
                  ).length}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Ask Mentor */}
        <div className="p-3 border-t border-slate-200 bg-slate-50/50 shrink-0 space-y-2">
          {/* Vision Attachment */}
          <VisionAttachment
            onImageSelected={(b64, mime, fName) =>
              setAttachedImage({ base64: b64, mime, fileName: fName })
            }
            onImageRemoved={() => setAttachedImage(null)}
            currentImage={attachedImage?.base64}
            disabled={chatLoading}
            onQuickPrompt={(prompt) => {
              setChatInput(prompt);
              void handleTeachingRequest(prompt, "vision", attachedImage);
            }}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleTeachingRequest(chatInput, attachedImage ? "vision" : "chat", attachedImage);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                attachedImage
                  ? "Ask about attached diagram / code screenshot..."
                  : "Ask about this lesson..."
              }
              className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/10"
            />

            <button
              type="submit"
              disabled={(!chatInput.trim() && !attachedImage) || chatLoading}
              className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-all shadow-sm shrink-0 disabled:opacity-50 cursor-pointer"
              title="Ask AI"
            >
              <Send size={13} />
            </button>
          </form>

          <p className="text-[9px] text-slate-400 text-center">
            Codenthra AI uses this lesson and visual context.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col selection:bg-cyan-500 selection:text-black overflow-hidden h-screen">
      {/* Custom Top Bar */}
      <header className="w-full border-b border-slate-200 bg-white px-3 sm:px-6 py-2.5 sm:py-4 flex items-center justify-between sticky top-0 z-40 h-14 sm:h-16 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Mobile Chapter Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            title="Open Chapters"
            aria-label="Open Course Chapters"
          >
            <GraduationCap size={18} className="text-blue-600" />
          </button>
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center font-black text-white text-xs sm:text-sm shadow-md shrink-0">
            KS
          </div>
          <div className="min-w-0">
            <span className="text-[9px] sm:text-[10px] text-blue-600 font-mono font-bold tracking-wider block">LEARNING STUDIO</span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-800 truncate block max-w-[140px] xs:max-w-[200px] sm:max-w-none">
              <span className="hidden sm:inline">KnowledgeStream AI &bull; </span>{courseSlug === "cpp" ? "C++" : courseSlug === "java" ? "Java" : courseSlug === "c" ? "C" : "Python"} Course
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          {/* Mobile AI Assistant Drawer Button */}
          <button
            type="button"
            onClick={() => setMobileAssistantOpen(true)}
            className="md:hidden p-2 rounded-xl text-purple-600 hover:bg-purple-50 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
            title="Open AI Mentor & Notes"
            aria-label="Open AI Mentor and Notes"
          >
            <Bot size={18} />
          </button>

          <button
            onClick={() => router.push(`/notes?course=${courseSlug}`)}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-600 hover:bg-blue-500/20 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer min-h-[36px]"
          >
            <BookOpen size={14} />
            <span className="hidden sm:inline">Notes</span>
          </button>

          <CourseSwitcher currentLanguage={courseSlug} currentChapter={chapterOrder} className="hidden xl:inline-flex" />

          <button
            onClick={() => router.push("/dashboard")}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-all flex items-center gap-1 sm:gap-1.5 min-h-[36px]"
          >
            <ArrowLeft size={13} /> <span className="hidden xs:inline">Dashboard</span>
          </button>
        </div>
      </header>

      {/* Mobile Persistent Course Navigation Bar */}
      <nav
        aria-label="Mobile Course Navigation"
        className="md:hidden w-full bg-white/95 backdrop-blur-md border-b border-slate-200/90 px-3 py-2 shrink-0 z-30 shadow-xs pl-safe pr-safe"
      >
        <div className="grid grid-cols-2 gap-2 max-w-md mx-auto">
          {/* Chapters Control */}
          <button
            type="button"
            onClick={() => {
              setMobileAssistantOpen(false);
              setMobileDrawerOpen((prev) => !prev);
            }}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer border ${
              mobileDrawerOpen
                ? "bg-blue-50 border-blue-300 text-blue-700 shadow-xs ring-2 ring-blue-500/20"
                : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
            }`}
            aria-label="Course Chapters"
            aria-expanded={mobileDrawerOpen}
          >
            <GraduationCap
              size={18}
              className={mobileDrawerOpen ? "text-blue-600" : "text-blue-600"}
            />
            <span>Chapters</span>
            <span className="text-[10px] font-mono font-bold text-slate-500 bg-white border border-slate-200/80 px-1.5 py-0.5 rounded-md">
              {chapterOrder}
            </span>
          </button>

          {/* AI Mentor Control */}
          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              setMobileAssistantOpen((prev) => !prev);
            }}
            className={`min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer border ${
              mobileAssistantOpen
                ? "bg-purple-50 border-purple-300 text-purple-700 shadow-xs ring-2 ring-purple-500/20"
                : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700"
            }`}
            aria-label="AI Mentor and Notes"
            aria-expanded={mobileAssistantOpen}
          >
            <Bot
              size={18}
              className={mobileAssistantOpen ? "text-purple-600" : "text-purple-600"}
            />
            <span>AI Mentor</span>
            <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
          </button>
        </div>
      </nav>

      {/* Mobile Chapter Overlay Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <div className="relative w-[85vw] max-w-xs h-full bg-white shadow-2xl flex flex-col z-10 animate-in slide-in-from-left duration-200">
            {/* Drawer Header */}
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <GraduationCap size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800">Course Chapters</h3>
                  <span className="text-[10px] font-mono text-slate-500 font-bold uppercase">{courseSlug.toUpperCase()} Curriculum</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                aria-label="Close chapters drawer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Drawer Chapters List (Scrollable) */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2.5 custom-scrollbar">
              {chapters.map((ch) => {
                const active = ch.orderNumber === chapterOrder;
                const isExpanded = active || !!expandedChapters[ch.orderNumber];
                const pageIcon = <FileText size={15} className={active ? "text-blue-600" : "text-slate-400"} />;

                return (
                  <div key={ch.id} className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        toggleChapterExpand(ch.orderNumber);
                        setMobileDrawerOpen(false);
                        router.push(`/courses/${courseSlug}/chapter/${ch.orderNumber}`);
                      }}
                      className={`w-full p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all min-h-[48px] cursor-pointer ${
                        active
                          ? "bg-blue-50/70 border-blue-200 shadow-xs"
                          : "bg-slate-50/50 hover:bg-slate-100/70 border-slate-200/80"
                      }`}
                    >
                      <div className="shrink-0">{pageIcon}</div>
                      <div className="space-y-0.5 flex-1 min-w-0">
                        <div className="text-[9px] font-bold uppercase tracking-wider font-mono text-blue-600">
                          CHAPTER {ch.orderNumber}
                        </div>
                        <div className={`text-xs font-bold truncate leading-snug ${active ? "text-slate-900" : "text-slate-700"}`}>
                          {ch.title.replace(/^Chapter \d+:\s*/, "").replace(/^Topic \d+:\s*/, "")}
                        </div>
                      </div>
                      {!active && <ChevronDown size={14} className="text-slate-400 shrink-0 ml-auto" />}
                      {active && <ChevronUp size={14} className="text-blue-600 shrink-0 ml-auto" />}
                    </button>

                    {/* Sections list */}
                    {isExpanded && (
                      <div className="pl-6 pr-2 py-1 space-y-2 border-l border-slate-200 ml-4">
                        {getChapterSections(
                          courseSlug,
                          ch.orderNumber,
                          ch.orderNumber === chapterOrder ? currentChapter?.content : undefined
                        ).map((sec, secIdx, arr) => {
                          const isQuiz = sec === "Quiz Assessment";
                          const status = isQuiz ? "NOT_STARTED" : getLessonStatus(sec);
                          const isUnlocked = isQuiz ? isQuizUnlocked(arr) : isTopicUnlocked(secIdx, arr);

                          return (
                            <button
                              key={secIdx}
                              type="button"
                              onClick={() => {
                                if (!isUnlocked) {
                                  if (isQuiz) {
                                    alert("🔒 Complete and master all chapter topics with your AI Teacher before taking the Chapter Assessment Quiz.");
                                  } else {
                                    alert(`🔒 Topic is locked. Please master "${arr[secIdx - 1]}" first.`);
                                  }
                                  return;
                                }
                                setMobileDrawerOpen(false);
                                if (isQuiz) {
                                  router.push(`/courses/${courseSlug}/chapter/${ch.orderNumber}/quiz`);
                                  return;
                                }
                                setCurrentLesson(sec);
                                setCurrentLessonIndex(secIdx);
                              }}
                              className={`w-full text-left text-xs leading-relaxed flex items-center gap-2 py-1.5 px-2 rounded-lg transition-all min-h-[38px] cursor-pointer ${
                                !isUnlocked
                                  ? "opacity-50 cursor-not-allowed text-slate-400"
                                  : isQuiz
                                  ? "text-purple-600 font-bold hover:bg-purple-50"
                                  : currentLesson === sec
                                  ? "text-blue-600 font-bold bg-blue-50/60"
                                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100/60"
                              }`}
                            >
                              {!isUnlocked ? (
                                <Lock size={12} className="text-slate-400 shrink-0" />
                              ) : (
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    status === "MASTERED"
                                      ? "bg-emerald-500"
                                      : status === "PRACTICED"
                                      ? "bg-blue-500"
                                      : status === "LEARNING"
                                      ? "bg-amber-500"
                                      : status === "NEEDS_REVIEW"
                                      ? "bg-red-500"
                                      : "bg-slate-300"
                                  }`}
                                />
                              )}
                              <span className="truncate flex-1">{sec}</span>
                              {!isQuiz && (
                                <span className="text-[9px] font-bold text-slate-400 whitespace-nowrap">
                                  {getLessonStatusLabel(sec)}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Drawer Course Switcher for Mobile */}
            <div className="p-3 border-t border-slate-200 bg-slate-50 shrink-0">
              <span className="text-[10px] font-mono font-bold uppercase text-slate-400 tracking-wider block mb-2">Switch Course Track</span>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: "c", name: "C Language", ch: 0 },
                  { id: "cpp", name: "C++", ch: 1 },
                  { id: "java", name: "Java", ch: 1 },
                  { id: "python", name: "Python", ch: 0 },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setMobileDrawerOpen(false);
                      router.push(`/courses/${c.id}/chapter/${c.ch}`);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold text-center border transition-all cursor-pointer ${
                      courseSlug === c.id
                        ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Assistant Overlay Drawer */}
      {mobileAssistantOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex justify-end">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileAssistantOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <div className="relative w-[92vw] max-w-sm h-full bg-slate-50 shadow-2xl flex flex-col z-10 animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-3.5 border-b border-slate-200 bg-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Bot size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-800">Learning Assistant</h3>
                  <span className="text-[10px] font-mono text-purple-600 font-bold uppercase">AI Mentor &amp; Notes</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileAssistantOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-all min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                aria-label="Close learning assistant drawer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable Assistant Body */}
            <div className="flex-1 min-h-0 overflow-hidden p-3 bg-slate-50 flex flex-col">
              {renderAssistantContent(true)}
            </div>
          </div>
        </div>
      )}

      {/* Main Two-Panel Layout */}
      <div className="flex-1 flex w-full overflow-hidden">

        {/* Left Side: Chapter Navigation Sidebar */}
        <aside data-lenis-prevent className={`hidden md:flex border-r border-slate-200 bg-white overflow-y-auto shrink-0 flex-col custom-scrollbar transition-all duration-300 ${
          leftSidebarExpanded ? "w-80" : "w-14"
        }`}>
          <div className={`p-4 border-b border-slate-200 bg-slate-50/50 flex items-center shrink-0 ${
            leftSidebarExpanded ? "justify-between" : "justify-center"
          }`}>
            {leftSidebarExpanded && (
              <h3 className="text-sm font-black text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <GraduationCap size={16} className="text-blue-600" />
                Course Chapters
              </h3>
            )}
            <button
              onClick={() => setLeftSidebarExpanded(!leftSidebarExpanded)}
              className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200 transition-all"
              title={leftSidebarExpanded ? "Collapse Chapters Sidebar" : "Expand Chapters Sidebar"}
            >
              {leftSidebarExpanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>
          </div>

          <div className={`flex-1 p-3 space-y-2.5 ${!leftSidebarExpanded ? "flex flex-col items-center" : ""}`}>
            {chapters.map((ch) => {
              const active = ch.orderNumber === chapterOrder;
              const isExpanded = active || !!expandedChapters[ch.orderNumber];

              const pageIcon = <FileText size={15} className={active ? "text-blue-600" : "text-slate-400"} />;

              if (!leftSidebarExpanded) {
                return (
                  <button
                    key={ch.id}
                    onClick={() => {
                      router.push(`/courses/${courseSlug}/chapter/${ch.orderNumber}`);
                    }}
                    title={`Chapter ${ch.orderNumber}: ${ch.title}`}
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all ${
                      active
                        ? "bg-blue-50 border-blue-200 text-blue-600 shadow-sm"
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200/60 text-slate-600"
                    }`}
                  >
                    {pageIcon}
                  </button>
                );
              }

              return (
                <div key={ch.id} className="space-y-1.5">
                  <button
                    onClick={() => {
                      toggleChapterExpand(ch.orderNumber);
                      router.push(`/courses/${courseSlug}/chapter/${ch.orderNumber}`);
                    }}
                    className={`w-full p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                      active
                        ? "bg-blue-50/50 border-blue-200 shadow-sm"
                        : "bg-slate-50/50 hover:bg-slate-100/70 border-slate-200/80"
                    }`}
                  >
                    <div className="shrink-0">{pageIcon}</div>
                    <div className="space-y-0.5 flex-1 min-w-0">
                      <div className="text-[9px] font-bold uppercase tracking-wider font-mono text-blue-600">
                        CHAPTER {ch.orderNumber}
                      </div>
                      <div className={`text-sm font-bold truncate leading-snug ${active ? "text-slate-900" : "text-slate-700"}`}>
                        {ch.title.replace(/^Chapter \d+:\s*/, "").replace(/^Topic \d+:\s*/, "")}
                      </div>
                    </div>
                    {!active && (
                      <ChevronDown size={14} className="text-slate-400 shrink-0 ml-auto" />
                    )}
                    {active && (
                      <ChevronUp size={14} className="text-blue-600 shrink-0 ml-auto" />
                    )}
                  </button>

                  {/* Expandable nested sections outline */}
                  {isExpanded && (
                    <div className="pl-9 pr-2 py-1 space-y-2 border-l border-slate-200 ml-5">
                      {getChapterSections(
                        courseSlug,
                        ch.orderNumber,
                        ch.orderNumber === chapterOrder ? currentChapter?.content : undefined
                      ).map((sec, secIdx, arr) => {
                        const isQuiz = sec === "Quiz Assessment";
                        const status = isQuiz
                          ? "NOT_STARTED"
                          : getLessonStatus(sec);
                        const isUnlocked = isQuiz ? isQuizUnlocked(arr) : isTopicUnlocked(secIdx, arr);
                        return (
                          <button
                            key={secIdx}
                            onClick={() => {
                              if (!isUnlocked) {
                                if (isQuiz) {
                                  alert("🔒 Complete and master all chapter topics with your AI Teacher before taking the Chapter Assessment Quiz.");
                                } else {
                                  alert(`🔒 Topic is locked. Please master "${arr[secIdx - 1]}" first.`);
                                }
                                return;
                              }

                              if (isQuiz) {
                                router.push(`/courses/${courseSlug}/chapter/${ch.orderNumber}/quiz`);
                                return;
                              }

                              setCurrentLesson(sec);
                              setCurrentLessonIndex(secIdx);
                            }}
                            className={`w-full text-left text-[11px] leading-relaxed flex items-center gap-1.5 py-0.5 transition-all ${
                              !isUnlocked
                                ? "opacity-50 cursor-not-allowed text-slate-400"
                                : isQuiz
                                ? "text-purple-600 font-bold hover:underline"
                                : currentLesson === sec
                                ? "text-blue-600 font-bold"
                                : "text-slate-500 hover:text-slate-800"
                            }`}
                          >
                            {!isUnlocked ? (
                              <Lock size={11} className="text-slate-400 shrink-0" />
                            ) : (
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  status === "MASTERED"
                                    ? "bg-emerald-500"
                                    : status === "PRACTICED"
                                    ? "bg-blue-500"
                                    : status === "LEARNING"
                                    ? "bg-amber-500"
                                    : status === "NEEDS_REVIEW"
                                    ? "bg-red-500"
                                    : "bg-slate-300"
                                }`}
                              />
                            )}
                            <span className="truncate flex-1">
                              {sec}
                            </span>

                            {!isQuiz && (
                              <span className="text-[9px] font-bold text-slate-400 whitespace-nowrap">
                                {getLessonStatusLabel(sec)}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Side: Chapter Notes Area */}
        <main data-lenis-prevent className="flex-1 p-3 xs:p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 overflow-y-auto overflow-x-hidden w-full bg-slate-50 custom-scrollbar">

          {/* Mobile Visible Chapter Selector Button */}
          <div className="md:hidden w-full">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl bg-white border border-slate-200 shadow-xs hover:border-blue-400 text-slate-700 min-h-[48px] cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <GraduationCap size={16} />
                </div>
                <div className="text-left min-w-0">
                  <span className="text-[10px] font-mono font-bold text-blue-600 block uppercase tracking-wider">Chapter {chapterOrder}</span>
                  <span className="text-xs font-bold text-slate-800 truncate block">
                    {currentChapter?.title?.replace(/^Chapter \d+:\s*/, "").replace(/^Topic \d+:\s*/, "") || "Select Chapter"}
                  </span>
                </div>
              </div>
              <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1.5 rounded-xl shrink-0 flex items-center gap-1 border border-blue-100">
                Chapters ▾
              </span>
            </button>
          </div>

          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 max-w-6xl mx-auto w-full overflow-x-auto whitespace-nowrap">
            <button
              onClick={() => router.push("/dashboard")}
              className="hover:text-slate-800 transition-colors"
            >
              My Courses
            </button>
            <ChevronRight size={10} className="text-slate-400 animate-none" />
            <button
              onClick={() => router.push(`/courses/${courseSlug}`)}
              className="hover:text-slate-800 transition-colors"
            >
              Course
            </button>
            <ChevronRight size={10} className="text-slate-400 animate-none" />
            <button
              onClick={() => router.push(`/courses/${courseSlug}/curriculum`)}
              className="hover:text-slate-800 transition-colors"
            >
              Curriculum
            </button>
            <ChevronRight size={10} className="text-slate-400 animate-none" />
            <span className="text-blue-600 font-bold font-mono">Chapter {chapterOrder}</span>
          </div>

          {loading ? (
            <div className="space-y-6 max-w-5xl mx-auto w-full py-4 animate-pulse">
              {/* Top Banner Skeleton */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
                <div className="flex items-center justify-between">
                  <div className="h-4 w-32 bg-slate-200 rounded-full" />
                  <div className="h-6 w-24 bg-blue-100 rounded-full" />
                </div>
                <div className="space-y-2">
                  <div className="h-7 w-2/3 bg-slate-200 rounded-xl" />
                  <div className="h-4 w-1/2 bg-slate-100 rounded-lg" />
                </div>
              </div>

              {/* Learning Content Skeleton */}
              <div className="p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-5">
                <div className="h-5 w-48 bg-slate-200 rounded-lg" />
                <div className="space-y-3">
                  <div className="h-4 w-full bg-slate-100 rounded" />
                  <div className="h-4 w-11/12 bg-slate-100 rounded" />
                  <div className="h-4 w-4/5 bg-slate-100 rounded" />
                </div>
                <div className="h-28 w-full bg-slate-50 rounded-2xl border border-slate-100 p-4" />
                <div className="flex justify-between items-center pt-4">
                  <div className="h-10 w-28 bg-slate-100 rounded-xl" />
                  <div className="h-10 w-40 bg-blue-100 rounded-xl" />
                </div>
              </div>
            </div>
          ) : lockedInfo ? (
            <LockedChapterCard
              courseSlug={courseSlug}
              courseTitle={courseTitle}
              chapterOrder={chapterOrder}
              chapterTitle={lockedInfo.chapterTitle}
              previousChapter={lockedInfo.previousChapter}
              message={lockedInfo.message}
              onRetry={loadPageData}
            />
          ) : error ? (
            <div className="bg-white p-10 rounded-2xl border border-red-200 text-center space-y-4 max-w-md mx-auto shadow-sm">
              <div className="w-12 h-12 rounded-full bg-red-50 border border-red-200 flex items-center justify-center text-red-500 mx-auto">
                <AlertCircle size={24} />
              </div>
              <h3 className="text-base font-bold text-slate-800">Error Loading Chapter</h3>
              <p className="text-sm text-slate-500">{error}</p>
              <button
                onClick={loadPageData}
                className="px-4 py-2 rounded-xl text-sm font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200"
              >
                Retry Request
              </button>
            </div>
          ) : (
            <div className="space-y-6 animate-fade-in max-w-5xl mx-auto w-full pb-10">

              <LiveTeacher
                ref={liveTeacherRef}
                contentRef={lessonContentRef}
                chapterTitle={currentChapter?.title || "Live Chapter"}
                course={courseSlug.toUpperCase()}
                courseId={courseId}
                chapterId={currentChapter?.id || ""}
                userEmail={userEmail}
                activeTopic={currentLesson || undefined}
                autoResumeTopic={autoResumeTopic}
                chapterAnalysis={chapterAnalysis}
                shouldAutoChapterRecap={shouldAutoChapterRecap}
                allTopics={getLessons()}
                onActiveTopicChange={(topic) => {
                  const lessons = getLessons();
                  const idx = findLessonIndex(lessons, topic);
                  const matched = idx >= 0 ? lessons[idx] : topic;
                  setCurrentLesson((prev) => (prev === matched ? prev : matched));
                  if (idx >= 0) {
                    setCurrentLessonIndex((prev) => (prev === idx ? prev : idx));
                  }
                }}
                isFinalTopic={(() => {
                  const lessons = getLessons();
                  const idx = findLessonIndex(lessons, currentLesson || "");
                  return lessons.length > 0 && idx >= 0 && idx === lessons.length - 1;
                })()}
                onNextTopic={() => {
                  const lessons = getLessons();
                  const idx = findLessonIndex(lessons, currentLesson || "");
                  if (idx >= 0 && idx < lessons.length - 1) {
                    const current = lessons[idx];
                    const next = lessons[idx + 1];

                    // Mark current topic as MASTERED
                    setLessonProgress((prev) => ({
                      ...prev,
                      [current]: {
                        ...(prev[current] || {
                          lesson: current,
                          status: "MASTERED",
                          score: 100,
                          attempts: 1,
                          questionsAsked: 0,
                          correctAnswers: 1,
                        }),
                        status: "MASTERED",
                      },
                    }));
                    setCompletedLessons((prev) => (prev.includes(current) ? prev : [...prev, current]));
                    void saveLessonProgress(current, { status: "MASTERED" });

                    // Advance to next lesson
                    setCurrentLesson(next);
                    setCurrentLessonIndex(idx + 1);

                    setLessonProgress((prev) => ({
                      ...prev,
                      [next]: {
                        ...(prev[next] || {
                          lesson: next,
                          status: "LEARNING",
                          score: 0,
                          attempts: 0,
                          questionsAsked: 0,
                          correctAnswers: 0,
                        }),
                        status: "LEARNING",
                      },
                    }));
                    void saveLessonProgress(next, { status: "LEARNING" });

                    // Smooth scroll to target heading
                    setTimeout(() => {
                      const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"));
                      const targetEl = headings.find((h) =>
                        h.textContent?.trim().toLowerCase().includes(next.toLowerCase())
                      );
                      targetEl?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }, 100);
                  } else if (idx === lessons.length - 1) {
                    void handleMarkChapterComplete();
                    router.push(`/courses/${courseSlug}/chapter/${chapterOrder}/quiz`);
                  }
                }}
                onChapterComplete={() => {
                  void handleMarkChapterComplete();
                }}
                onExplain={explainLiveTeacherUnit}
                onReteach={reteachLiveTeacherSection}
                onEvaluateCheckpoint={evaluateCheckpointAnswer}
                onReviewWeakSection={(topic: string) => {
                  const lessons = getLessons();
                  const idx = findLessonIndex(lessons, topic);
                  const matched = idx >= 0 ? lessons[idx] : topic;
                  setCurrentLesson(matched);
                  if (idx >= 0) setCurrentLessonIndex(idx);
                  setTimeout(() => {
                    const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6"));
                    const targetEl = headings.find((h) =>
                      h.textContent?.trim().toLowerCase().includes(matched.toLowerCase())
                    );
                    targetEl?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }, 100);
                }}
                chapterContent={currentChapter?.content || ""}
                onResumeRecap={generateResumeRecap}
                onEvaluateResumeAnswer={evaluateResumeAnswer}
                onLessonStart={(title: string) => {
                  const lessons = getLessons();
                  const idx = findLessonIndex(lessons, title);
                  const lesson = idx >= 0 ? lessons[idx] : null;

                  if (!lesson) return;

                  setCurrentLesson(lesson);

                  setLessonProgress((prev) => ({
                    ...prev,
                    [lesson]: {
                      ...(prev[lesson] || {
                        lesson,
                        status: "NOT_STARTED",
                        score: 0,
                        attempts: 0,
                        questionsAsked: 0,
                        correctAnswers: 0,
                      }),
                      status: "LEARNING",
                    },
                  }));

                  void saveLessonProgress(lesson, {
                    status: "LEARNING",
                  });
                }}
                onLessonComplete={(title: string, performance, sessionData) => {
                  const lessons = getLessons();
                  const idx = findLessonIndex(lessons, title);
                  const lesson = idx >= 0 ? lessons[idx] : null;

                  if (!lesson) return;

                  const calculatedStatus =
                    performance?.understanding === "Strong"
                      ? "MASTERED"
                      : performance?.understanding === "Good"
                      ? "PRACTICED"
                      : performance?.understanding === "Needs Practice"
                      ? "NEEDS_REVIEW"
                      : "PRACTICED";

                  setLessonProgress((prev) => ({
                    ...prev,
                    [lesson]: {
                      ...(prev[lesson] || {
                        lesson,
                        status: "NOT_STARTED",
                        score: 0,
                        attempts: 0,
                        questionsAsked: 0,
                        correctAnswers: 0,
                      }),
                      status: calculatedStatus,
                      attempts: performance?.attempts || 1,
                      correctAnswers: performance?.isCorrect ? 1 : 0,
                    },
                  }));

                  setCompletedLessons((prev) => {
                    if (prev.includes(lesson)) {
                      return prev;
                    }

                    return [...prev, lesson];
                  });

                  void saveLessonProgress(lesson, {
                    status: calculatedStatus,
                    attempts: performance?.attempts || 1,
                    correctAnswers: performance?.isCorrect ? 1 : 0,
                  });

                  // 📝 Persist Completed Topic Note to Learning Notebook
                  const topicStudentChats = topicChatMapRef.current[title] || topicChatMapRef.current[lesson] || [];

                  const markdownSections: string[] = [
                    `# ${title}`,
                    ``,
                    `**Status**: ✓ Completed`,
                    ``,
                    `---`,
                    ``,
                    `### WHAT I LEARNED`,
                    sessionData?.whatILearned || `Mastered key concepts in ${title}.`,
                    ``,
                    `---`,
                    ``,
                    `### CORE CONCEPTS`,
                    ...(sessionData?.coreConcepts && sessionData.coreConcepts.length > 0
                      ? sessionData.coreConcepts.map((c) => `• ${c}`)
                      : [`• Core principles covered in ${title}`]),
                    ``,
                    `---`,
                    ``,
                    `### IMPORTANT POINTS`,
                    ...(sessionData?.importantPoints && sessionData.importantPoints.length > 0
                      ? sessionData.importantPoints.map((p) => `• ${p}`)
                      : [`• Demonstrated understanding of ${title}`]),
                    ``,
                  ];

                  if (sessionData?.examples && sessionData.examples.length > 0) {
                    markdownSections.push(
                      `---`,
                      ``,
                      `### EXAMPLES`,
                      ...sessionData.examples.map((ex) => `\`\`\`${ex.lang || courseSlug}\n${ex.code}\n\`\`\``),
                      ``
                    );
                  }

                  if (sessionData?.teacherQuestions && sessionData.teacherQuestions.length > 0) {
                    markdownSections.push(
                      `---`,
                      ``,
                      `### CHECKPOINT EVALUATIONS`,
                      ...sessionData.teacherQuestions.map((tq) => {
                        const parts = [
                          `#### TEACHER QUESTION`,
                          tq.question,
                          ``,
                          `#### MY ANSWER`,
                          tq.answer || "Answer provided",
                          ``,
                          `#### AI EVALUATION`,
                          `Understanding: ${tq.score ?? 85}% • ${tq.result || "Evaluated"}`,
                          tq.feedback || "",
                          ``,
                        ];
                        if (tq.whatWasCorrect) {
                          parts.push(`#### WHAT I GOT RIGHT`, tq.whatWasCorrect, ``);
                        }
                        if (tq.whatIsMissing) {
                          parts.push(`#### WHAT I NEED TO IMPROVE`, tq.whatIsMissing, ``);
                        }
                        return parts.join("\n");
                      }),
                      ``
                    );
                  }

                  if (topicStudentChats.length > 0) {
                    markdownSections.push(
                      `---`,
                      ``,
                      `### MY QUESTIONS (Ask AI)`,
                      ...topicStudentChats.map((sq) => `**Q**: ${sq.question}\n\n**A**: ${sq.answer}\n`),
                      ``
                    );
                  }

                  const markdownContent = markdownSections.join("\n");

                  void fetch("/api/notes", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      courseId: courseId || courseSlug,
                      chapterId: currentChapter?.id || String(chapterOrder),
                      topic: title,
                      title: title,
                      type: "NOTEBOOK",
                      content: markdownContent,
                      metadata: {
                        whatILearned: sessionData?.whatILearned || "",
                        coreConcepts: sessionData?.coreConcepts || [],
                        importantPoints: sessionData?.importantPoints || [],
                        examples: sessionData?.examples || [],
                        codeSnippets: sessionData?.codeSnippets || [],
                        teacherQuestions: sessionData?.teacherQuestions || [],
                        studentQuestions: topicStudentChats,
                        diagram: sessionData?.diagram || null,
                        understanding: performance?.understanding || "Strong",
                        completedAt: new Date().toISOString(),
                      },
                    }),
                  }).catch((err) => {
                    console.error("Failed to save completed topic note:", err);
                  });
                }}
              />

              {/* Lesson Body Card */}
              {currentChapter && (
                <div className="bg-white p-4 sm:p-8 rounded-2xl border border-slate-200 space-y-5 sm:space-y-6 shadow-sm relative">

                  {/* Chapter Metadata Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100">
                        {currentChapter.difficulty || "Beginner"} &bull; Chapter {chapterOrder} Notes
                      </span>
                      <h2 className="text-lg sm:text-2xl font-extrabold text-slate-900 mt-1 tracking-tight">
                        {currentChapter.title}
                      </h2>
                    </div>

                    <div className="px-3.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-mono font-bold flex items-center gap-1.5 text-slate-600">
                      <Clock size={14} className="text-blue-600" />
                      <span>{currentChapter.estimatedTime || "15 mins"}</span>
                    </div>
                  </div>

                  {/* Render Markdown Notes */}
                  <article
                    ref={lessonContentRef}
                    className="prose prose-slate max-w-none text-slate-700 leading-relaxed text-sm break-words overflow-x-hidden"
                  >
                    {renderMarkdown(currentChapter.content)}
                  </article>

                  {/* Chapter Completion Gates & Actions */}
                  <div className="pt-6 border-t border-slate-200 space-y-4">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 mb-1.5 flex items-center gap-1.5">
                          <Award size={13} className="text-blue-600" />
                          <span>Chapter {chapterOrder} Completion Requirements</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-lg border ${
                              chapterRecapDone
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {chapterRecapDone ? <CheckCircle2 size={13} /> : <Sparkles size={13} className="animate-pulse" />}
                            Recap &amp; Check: {chapterRecapDone ? "Completed" : "Pending"}
                          </span>

                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-mono font-bold px-2.5 py-1 rounded-lg border ${
                              (progresses.find((p) => p.chapterId === currentChapter?.id)?.quizScore ?? 0) >= 75
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-slate-50 text-slate-600 border-slate-200"
                            }`}
                          >
                            {(progresses.find((p) => p.chapterId === currentChapter?.id)?.quizScore ?? 0) >= 75 ? (
                              <CheckCircle2 size={13} />
                            ) : (
                              <HelpCircle size={13} />
                            )}
                            Quiz Assessment: {(progresses.find((p) => p.chapterId === currentChapter?.id)?.quizScore ?? 0) > 0 ? `${progresses.find((p) => p.chapterId === currentChapter?.id)?.quizScore}%` : "Not Taken"}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {/* Start Chapter Recap Button */}
                        <button
                          type="button"
                          onClick={() => setChapterRecapOpen(true)}
                          className={`px-4 py-3 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1.5 shadow-sm cursor-pointer min-h-[44px] ${
                            chapterRecapDone
                              ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
                              : "bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 hover:brightness-110 text-white shadow-indigo-500/20"
                          }`}
                        >
                          <Sparkles size={15} className={chapterRecapDone ? "text-slate-500" : "animate-pulse"} />
                          <span>{chapterRecapDone ? "Review Chapter Recap" : "Start Chapter Recap"}</span>
                        </button>

                        {/* Quiz Button */}
                        {quizQuestions.length > 0 ? (
                          isQuizUnlocked(getLessons()) ? (
                            <button
                              onClick={() => router.push(`/courses/${courseSlug}/chapter/${chapterOrder}/quiz`)}
                              className="px-5 py-3 rounded-xl font-extrabold text-xs text-white bg-gradient-to-r from-blue-600 to-purple-600 hover:opacity-95 transition-opacity flex items-center justify-center gap-1.5 shadow-sm cursor-pointer min-h-[44px]"
                            >
                              <HelpCircle size={15} /> Take Chapter Assessment Quiz
                            </button>
                          ) : (
                            <button
                              onClick={() => alert("🔒 Please complete and master all chapter topics with your AI Teacher before taking the Chapter Assessment Quiz.")}
                              className="px-5 py-3 rounded-xl font-bold text-xs text-slate-400 bg-slate-100 border border-slate-200 hover:bg-slate-200 transition flex items-center justify-center gap-1.5 cursor-not-allowed min-h-[44px]"
                              title="Complete and master all chapter topics to unlock the quiz"
                            >
                              <Lock size={15} className="text-slate-400" /> Chapter Assessment Locked
                            </button>
                          )
                        ) : null}

                        {/* Programming Challenges Gate Button */}
                        <button
                          onClick={() => router.push(`/editor?course=${courseSlug}&chapter=${chapterOrder}`)}
                          className="px-4 py-3 rounded-xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:opacity-95 transition-opacity flex items-center justify-center gap-1.5 shadow-sm cursor-pointer min-h-[44px]"
                        >
                          <Code2 size={14} /> Programming Challenges Gate
                        </button>

                        {quizQuestions.length === 0 && (
                          <button
                            onClick={handleMarkChapterComplete}
                            disabled={completing}
                            className="px-5 py-3 rounded-xl font-extrabold text-xs text-white bg-gradient-to-r from-emerald-600 to-teal-500 hover:opacity-95 disabled:opacity-55 transition-opacity flex items-center justify-center gap-1.5 shadow-sm cursor-pointer min-h-[44px]"
                          >
                            <CheckCircle2 size={15} /> {completing ? "Completing..." : "Mark Chapter Complete"}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Sequential Unlock Feedback Banner */}
                    {chapterRecapDone && isCompleted && (
                      <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-fade-in">
                        <div className="flex items-center gap-2 font-semibold">
                          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                          <span>All Chapter {chapterOrder} requirements satisfied! Next chapter is unlocked.</span>
                        </div>
                        <button
                          onClick={() => router.push(`/courses/${courseSlug}/chapter/${chapterOrder + 1}`)}
                          className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shrink-0 cursor-pointer"
                        >
                          Proceed to Chapter {chapterOrder + 1} &rarr;
                        </button>
                      </div>
                    )}
                  </div>

                </div>
              )}
            </div>
          )}
        </main>

        {/* Right Learning Assistant Panel */}
<aside
  className={`hidden md:flex h-full border-l border-slate-200 flex-col shrink-0 transition-all duration-300 select-none overflow-hidden bg-slate-50 ${
    rightPanelExpanded ? "w-[460px]" : "w-14"
  }`}
>
  {rightPanelExpanded ? (
    <div className="relative w-full h-full flex flex-col overflow-hidden bg-slate-50">
      <div className="flex-1 min-h-0 overflow-hidden">
        {renderAssistantContent(false)}
      </div>
      <button
        type="button"
        onClick={() => setRightPanelExpanded(false)}
        className="sr-only"
        aria-label="Collapse learning assistant"
      />
    </div>
  ) : (
    <div className="w-full h-full flex flex-col gap-2 py-4 items-center bg-slate-50">

      <button
        onClick={() => setRightPanelExpanded(true)}
        title="Open Learning Assistant"
        className="p-2.5 rounded-xl transition-all text-slate-400 hover:bg-blue-50 hover:text-blue-600"
      >
        <Sparkles size={18} />
      </button>

      <button
        onClick={() => setRightPanelExpanded(true)}
        title="Open My Learning Notes"
        className="p-2.5 rounded-xl transition-all text-slate-400 hover:bg-blue-50 hover:text-blue-600"
      >
        <BookOpen size={18} />
      </button>

    </div>
  )}
</aside>
      </div>

      {/* Chapter Recap Modal */}
      <ChapterRecapModal
        isOpen={chapterRecapOpen}
        onClose={() => setChapterRecapOpen(false)}
        language={courseSlug}
        chapterOrder={chapterOrder}
        chapterTitle={currentChapter?.title}
        courseId={courseId || courseSlug}
        chapterId={currentChapter?.id}
        userEmail={userEmail}
        isAlreadyCompleted={chapterRecapDone}
        onRecapCompleted={(result) => {
          setChapterRecapDone(true);
          if (result.isCompleted) {
            void loadPageData();
          }
        }}
      />
    </div>
  );
}
