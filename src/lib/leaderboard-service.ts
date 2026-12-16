import { db } from "@/lib/db";

export type LeaderboardScope = "global" | "course" | "college";
export type LeaderboardWindow = "weekly" | "monthly" | "alltime";

export interface LeaderboardUserEntry {
  rank: number;
  userId: string;
  name: string;
  avatar: string | null;
  xp: number;
  streak: number;
  challengesSolved: number;
  completionPct: number;
  college?: string | null;
}

export interface LeaderboardResponse {
  success: boolean;
  scope: LeaderboardScope;
  window: LeaderboardWindow;
  courseId?: string | null;
  college?: string | null;
  isSnapshot: boolean;
  period: {
    start: Date | null;
    end: Date | null;
  };
  top10: LeaderboardUserEntry[];
  currentUser: LeaderboardUserEntry | null;
  totalParticipants: number;
}

/**
 * Calculates standard UTC week range (Monday 00:00:00.000Z to Sunday 23:59:59.999Z).
 */
export function getUtcWeekRange(date: Date = new Date()): { weekStart: Date; weekEnd: Date } {
  const d = new Date(date);
  const day = d.getUTCDay();
  // UTC Day: 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const diffToMonday = day === 0 ? -6 : 1 - day;

  const weekStart = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + diffToMonday, 0, 0, 0, 0)
  );
  const weekEnd = new Date(
    Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() + 6, 23, 59, 59, 999)
  );

  return { weekStart, weekEnd };
}

/**
 * Calculates standard UTC month range (1st of month 00:00:00.000Z to last day of month 23:59:59.999Z).
 */
export function getUtcMonthRange(date: Date = new Date()): { monthStart: Date; monthEnd: Date } {
  const d = new Date(date);
  const monthStart = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1, 0, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 23, 59, 59, 999));
  return { monthStart, monthEnd };
}

/**
 * Freezes and persists top rankings for a completed week into WeeklyLeaderboardSnapshot.
 * 
 * DESIGN DECISION — LAZY ON-READ CHECK + CRON ENDPOINT:
 * We implement a lazy on-read check combined with an explicit lock endpoint.
 * When a request for a past week arrives (or when current week passes its weekEnd date),
 * if no locked WeeklyLeaderboardSnapshot exists for that week, the server computes the final
 * top rankings and writes them with `locked = true`. Future requests for that week read directly
 * from the frozen snapshot, ensuring immutable results without requiring background cron infrastructure.
 */
export async function lockWeekSnapshot(weekStart: Date, weekEnd: Date) {
  // Check if snapshot already exists and is locked
  const existingSnapshot = await db.weeklyLeaderboardSnapshot.findFirst({
    where: {
      weekStart: { equals: weekStart },
      locked: true,
    },
  });

  if (existingSnapshot) {
    return true; // Already locked
  }

  // Compute final rankings for ALL participants who earned XP in the week window
  const allRankings = await computeLeaderboardData({
    scope: "global",
    window: "weekly",
    dateStart: weekStart,
    dateEnd: weekEnd,
    limit: Number.MAX_SAFE_INTEGER,
    includeActivityDetails: false,
  });

  // Write all rankings into WeeklyLeaderboardSnapshot
  if (allRankings.entries.length > 0) {
    await db.weeklyLeaderboardSnapshot.createMany({
      data: allRankings.entries.map((entry) => ({
        weekStart,
        weekEnd,
        userId: entry.userId,
        rank: entry.rank,
        xp: entry.xp,
        locked: true,
        createdAt: new Date(),
      })),
    });
  }

  return true;
}

interface ComputeParams {
  scope: LeaderboardScope;
  window: LeaderboardWindow;
  courseId?: string | null;
  college?: string | null;
  dateStart?: Date | null;
  dateEnd?: Date | null;
  limit?: number;
  requestingUserId?: string | null;
  includeActivityDetails?: boolean;
}

/**
 * Computes live or windowed leaderboard rankings by summing XpTransaction records.
 */
