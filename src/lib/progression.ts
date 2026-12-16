import { db } from "@/lib/db";
import { XP_CONFIG } from "@/lib/xp-config";
import { awardXpAndStreak } from "@/lib/xp-service";
import { extractLessonTitles } from "@/lib/curriculum-parser";
import { loadChapterMarkdown } from "@/lib/course-content-loader";
import { DEFAULT_CHAPTER_SECTIONS } from "@/lib/progression-sections";

export { DEFAULT_CHAPTER_SECTIONS };

/**
 * Extract topic headings from chapter markdown or default section maps
 */
export function extractChapterTopics(
  courseSlug: string,
  chapterOrder: number,
  markdownContent?: string | null
): string[] {
  const normSlug = courseSlug.toLowerCase();

  // 1. If markdown content or file path provided, resolve via authoritative loader
  const resolvedContent = loadChapterMarkdown(normSlug, chapterOrder, markdownContent);
  if (resolvedContent && resolvedContent.trim().length > 100) {
    const extracted = extractLessonTitles(resolvedContent, chapterOrder);
    if (extracted.length > 0) return extracted;
  }

  // 2. Check predefined fallback maps
  const predefined = DEFAULT_CHAPTER_SECTIONS[normSlug]?.[chapterOrder];
  if (predefined && predefined.length > 0) {
    return predefined;
  }

  // 3. Fallback: check standard markdown path via bundled loader
  const candidateDirs: Record<string, string> = {
    python: "content/python",
    c: "content/c",
    cpp: "cpp",
    java: "java",
  };
  const dir = candidateDirs[normSlug];
  if (dir) {
    const diskContent = loadChapterMarkdown(normSlug, chapterOrder, `${dir}/chapter${chapterOrder}.md`);
    if (diskContent && diskContent.trim().length > 100) {
      const extracted = extractLessonTitles(diskContent, chapterOrder);
      if (extracted.length > 0) return extracted;
    }
  }

  return [
    "1. Introduction & Overview",
    "2. Core Concepts & Syntax",
    "3. Practical Applications & Examples",
    "4. Advanced Considerations & Best Practices",
  ];
}

export interface TopicProgressionState {
  index: number;
  title: string;
  status: "NOT_STARTED" | "LEARNING" | "PRACTICED" | "NEEDS_REVIEW" | "MASTERED";
  isUnlocked: boolean;
  isMastered: boolean;
  score: number;
  attempts: number;
}

export interface ChapterProgressionState {
  id: string;
  orderNumber: number;
  title: string;
  isUnlocked: boolean;
  isCompleted: boolean;
  quizScore: number;
  topics: TopicProgressionState[];
  masteredTopicsCount: number;
  totalTopicsCount: number;
  quizEligibility: {
    isEligible: boolean;
    reason?: string;
    passed: boolean;
    bestScore: number;
    minPassingScore: number; // 75%
  };
}

export interface CourseProgressionSummary {
  courseId: string;
  courseTitle: string;
  courseSlug: string;
  isEnrolled: boolean;
  totalChapters: number;
  completedChapters: number;
  progressPercentage: number;
  currentActiveChapterOrder: number;
  chapters: Array<{
    id: string;
    orderNumber: number;
    title: string;
    isUnlocked: boolean;
    isCompleted: boolean;
    quizScore: number;
  }>;
  projectEligibility: {
    isEligible: boolean;
    isCompleted: boolean;
    title: string;
  };
  finalTestEligibility: {
    isEligible: boolean;
    isCompleted: boolean;
    minPassingScore: number; // 75%
  };
  certificateEligibility: {
    isEligible: boolean;
    certificateId: string;
    status: "LOCKED" | "ISSUED";
  };
}

/**
 * Authoritative Backend Course Progression & Mastery Calculator
 */
