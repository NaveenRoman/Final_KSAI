import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { calculateUserStreak } from "@/lib/streak-service";
import { calculateLevelFromLifetimeXp } from "@/lib/xp-config";
import { getCachedCurriculum } from "@/lib/curriculum-cache";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // 1. Single source of truth: Better Auth cryptographic session resolution
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    const sessionUserId = session?.user?.id;

    if (!sessionUserId) {
      return NextResponse.json({ success: false, error: "Not authenticated" }, { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { id: sessionUserId },
    });

    if (!user) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    }

    // --- Dynamic Computations with Parallelized Query Execution ---
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const dayOfWeek = now.getDay();
    const diffToMonday = now.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const mondayDate = new Date(now);
    mondayDate.setDate(diffToMonday);
    mondayDate.setHours(0, 0, 0, 0);

    const currentMonday = new Date(mondayDate);
    const startOfGrid = new Date(currentMonday);
    startOfGrid.setDate(startOfGrid.getDate() - 77); // 12 weeks = 84 days grid

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);

    // Parallelize all independent DB operations in a single roundtrip batch
    const [
      enrollments,
      allUserProgresses,
      streak,
      rawWeeklyGoal,
      activityLogs,
      allCourses,
      rawNotifications,
      todayLearningEvents
    ] = await Promise.all([
      // 1. Course Enrollments with course & slim ordered chapter metadata
      db.enrollment.findMany({
        where: { userId: user.id },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              description: true,
              level: true,
              category: true,
              language: true,
              thumbnail: true,
              rating: true,
              chapters: {
                select: {
                  id: true,
                  title: true,
                  orderNumber: true,
                },
                orderBy: { orderNumber: "asc" }
              }
            }
          }
        },
        orderBy: { createdAt: "desc" }
      }),

      // 2. All user chapter progresses (slim projection)
      db.chapterProgress.findMany({
        where: { userId: user.id },
        select: {
          chapterId: true,
          isCompleted: true,
          quizScore: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: "desc" }
      }),

      // 3. User Streak
      calculateUserStreak(user.id),

      // 4. Weekly Goal
      db.weeklyGoal.findFirst({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" }
      }),

      // 5. Activity logs spanning the full 12-week heatmap window (slim projection)
      db.activityLog.findMany({
        where: {
          userId: user.id,
          createdAt: { gte: startOfGrid }
        },
        select: {
          actionType: true,
          metadata: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" }
      }),

      // 6. All courses catalog summary (distinct key prevents colliding with /api/courses)
      getCachedCurriculum("public_courses_catalog_summary", async () => {
        return db.course.findMany({
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            title: true,
            description: true,
            level: true,
            category: true,
            language: true,
            thumbnail: true,
            rating: true,
          }
        });
      }, 60000),

      // 7. Recent notifications (derived unread and display list from single query)
      db.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 20
      }),

      // 8. Today's learning events for daily recap
      db.learningEvent.findMany({
        where: {
          userId: user.id,
          createdAt: {
            gte: startOfDay,
            lte: endOfDay
          }
        },
        select: {
          eventType: true,
          topic: true,
          content: true,
          createdAt: true,
        },
        orderBy: { createdAt: "asc" }
      })
    ]);

    // A. Course Enrollments & New Enrollments this month
    const coursesCount = enrollments.length;
    const newThisMonth = enrollments.filter(e => new Date(e.createdAt) >= startOfMonth).length;

    // B. Chapters Completed & Total Chapters
    const totalChaptersCount = enrollments.reduce((sum, e) => sum + (e.course?.chapters?.length || 0), 0);
    const enrolledChapterIds = new Set(enrollments.flatMap(e => (e.course?.chapters || []).map(ch => ch.id)));

    const completedProgresses = allUserProgresses.filter(
      p => p.isCompleted && enrolledChapterIds.has(p.chapterId)
    );
    const uniqueCompletedChapterIds = new Set(completedProgresses.map(p => p.chapterId));
    const completedChaptersCount = uniqueCompletedChapterIds.size;
    const chaptersPercentage = totalChaptersCount > 0
      ? Math.round((completedChaptersCount / totalChaptersCount) * 100)
      : 0;

    // C. Quiz Accuracy & Quiz Improvement (in memory from allUserProgresses)
    const progressesWithQuiz = allUserProgresses
      .filter(p => typeof p.quizScore === "number" && p.quizScore > 0)
      .sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime());

    const quizScoresList = progressesWithQuiz.map(p => p.quizScore);
    const quizAccuracy = quizScoresList.length > 0
      ? Math.round(quizScoresList.reduce((sum, val) => sum + val, 0) / quizScoresList.length)
      : 0;

    let quizImprovement = 0;
    if (quizScoresList.length >= 2) {
      const mid = Math.floor(quizScoresList.length / 2);
      const firstHalf = quizScoresList.slice(0, mid);
      const secondHalf = quizScoresList.slice(mid);
      const avg1 = firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length;
      const avg2 = secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length;
      quizImprovement = Math.max(0, Math.round(avg2 - avg1));
    }

    // E. Enrolled In-Progress Courses List (Continue Learning Carousels)
    // Pre-index progresses by chapterId for O(1) lookup
    const progressByChapterId = new Map(allUserProgresses.map(p => [p.chapterId, p]));

    const continueLearningCourses = [];
    for (const enroll of enrollments) {
      if (!enroll.course) continue;

      const courseChapters = enroll.course.chapters || [];
      const courseChapterProgresses = courseChapters
        .map(ch => progressByChapterId.get(ch.id))
        .filter(Boolean);

      const completedChapters = courseChapterProgresses.filter(p => p?.isCompleted);
      const progressPercent = courseChapters.length > 0
        ? Math.round((completedChapters.length / courseChapters.length) * 100)
        : 0;

      const incompleteChapters = courseChapters.filter(
        ch => !progressByChapterId.get(ch.id)?.isCompleted
      );

      const currentChapter = incompleteChapters.length > 0
        ? incompleteChapters[0]
        : (courseChapters.length > 0 ? courseChapters[courseChapters.length - 1] : null);

      const nextChapter = incompleteChapters.length > 1 ? incompleteChapters[1] : null;

      continueLearningCourses.push({
        courseId: enroll.course.id,
        courseTitle: enroll.course.title,
        courseThumbnail: enroll.course.thumbnail,
        courseLanguage: enroll.course.language,
        progressPercent,
        completedChaptersCount: completedChapters.length,
        totalChaptersCount: courseChapters.length,
        currentChapter: currentChapter ? {
          id: currentChapter.id,
          title: currentChapter.title,
          orderNumber: currentChapter.orderNumber,
          description: currentChapter.title?.includes("Topic") ? currentChapter.title.split(":")[1]?.trim() || "Concept overview" : "Concept overview",
        } : null,
        upNext: nextChapter ? {
          title: nextChapter.title,
        } : null,
      });
    }

    // F. Learning Progress Donut Data (strictly scoped to enrolled chapters to match completedChaptersCount)
    const uniqueInProgressChapterIds = new Set(
      allUserProgresses
        .filter(p => !p.isCompleted && enrolledChapterIds.has(p.chapterId) && !uniqueCompletedChapterIds.has(p.chapterId))
        .map(p => p.chapterId)
    );
    const inProgressChaptersCount = uniqueInProgressChapterIds.size;
    const remainingChaptersCount = Math.max(0, totalChaptersCount - completedChaptersCount - inProgressChaptersCount);

    const overallProgressPercent = totalChaptersCount > 0
      ? Math.round((completedChaptersCount / totalChaptersCount) * 100)
      : 0;

    const learningProgress = {
      completedCount: completedChaptersCount,
      completedPercentage: totalChaptersCount > 0 ? Math.round((completedChaptersCount / totalChaptersCount) * 100) : 0,
      inProgressCount: inProgressChaptersCount,
      inProgressPercentage: totalChaptersCount > 0 ? Math.round((inProgressChaptersCount / totalChaptersCount) * 100) : 0,
      remainingCount: remainingChaptersCount,
      remainingPercentage: totalChaptersCount > 0 ? Math.round((remainingChaptersCount / totalChaptersCount) * 100) : 0,
      overallProgressPercent
    };

    // G. This Week's Goals & Targets
    let weeklyGoal = rawWeeklyGoal;
    if (!weeklyGoal) {
      try {
        weeklyGoal = await db.weeklyGoal.create({
          data: {
            userId: user.id,
            targetChapters: 2,
            targetQuizzes: 10,
            targetAIChats: 5
          }
        });
      } catch (goalErr) {
        console.warn("Failed to create default weekly goal:", goalErr);
      }
    }

    // Helper for consistent local YYYY-MM-DD bucketing (matches startOfDay / mondayDate local boundaries)
    const toLocalDateKey = (input: Date | string): string => {
      const dt = new Date(input);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, "0");
      const d = String(dt.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    };

    // Filter this week's activities in memory from the preloaded activityLogs
    const thisWeeksActivities = activityLogs.filter(a => new Date(a.createdAt) >= mondayDate);
    const completedChapterTitlesThisWeek = new Set<string>();
    let unnamedCompletedCountThisWeek = 0;
    for (const act of thisWeeksActivities) {
      if (act.actionType === "CHAPTER_COMPLETE") {
        try {
          const meta = act.metadata ? JSON.parse(act.metadata) : null;
          const key = meta?.chapterId || meta?.chapterTitle;
          if (key) {
            completedChapterTitlesThisWeek.add(String(key));
          } else {
            unnamedCompletedCountThisWeek += 1;
          }
        } catch {
          unnamedCompletedCountThisWeek += 1;
        }
      }
    }
    const chaptersCompletedThisWeek = completedChapterTitlesThisWeek.size + unnamedCompletedCountThisWeek;

    let quizQuestionsSolvedThisWeek = 0;
    for (const act of thisWeeksActivities) {
      if (act.actionType === "QUIZ_SUBMIT") {
        try {
          const meta = act.metadata ? JSON.parse(act.metadata) : null;
          if (meta && typeof meta.questionsCount === "number") {
            quizQuestionsSolvedThisWeek += meta.questionsCount;
          } else if (meta && typeof meta.correctCount === "number") {
            quizQuestionsSolvedThisWeek += meta.correctCount;
          }
        } catch {
          // ignore corrupted metadata without inflating counts
        }
      }
    }

    const aiChatsThisWeek = thisWeeksActivities.filter(a => a.actionType === "AI_CHAT").length;

    const weeklyGoalsData = {
      chapters: {
        current: chaptersCompletedThisWeek,
        target: weeklyGoal?.targetChapters ?? 2
      },
      quizzes: {
        current: quizQuestionsSolvedThisWeek,
        target: weeklyGoal?.targetQuizzes ?? 10
      },
      aiSessions: {
        current: aiChatsThisWeek,
        target: weeklyGoal?.targetAIChats ?? 5
      }
    };

    // H. Coding Activity Heatmap (past 12 weeks Mon-Sun)
    const targetActionTypes = new Set([
      "CHAPTER_COMPLETE", "QUIZ_SUBMIT", "CHALLENGE_SUBMIT", "AI_CHAT",
      "EDITOR_RUN", "EDITOR_EXECUTE", "EDITOR_SUBMIT", "PRACTICE_SUBMIT"
    ]);

    const editorActivityCounts: { [dateStr: string]: number } = {};
    for (const log of activityLogs) {
      if (targetActionTypes.has(log.actionType)) {
        const dateStr = toLocalDateKey(log.createdAt);
        editorActivityCounts[dateStr] = (editorActivityCounts[dateStr] || 0) + 1;
      }
    }

    const heatmapData = [];
    for (let w = 0; w < 12; w++) {
      const weekDays = [];
      for (let d = 0; d < 7; d++) {
        const targetDate = new Date(startOfGrid);
        targetDate.setDate(targetDate.getDate() + (w * 7) + d);
        const dateStr = toLocalDateKey(targetDate);
        const count = editorActivityCounts[dateStr] || 0;

        let intensity = 0;
        if (count > 0) {
          if (count <= 2) intensity = 1;
          else if (count <= 5) intensity = 2;
          else if (count <= 8) intensity = 3;
          else intensity = 4;
        }

        weekDays.push({
          date: dateStr,
          dayIndex: d,
          count,
          intensity
        });
      }
      heatmapData.push({
        weekIndex: w,
        days: weekDays
      });
    }

    // I. Recommended Courses (Logic-based in memory)
    const recommendedCourses = [];

    // Quiz reinforcement check
    for (const enroll of enrollments) {
      if (!enroll.course) continue;
      const chapterIds = new Set((enroll.course.chapters || []).map(ch => ch.id));
      if (chapterIds.size === 0) continue;

      const courseChapterProgresses = allUserProgresses.filter(
        p => chapterIds.has(p.chapterId) && typeof p.quizScore === "number" && p.quizScore > 0
      );
      const quizScores = courseChapterProgresses.map(p => p.quizScore);
      const avgQuiz = quizScores.length > 0
        ? quizScores.reduce((a, b) => a + b, 0) / quizScores.length
        : 100;

      if (avgQuiz < 70) {
        recommendedCourses.push({
          id: enroll.course.id,
          title: enroll.course.title,
          description: `⚠️ Needs Reinforcement: Your quiz accuracy is ${Math.round(avgQuiz)}%. Review chapter materials and retry quizzes to boost retention.`,
          level: enroll.course.level,
          category: enroll.course.category,
          language: enroll.course.language,
          thumbnail: enroll.course.thumbnail,
          rating: enroll.course.rating,
          badge: "Review Required"
        });
      }
    }

    // Unenrolled recommendations
    const unenrolledCourses = allCourses.filter(c => !enrollments.some(e => e.courseId === c.id));
    for (const course of unenrolledCourses) {
      recommendedCourses.push({
        id: course.id,
        title: course.title,
        description: course.description,
        level: course.level,
        category: course.category,
        language: course.language,
        thumbnail: course.thumbnail,
        rating: course.rating,
        badge: "New Release"
      });
    }

    // J. Notifications
    let notifications = rawNotifications;
    if (notifications.length === 0) {
      const defaultNotifs = [
        {
          userId: user.id,
          title: "Welcome to KnowledgeStream AI! 🚀",
          message: "Start learning from our industry-grade curricula in C, C++, Python, and Java.",
          read: false
        },
        {
          userId: user.id,
          title: "Setup Weekly Learning Goals 🎯",
          message: "Go to your dashboard targets to customize your weekly path parameters.",
          read: false
        }
      ];
      try {
        await db.notification.createMany({ data: defaultNotifs });
        notifications = await db.notification.findMany({
          where: { userId: user.id },
          orderBy: { createdAt: "desc" },
          take: 8
        });
      } catch (notifErr) {
        console.warn("Notification init notice:", notifErr);
      }
    }

    const unreadNotifications = notifications.filter(n => !n.read);
    const notificationsList = notifications.slice(0, 8);

    // L. Daily Learning Recap
    const dailyEventCounts = {
      total: todayLearningEvents.length,
      questions: todayLearningEvents.filter(e => e.eventType === "QUESTION").length,
      mistakes: todayLearningEvents.filter(e => e.eventType === "MISTAKE").length,
      corrections: todayLearningEvents.filter(e => e.eventType === "CORRECTION").length,
      practice: todayLearningEvents.filter(e => e.eventType === "PRACTICE").length,
      explanations: todayLearningEvents.filter(e => e.eventType === "EXPLANATION").length,
      examples: todayLearningEvents.filter(e => e.eventType === "EXAMPLE").length,
      visual: todayLearningEvents.filter(e => e.eventType === "VISUAL").length,
      answers: todayLearningEvents.filter(e => e.eventType === "ANSWER").length,
    };

    const topicsStudied = Array.from(
      new Set(
        todayLearningEvents
          .map(e => e.topic?.trim())
          .filter(Boolean)
      )
    );

    const dailyMistakes = todayLearningEvents
      .filter(e => e.eventType === "MISTAKE")
      .map(e => ({
        topic: e.topic,
        content: e.content,
        createdAt: e.createdAt,
      }));

    const dailyCorrections = todayLearningEvents
      .filter(e => e.eventType === "CORRECTION")
      .map(e => ({
        topic: e.topic,
        content: e.content,
        createdAt: e.createdAt,
      }));

    const dailyPractice = todayLearningEvents
      .filter(e => e.eventType === "PRACTICE")
      .map(e => ({
        topic: e.topic,
        content: e.content,
        createdAt: e.createdAt,
      }));

    const mistakeTopics = Array.from(
      new Set(
        dailyMistakes
          .map(item => item.topic?.trim())
          .filter(Boolean)
      )
    );

    const practicedTopics = Array.from(
      new Set(
        dailyPractice
          .map(item => item.topic?.trim())
          .filter(Boolean)
      )
    );

    const dailyRecap = {
      date: toLocalDateKey(startOfDay),
      events: dailyEventCounts,
      topicsStudied,
      topicsCount: topicsStudied.length,
      mistakes: dailyMistakes,
      corrections: dailyCorrections,
      practice: dailyPractice,
      strengths: practicedTopics,
      weakConcepts: mistakeTopics,
      hasActivity: todayLearningEvents.length > 0,
      summary:
        todayLearningEvents.length === 0
          ? "No learning activity recorded today yet."
          : `You studied ${topicsStudied.length} topic${
              topicsStudied.length === 1 ? "" : "s"
            } today and recorded ${
              todayLearningEvents.length
            } learning activit${
              todayLearningEvents.length === 1 ? "y" : "ies"
            }.`,
    };

    // K. Profile Widget Progress (Unified Gamification Engine)
    const userXp = typeof user.xp === "number" ? user.xp : 0;
    const levelInfo = calculateLevelFromLifetimeXp(userXp);

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        country: user.country,
        level: levelInfo.level,
        xp: userXp,
        levelProgressXp: levelInfo.levelProgressXp,
        targetXp: levelInfo.targetXp,
      },
      stats: {
        coursesCount,
        newThisMonth,
        completedChaptersCount,
        totalChaptersCount,
        chaptersPercentage,
        quizAccuracy,
        quizImprovement,
        streak
      },
      continueLearning: continueLearningCourses[0] || null,
      continueLearningCourses,
      learningProgress,
      weeklyGoals: weeklyGoalsData,
      heatmap: heatmapData,
      dailyRecap,
      recommended: recommendedCourses,
      notifications: {
        unreadCount: unreadNotifications.length,
        list: notificationsList.map(n => ({
          id: n.id,
          title: n.title,
          message: n.message,
          read: n.read,
          createdAt: n.createdAt
        }))
      }
    });

  } catch (error: unknown) {
    console.error("Dashboard API Error:", error);
    const err = error as { message?: string };
    return NextResponse.json({ success: false, error: err?.message || "Failed to compile dashboard metrics." }, { status: 500 });
  }
}