export async function computeLeaderboardData({
  scope,
  window,
  courseId,
  college,
  dateStart,
  dateEnd,
  limit = 50,
  requestingUserId = null,
  includeActivityDetails = true,
}: ComputeParams) {
  // 1. Build date filter for XpTransaction
  const dateFilter: any = {};
  if (dateStart) dateFilter.gte = dateStart;
  if (dateEnd) dateFilter.lte = dateEnd;

  // 2. Build scope filter for XpTransaction
  const txWhere: any = {};
  if (Object.keys(dateFilter).length > 0) {
    txWhere.createdAt = dateFilter;
  }
  if (scope === "course" && courseId) {
    txWhere.courseId = courseId;
  }
  if (scope === "college" && college) {
    txWhere.user = { college: college };
  }

  const userWhere: any = {};
  if (scope === "college" && college) {
    userWhere.college = college;
  }

  const challengeWhere = {
    ...txWhere,
    source: "challenge_solved",
  };

  // Run independent queries in parallel (instead of sequential roundtrips)
  const [xpGrouped, allUsers, challengeGrouped, totalChapters] = await Promise.all([
    db.xpTransaction.groupBy({
      by: ["userId"],
      where: txWhere,
      _sum: { amount: true },
    }),
    db.user.findMany({
      where: userWhere,
      select: {
        id: true,
        name: true,
        image: true,
        currentStreak: true,
        college: true,
        xp: true,
      },
    }),
    db.xpTransaction.groupBy({
      by: ["userId"],
      where: challengeWhere,
      _count: { id: true },
    }),
    scope === "course" && courseId
      ? db.chapter.count({ where: { courseId } })
      : db.chapter.count(),
  ]);

  const txXpMap = new Map<string, number>();
  for (const x of xpGrouped) {
    txXpMap.set(x.userId, x._sum.amount ?? 0);
  }

  const challengeMap = new Map<string, number>();
  for (const c of challengeGrouped) {
    challengeMap.set(c.userId, c._count.id);
  }

  // Rank users by XP first so heavy progress & streak queries only hydrate the visible Top N + requesting user
  const preliminary = allUsers
    .map((u) => {
      const txXp = txXpMap.get(u.id) ?? 0;
      const xp = window !== "alltime" && txXp > 0 ? txXp : (u.xp ?? 0);
      return { u, xp };
    })
    .sort((a, b) => b.xp - a.xp);

  const visibleLimit = Math.max(1, limit);
  const topSlice = preliminary.slice(0, visibleLimit);
  const targetUserIdSet = new Set<string>(topSlice.map((item) => item.u.id));
  if (requestingUserId) {
    targetUserIdSet.add(requestingUserId);
  }
  const targetUserIds = Array.from(targetUserIdSet);
  const streakLookback = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);

  // Hydrate completed chapter counts & bounded activity logs ONLY for targetUserIds (O(1) vs O(N) at 10k users)
  const [completedProgresses, recentActivityLogs] =
    includeActivityDetails && targetUserIds.length > 0
      ? await Promise.all([
          db.chapterProgress.groupBy({
            by: ["userId"],
            where: {
              userId: { in: targetUserIds },
              isCompleted: true,
              ...(scope === "course" && courseId ? { chapter: { courseId } } : {}),
            },
            _count: { id: true },
          }),
          db.activityLog.findMany({
            where: {
              userId: { in: targetUserIds },
              createdAt: { gte: streakLookback },
            },
            select: { userId: true, createdAt: true },
          }),
        ])
      : [[], []];

  const completedMap = new Map<string, number>();
  for (const p of completedProgresses) {
    completedMap.set(p.userId, p._count.id);
  }

  // Group activity dates by userId and compute UTC consecutive daily streaks in memory
  const userDateSets = new Map<string, Set<string>>();
  for (const log of recentActivityLogs) {
    let set = userDateSets.get(log.userId);
    if (!set) {
      set = new Set<string>();
      userDateSets.set(log.userId, set);
    }
    set.add(new Date(log.createdAt).toISOString().split("T")[0]);
  }

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split("T")[0];

  const userStreakMap = new Map<string, number>();
  if (includeActivityDetails) {
    for (const id of targetUserIds) {
      const activeDateSet = userDateSets.get(id);
      if (!activeDateSet || activeDateSet.size === 0) {
        userStreakMap.set(id, 0);
        continue;
      }
      let checkDate: Date;
      if (activeDateSet.has(todayStr)) {
        checkDate = new Date(today);
      } else if (activeDateSet.has(yesterdayStr)) {
        checkDate = new Date(yesterday);
      } else {
        userStreakMap.set(id, 0);
        continue;
      }
      let streak = 0;
      while (true) {
        const checkStr = checkDate.toISOString().split("T")[0];
        if (activeDateSet.has(checkStr)) {
          streak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
      userStreakMap.set(id, streak);
    }
  }

  // 7. Assemble ranked entries for target users (plus rank positions across all participants)
  const reqIdx = requestingUserId
    ? preliminary.findIndex((item) => item.u.id === requestingUserId)
    : -1;

  const entries: LeaderboardUserEntry[] = topSlice.map(({ u, xp }, index) => {
    const challengesSolved = challengeMap.get(u.id) ?? 0;
    const completedCount = completedMap.get(u.id) ?? 0;
    const completionPct = totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0;
    const streak = userStreakMap.get(u.id) ?? (u.currentStreak ?? 0);

    return {
      rank: index + 1,
      userId: u.id,
      name: u.name ?? "Student Coder",
      avatar: u.image ?? null,
      xp,
      streak,
      challengesSolved,
      completionPct,
      college: u.college ?? null,
    };
  });

  if (reqIdx >= visibleLimit && requestingUserId) {
    const { u, xp } = preliminary[reqIdx];
    const completedCount = completedMap.get(u.id) ?? 0;
    entries.push({
      rank: reqIdx + 1,
      userId: u.id,
      name: u.name ?? "Student Coder",
      avatar: u.image ?? null,
      xp,
      streak: userStreakMap.get(u.id) ?? (u.currentStreak ?? 0),
      challengesSolved: challengeMap.get(u.id) ?? 0,
      completionPct: totalChapters > 0 ? Math.round((completedCount / totalChapters) * 100) : 0,
      college: u.college ?? null,
    });
  }

  return {
    entries,
    totalParticipants: preliminary.length,
  };
}

/**
 * Main function to retrieve leaderboard data according to scope, window, and user session.
 */
export async function getLeaderboardData({
  scope,
  window,
  courseId,
  college,
  requestingUserId,
  targetWeekDate,
}: {
  scope: LeaderboardScope;
  window: LeaderboardWindow;
  courseId?: string | null;
  college?: string | null;
  requestingUserId?: string | null;
  targetWeekDate?: Date | null;
}): Promise<LeaderboardResponse> {
  const now = new Date();
  let dateStart: Date | null = null;
  let dateEnd: Date | null = null;
  let isSnapshot = false;

  // Determine date ranges based on window
  if (window === "weekly") {
    const weekRange = getUtcWeekRange(targetWeekDate || now);
    dateStart = weekRange.weekStart;
    dateEnd = weekRange.weekEnd;

    // Check if requested week is past its end date
    if (now > dateEnd) {
      // Lazy check: Ensure frozen snapshot exists for this closed week
      await lockWeekSnapshot(dateStart, dateEnd);
      isSnapshot = true;
    }
  } else if (window === "monthly") {
    const monthRange = getUtcMonthRange(now);
    dateStart = monthRange.monthStart;
    dateEnd = monthRange.monthEnd;
  }

  // If reading from locked WeeklyLeaderboardSnapshot (for closed global weekly leaderboard)
  if (isSnapshot && scope === "global") {
    const snapshots = await db.weeklyLeaderboardSnapshot.findMany({
      where: {
        weekStart: { equals: dateStart! },
        locked: true,
      },
      orderBy: { rank: "asc" },
      take: 10,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            currentStreak: true,
            college: true,
          },
        },
      },
    });

    if (snapshots.length > 0) {
      const top10: LeaderboardUserEntry[] = snapshots.map((s) => ({
        rank: s.rank,
        userId: s.userId,
        name: s.user.name,
        avatar: s.user.image,
        xp: s.xp,
        streak: s.user.currentStreak,
        challengesSolved: 0, // Snapshot stores frozen rank & XP
        completionPct: 0,
        college: s.user.college,
      }));

      // Check current user in snapshot or live
      let currentUserEntry: LeaderboardUserEntry | null = null;
      if (requestingUserId) {
        const foundInTop10 = top10.find((item) => item.userId === requestingUserId);
        if (foundInTop10) {
          currentUserEntry = foundInTop10;
        } else {
          const userSnap = await db.weeklyLeaderboardSnapshot.findFirst({
            where: {
              weekStart: { equals: dateStart! },
              userId: requestingUserId,
              locked: true,
            },
            include: { user: true },
          });

          if (userSnap) {
            currentUserEntry = {
              rank: userSnap.rank,
              userId: userSnap.userId,
              name: userSnap.user.name,
              avatar: userSnap.user.image,
              xp: userSnap.xp,
              streak: userSnap.user.currentStreak,
              challengesSolved: 0,
              completionPct: 0,
              college: userSnap.user.college,
            };
          }
        }
      }

      const totalParticipants = await db.weeklyLeaderboardSnapshot.count({
        where: {
          weekStart: { equals: dateStart! },
          locked: true,
        },
      });

      return {
        success: true,
        scope,
        window,
        courseId,
        college,
        isSnapshot: true,
        period: { start: dateStart, end: dateEnd },
        top10,
        currentUser: currentUserEntry,
        totalParticipants,
      };
    }
  }

  // Live computation for current week, monthly, all-time, or specific course/college scopes
  const { entries, totalParticipants } = await computeLeaderboardData({
    scope,
    window,
    courseId,
    college,
    dateStart,
    dateEnd,
    limit: 10,
    requestingUserId,
  });

  const top10 = entries.slice(0, 10);

  // Compute requesting user's entry if outside top 10
  let currentUserEntry: LeaderboardUserEntry | null = null;
  if (requestingUserId) {
    const inTop10 = top10.find((e) => e.userId === requestingUserId);
    if (inTop10) {
      currentUserEntry = inTop10;
    } else {
      const inEntries = entries.find((e) => e.userId === requestingUserId);
      if (inEntries) {
        currentUserEntry = inEntries;
      } else {
        // User has 0 XP in this window/scope
        const reqUser = await db.user.findUnique({
          where: { id: requestingUserId },
          select: {
            id: true,
            name: true,
            image: true,
            currentStreak: true,
            college: true,
          },
        });
        if (reqUser) {
          currentUserEntry = {
            rank: totalParticipants + 1,
            userId: reqUser.id,
            name: reqUser.name,
            avatar: reqUser.image,
            xp: 0,
            streak: reqUser.currentStreak,
            challengesSolved: 0,
            completionPct: 0,
            college: reqUser.college,
          };
        }
      }
    }
  }

  return {
    success: true,
    scope,
    window,
    courseId,
    college,
    isSnapshot: false,
    period: { start: dateStart, end: dateEnd },
    top10,
    currentUser: currentUserEntry,
    totalParticipants,
  };
}