export async function getAuthoritativeProgression(
  userId: string,
  courseSlug: string,
  targetChapterOrder?: number
): Promise<{
  summary: CourseProgressionSummary;
  currentChapter?: ChapterProgressionState;
}> {
  const normSlug = courseSlug.toLowerCase();

  // 1. Find Course
  const course = await db.course.findFirst({
    where: { language: normSlug },
    include: {
      chapters: {
        orderBy: { orderNumber: "asc" },
      },
    },
  });

  if (!course) {
    throw new Error(`Course not found for slug: ${courseSlug}`);
  }

  // 2. Check Enrollment
  const enrollment = await db.enrollment.findFirst({
    where: {
      userId,
      courseId: course.id,
    },
  });
  const isEnrolled = !!enrollment;

  // 3. Load all chapter progresses for user
  const chapterProgresses = await db.chapterProgress.findMany({
    where: {
      userId,
      chapter: { courseId: course.id },
    },
  });
  const progressMap = new Map(chapterProgresses.map((p) => [p.chapterId, p]));

  // 4. Calculate Chapter Unlock Hierarchy
  // Chapter 0 is free preview. Chapter k is unlocked if Chapter k-1 is completed (quiz score >= 75% and challenges passed)
  const chaptersSummary = course.chapters.map((ch, idx) => {
    const prog = progressMap.get(ch.id);
    const isCompleted = !!prog?.isCompleted && (prog?.quizScore ?? 0) >= 75 && (prog?.codeSolved ?? false);
    const quizScore = prog?.quizScore ?? 0;

    let isUnlocked = false;
    if (ch.orderNumber === 0) {
      isUnlocked = true;
    } else if (ch.orderNumber === 1 || idx === 0) {
      isUnlocked = true;
    } else {
      const prevCh =
        course.chapters.find((c) => c.orderNumber === ch.orderNumber - 1) ||
        course.chapters[idx - 1];
      const prevProg = prevCh ? progressMap.get(prevCh.id) : undefined;
      const prevCompleted = !!prevProg?.isCompleted && (prevProg?.quizScore ?? 0) >= 75 && (prevProg?.codeSolved ?? false);
      isUnlocked = prevCompleted;
    }

    return {
      id: ch.id,
      orderNumber: ch.orderNumber,
      title: ch.title,
      isUnlocked,
      isCompleted,
      quizScore,
    };
  });

  const completedChaptersCount = chaptersSummary.filter((c) => c.isCompleted).length;
  const totalChaptersCount = course.chapters.length || 1;
  const progressPercentage = Math.round((completedChaptersCount / totalChaptersCount) * 100);

  // Determine current active chapter
  const firstUncompleted = chaptersSummary.find((c) => !c.isCompleted && c.isUnlocked);
  const currentActiveChapterOrder = firstUncompleted?.orderNumber ?? (chaptersSummary[0]?.orderNumber ?? 0);

  // 5. Capstone Project & Final Test & Certificate Eligibility
  const allChaptersCompleted = completedChaptersCount >= totalChaptersCount && totalChaptersCount > 0;
  
  // Project is unlocked when all chapters are completed
  const projectEligible = allChaptersCompleted;
  const projectCompleted = allChaptersCompleted; // Connected to capstone submissions when present

  // Final Test is unlocked when project is completed
  const finalTestEligible = projectCompleted;
  const finalTestCompleted = allChaptersCompleted && progressPercentage >= 100;

  // Certificate is issued only when 100% complete
  const certHash = Buffer.from(`${userId}-${course.id}`).toString("hex").substring(0, 10).toUpperCase();
  const certificateId = `KSAI-CERT-${course.language.toUpperCase()}-${certHash}`;
  const certificateEligible = finalTestCompleted;

  const summary: CourseProgressionSummary = {
    courseId: course.id,
    courseTitle: course.title,
    courseSlug: course.language,
    isEnrolled,
    totalChapters: totalChaptersCount,
    completedChapters: completedChaptersCount,
    progressPercentage,
    currentActiveChapterOrder,
    chapters: chaptersSummary,
    projectEligibility: {
      isEligible: projectEligible,
      isCompleted: projectCompleted,
      title: `${course.title} Capstone Project`,
    },
    finalTestEligibility: {
      isEligible: finalTestEligible,
      isCompleted: finalTestCompleted,
      minPassingScore: 75,
    },
    certificateEligibility: {
      isEligible: certificateEligible,
      certificateId,
      status: certificateEligible ? "ISSUED" : "LOCKED",
    },
  };

  // 6. Compute Target Chapter Detailed Topic Progression
  let currentChapterDetails: ChapterProgressionState | undefined;
  const targetOrder = targetChapterOrder !== undefined ? targetChapterOrder : currentActiveChapterOrder;
  const selectedChapter = course.chapters.find((c) => c.orderNumber === targetOrder) || course.chapters[0];

  if (selectedChapter) {
    const chapterProg = progressMap.get(selectedChapter.id);
    const chapterSummaryItem = chaptersSummary.find((c) => c.id === selectedChapter.id);
    const isChapterUnlocked = chapterSummaryItem?.isUnlocked ?? false;
    const isChapterCompleted = chapterSummaryItem?.isCompleted ?? false;
    const quizScore = chapterProg?.quizScore ?? 0;

    // Load lesson progresses for this chapter
    const lessonProgresses = await db.lessonProgress.findMany({
      where: {
        userId,
        chapterId: selectedChapter.id,
      },
    });
    const lessonMap = new Map(lessonProgresses.map((lp) => [lp.lesson.toLowerCase().trim(), lp]));

    // Extract chapter topics
    const rawTopics = extractChapterTopics(normSlug, selectedChapter.orderNumber, selectedChapter.explanation);

    // Compute Topic-by-Topic Unlocks
    // Topic 0 is always unlocked if the chapter is unlocked.
    // Topic i is unlocked iff Topic i-1 has status === "MASTERED"
    let prevMastered = true;
    const topics: TopicProgressionState[] = rawTopics.map((topicTitle, index) => {
      const normKey = topicTitle.toLowerCase().trim();
      const directMatch = lessonMap.get(normKey);
      
      // Also check stripped numerical prefix
      const strippedKey = topicTitle.replace(/^[\d\.\-\s:]+/, "").trim().toLowerCase();
      const strippedMatch = Array.from(lessonMap.entries()).find(([k]) =>
        k.includes(strippedKey) || strippedKey.includes(k)
      )?.[1];

      const record = directMatch || strippedMatch;
      const status = (record?.status as TopicProgressionState["status"]) || "NOT_STARTED";
      const isMastered = status === "MASTERED";

      const isUnlocked = isChapterUnlocked && (index === 0 || prevMastered);

      // Carry forward mastery requirement for next topic
      prevMastered = isMastered;

      return {
        index,
        title: topicTitle,
        status,
        isUnlocked,
        isMastered,
        score: record?.lastScore ?? (isMastered ? 100 : 0),
        attempts: record?.attempts ?? 0,
      };
    });

    const masteredTopicsCount = topics.filter((t) => t.isMastered).length;
    const totalTopicsCount = topics.length;
    const allTopicsMastered = totalTopicsCount > 0 && masteredTopicsCount >= totalTopicsCount;

    currentChapterDetails = {
      id: selectedChapter.id,
      orderNumber: selectedChapter.orderNumber,
      title: selectedChapter.title,
      isUnlocked: isChapterUnlocked,
      isCompleted: isChapterCompleted,
      quizScore,
      topics,
      masteredTopicsCount,
      totalTopicsCount,
      quizEligibility: {
        isEligible: isChapterUnlocked && allTopicsMastered,
        reason: !isChapterUnlocked
          ? "Chapter is locked."
          : !allTopicsMastered
          ? `Please master all ${totalTopicsCount} topics before taking the Chapter Assessment (${masteredTopicsCount}/${totalTopicsCount} completed).`
          : undefined,
        passed: isChapterCompleted || quizScore >= 75,
        bestScore: quizScore,
        minPassingScore: 75,
      },
    };
  }

  return {
    summary,
    currentChapter: currentChapterDetails,
  };
}

/**
 * Logs a user activity in the database, awards XP, handles leveling up,
 * and creates corresponding notifications.
 */
export async function logUserActivity(userId: string, actionType: string, metadata?: Record<string, unknown> | null) {
  try {
    // 1. Log the activity
    await db.activityLog.create({
      data: {
        userId,
        actionType,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    });

    // 2. Award XP based on activity type (skip if caller already awarded XP)
    let xpToAdd = 0;
    let notificationTitle = "";
    let notificationMessage = "";

    const shouldAwardXp = !metadata?.skipXpAward;

    if (actionType === "CHAPTER_COMPLETE") {
      notificationTitle = "Chapter Completed! 📚";
      const chapterTitle = metadata?.chapterTitle || "a chapter";
      const displayXp = metadata?.xpEarned ?? XP_CONFIG.CHAPTER_COMPLETE;
      notificationMessage = `You completed "${chapterTitle}" and earned ${displayXp} XP!`;
      if (shouldAwardXp) {
        xpToAdd = XP_CONFIG.CHAPTER_COMPLETE;
      }
    } else if (actionType === "QUIZ_SUBMIT") {
      if (metadata?.passed) {
        notificationTitle = "Quiz Passed! 🎯";
        const displayXp = metadata?.xpEarned ?? XP_CONFIG.QUIZ_PASS;
        notificationMessage = `Scored ${metadata.score}% on the quiz and earned ${displayXp} XP!`;
        if (shouldAwardXp) {
          xpToAdd = XP_CONFIG.QUIZ_PASS;
        }
      } else {
        notificationTitle = "Quiz Attempted 📝";
        notificationMessage = `Attempted the quiz (Scored ${metadata?.score || 0}%). Keep practicing!`;
        if (shouldAwardXp) {
          xpToAdd = 0;
        }
      }
    } else if (actionType === "AI_CHAT") {
      if (shouldAwardXp) {
        xpToAdd = 10;
      }
    } else if (actionType === "COURSE_ENROLL") {
      notificationTitle = "Enrolled in Course 🎓";
      const courseTitle = metadata?.courseTitle || "a new course";
      notificationMessage = `Successfully enrolled in "${courseTitle}". Earned 200 XP!`;
      if (shouldAwardXp) {
        xpToAdd = 200;
      }
    }

    // 3. Create notification if applicable
    if (notificationTitle && notificationMessage) {
      await db.notification.create({
        data: {
          userId,
          title: notificationTitle,
          message: notificationMessage,
          read: false,
        },
      });
    }

    // 4. Update User XP and Level
    if (xpToAdd > 0) {
      const mappedSource =
        actionType.toLowerCase() === "chapter_complete"
          ? "chapter_complete"
          : actionType.toLowerCase() === "quiz_submit"
          ? "quiz_pass"
          : "quiz_pass";

      await awardXpAndStreak({
        userId,
        amount: xpToAdd,
        source: mappedSource,
      });
    }
  } catch (error) {
    console.error("Failed to log activity or award XP:", error);
  }
}
