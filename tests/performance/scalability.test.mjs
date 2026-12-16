import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, "../..");
const { PrismaClient } = require(path.join(ROOT, "src/generated/client"));
const budgets = JSON.parse(
  fs.readFileSync(path.join(ROOT, "tests/performance/perf-budgets.config.json"), "utf8")
);

const INDEX_STATEMENTS = [
  `CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"("role")`,
  `CREATE INDEX IF NOT EXISTS "User_collegeId_idx" ON "User"("collegeId")`,
  `CREATE INDEX IF NOT EXISTS "User_createdAt_idx" ON "User"("createdAt")`,
  `CREATE INDEX IF NOT EXISTS "User_lastActiveDate_idx" ON "User"("lastActiveDate")`,
  `CREATE INDEX IF NOT EXISTS "ChapterProgress_userId_isCompleted_idx" ON "ChapterProgress"("userId", "isCompleted")`,
  `CREATE INDEX IF NOT EXISTS "ChapterProgress_isCompleted_updatedAt_idx" ON "ChapterProgress"("isCompleted", "updatedAt")`,
  `CREATE INDEX IF NOT EXISTS "Enrollment_userId_createdAt_idx" ON "Enrollment"("userId", "createdAt")`,
  `CREATE INDEX IF NOT EXISTS "Enrollment_courseId_idx" ON "Enrollment"("courseId")`,
  `CREATE INDEX IF NOT EXISTS "ActivityLog_userId_createdAt_idx" ON "ActivityLog"("userId", "createdAt")`,
  `CREATE INDEX IF NOT EXISTS "ActivityLog_actionType_createdAt_idx" ON "ActivityLog"("actionType", "createdAt")`,
  `CREATE INDEX IF NOT EXISTS "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt")`,
];

async function seedSyntheticScale(prisma, studentCount) {
  const colleges = await prisma.college.findMany({ select: { id: true, name: true } });
  const courses = await prisma.course.findMany({
    select: { id: true, chapters: { select: { id: true } } },
  });
  const baseCourseId = courses[0]?.id;
  const baseChapterIds = courses[0]?.chapters.map((c) => c.id) || [];

  const CHUNK = 500;
  const now = Date.now();

  for (let start = 0; start < studentCount; start += CHUNK) {
    const end = Math.min(studentCount, start + CHUNK);
    const users = [];
    const enrollments = [];
    const progresses = [];
    const xpTxs = [];
    const activities = [];
    const subs = [];

    for (let i = start; i < end; i++) {
      const uid = `syn-u-${studentCount}-${i}`;
      const col = colleges[i % colleges.length];
      users.push({
        id: uid,
        name: `Synthetic Student ${i}`,
        email: `syn.${studentCount}.${i}@example.test`,
        role: "Student",
        college: col?.name || "Test College",
        collegeId: col?.id || null,
        xp: (i * 37) % 5000,
        level: ((i * 37) % 10) + 1,
        currentStreak: i % 15,
        lastActiveDate: new Date(now - (i % 48) * 3600 * 1000),
        createdAt: new Date(now - (i % 60) * 86400 * 1000),
      });

      if (baseCourseId) {
        enrollments.push({
          id: `syn-e-${studentCount}-${i}`,
          userId: uid,
          courseId: baseCourseId,
          paidAmount: 0,
          paymentId: `syn_pay_${i}`,
          progress: 25,
        });
      }

      if (baseChapterIds.length > 0) {
        progresses.push({
          id: `syn-p-${studentCount}-${i}`,
          userId: uid,
          chapterId: baseChapterIds[0],
          isCompleted: true,
          quizScore: 85,
        });
      }

      xpTxs.push({
        id: `syn-x-${studentCount}-${i}`,
        userId: uid,
        amount: ((i * 37) % 500) + 50,
        source: i % 3 === 0 ? "challenge_solved" : "chapter_complete",
        courseId: baseCourseId || null,
      });

      // 3 activity logs per student (30,000 logs at 10k students)
      for (let a = 0; a < 3; a++) {
        activities.push({
          id: `syn-a-${studentCount}-${i}-${a}`,
          userId: uid,
          actionType: a === 0 ? "HEARTBEAT" : "CHAPTER_COMPLETE",
          createdAt: new Date(now - (a + (i % 14)) * 86400 * 1000),
        });
      }

      if (i % 4 === 0) {
        subs.push({
          id: `syn-s-${studentCount}-${i}`,
          userId: uid,
          plan: i % 8 === 0 ? "PRO" : "BASIC",
          status: "ACTIVE",
          durationMonths: 1,
          endDate: new Date(now + 30 * 86400 * 1000),
          baseAmount: i % 8 === 0 ? 1000 : 420,
          totalAmount: i % 8 === 0 ? 1199 : 499,
          paymentId: `pay_test_syn_${studentCount}_${i}`,
        });
      }
    }

    await prisma.user.createMany({ data: users });
    if (enrollments.length) await prisma.enrollment.createMany({ data: enrollments });
    if (progresses.length) await prisma.chapterProgress.createMany({ data: progresses });
    await prisma.xpTransaction.createMany({ data: xpTxs });
    await prisma.activityLog.createMany({ data: activities });
    if (subs.length) await prisma.subscription.createMany({ data: subs });
  }
}

async function runWorkloads(prisma, targetUserId) {
  const now = new Date();
  const startOfGrid = new Date(now.getTime() - 84 * 86400 * 1000);
  const streakLookback = new Date(now.getTime() - 365 * 86400 * 1000);

  // 1. Optimized Leaderboard top-10 + requesting user
  const tLb0 = performance.now();
  const [xpGrouped, allUsers, challengeGrouped] = await Promise.all([
    prisma.xpTransaction.groupBy({ by: ["userId"], _sum: { amount: true } }),
    prisma.user.findMany({
      select: { id: true, name: true, image: true, currentStreak: true, college: true, xp: true },
    }),
    prisma.xpTransaction.groupBy({
      by: ["userId"],
      where: { source: "challenge_solved" },
      _count: { id: true },
    }),
  ]);
  const topUsers = allUsers
    .sort((a, b) => (b.xp ?? 0) - (a.xp ?? 0))
    .slice(0, 10)
    .map((u) => u.id);
  if (targetUserId && !topUsers.includes(targetUserId)) topUsers.push(targetUserId);
  await Promise.all([
    prisma.chapterProgress.groupBy({
      by: ["userId"],
      where: { userId: { in: topUsers }, isCompleted: true },
      _count: { id: true },
    }),
    prisma.activityLog.findMany({
      where: { userId: { in: topUsers }, createdAt: { gte: streakLookback } },
      select: { userId: true, createdAt: true },
    }),
  ]);
  const leaderboardMs = Math.round(performance.now() - tLb0);

  // 2. Student Dashboard query batch
  const tDash0 = performance.now();
  await Promise.all([
    prisma.enrollment.findMany({
      where: { userId: targetUserId },
      include: {
        course: {
          select: { id: true, title: true, chapters: { select: { id: true, title: true, orderNumber: true } } },
        },
      },
    }),
    prisma.chapterProgress.findMany({
      where: { userId: targetUserId },
      select: { chapterId: true, isCompleted: true, quizScore: true, updatedAt: true },
    }),
    prisma.activityLog.findMany({
      where: { userId: targetUserId, createdAt: { gte: startOfGrid } },
      select: { actionType: true, metadata: true, createdAt: true },
    }),
    prisma.notification.findMany({
      where: { userId: targetUserId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);
  const dashboardMs = Math.round(performance.now() - tDash0);

  // 3. Subscriptions admin page-20 hydration
  const tSub0 = performance.now();
  const subs = await prisma.subscription.findMany({
    select: { id: true, userId: true, plan: true, status: true, totalAmount: true, endDate: true, orderId: true, paymentId: true },
    orderBy: { createdAt: "desc" },
  });
  const pagedUserIds = Array.from(new Set(subs.slice(0, 20).map((s) => s.userId)));
  if (pagedUserIds.length > 0) {
    await prisma.chapterProgress.findMany({
      where: { userId: { in: pagedUserIds }, isCompleted: true },
      select: { userId: true, chapterId: true },
    });
  }
  const subscriptionsPageMs = Math.round(performance.now() - tSub0);

  // 4. Colleges aggregation (Map O(N))
  const tCol0 = performance.now();
  const [colleges, colUsers] = await Promise.all([
    prisma.college.findMany({ select: { id: true, name: true } }),
    prisma.user.findMany({ select: { collegeId: true, college: true, role: true } }),
  ]);
  const byId = new Map(colleges.map((c) => [c.id, 0]));
  const byName = new Map(colleges.map((c) => [c.name.toLowerCase().trim(), c.id]));
  for (const u of colUsers) {
    const cid = u.collegeId && byId.has(u.collegeId) ? u.collegeId : u.college ? byName.get(u.college.toLowerCase().trim()) : null;
    if (cid) byId.set(cid, (byId.get(cid) || 0) + 1);
  }
  const collegesListMs = Math.round(performance.now() - tCol0);

  return { leaderboardMs, dashboardMs, subscriptionsPageMs, collegesListMs, totalUsers: allUsers.length, xpGroups: xpGrouped.length, challengeGroups: challengeGrouped.length };
}

async function run() {
  const srcDb = path.join(ROOT, "prisma/dev.db");
  assert.ok(fs.existsSync(srcDb), "Isolated dev.db template must exist");

  const results = [];
  for (const scale of [100, 1000, 10000]) {
    const tmpDb = path.join(os.tmpdir(), `ksai-scale-${scale}-${crypto.randomUUID().slice(0, 8)}.db`);
    fs.copyFileSync(srcDb, tmpDb);
    const prisma = new PrismaClient({
      datasources: { db: { url: "file:" + tmpDb.replace(/\\/g, "/") } },
    });

    try {
      await seedSyntheticScale(prisma, scale);
      const targetUserId = `syn-u-${scale}-0`;

      // Warmup
      await runWorkloads(prisma, targetUserId);
      const unindexed = await runWorkloads(prisma, targetUserId);

      // Apply proposed performance indexes in isolated temp DB
      for (const sql of INDEX_STATEMENTS) {
        await prisma.$executeRawUnsafe(sql);
      }
      const indexed = await runWorkloads(prisma, targetUserId);

      results.push({ scale, unindexed, indexed });
      console.log(JSON.stringify({ scale, unindexed, indexed }));
    } finally {
      await prisma.$disconnect();
      try { fs.unlinkSync(tmpDb); } catch {}
    }
  }

  const s10k = results.find((r) => r.scale === 10000).indexed;
  assert.ok(s10k.leaderboardMs <= budgets.scalability10kBudgets.maxLeaderboardMs, `10k leaderboard ${s10k.leaderboardMs}ms > ${budgets.scalability10kBudgets.maxLeaderboardMs}ms`);
  assert.ok(s10k.dashboardMs <= budgets.scalability10kBudgets.maxDashboardMs, `10k dashboard ${s10k.dashboardMs}ms > ${budgets.scalability10kBudgets.maxDashboardMs}ms`);
  assert.ok(s10k.subscriptionsPageMs <= budgets.scalability10kBudgets.maxSubscriptionsPageMs, `10k subscriptions ${s10k.subscriptionsPageMs}ms > ${budgets.scalability10kBudgets.maxSubscriptionsPageMs}ms`);
  assert.ok(s10k.collegesListMs <= budgets.scalability10kBudgets.maxCollegesListMs, `10k colleges ${s10k.collegesListMs}ms > ${budgets.scalability10kBudgets.maxCollegesListMs}ms`);
  console.log("SCALABILITY_100_1K_10K_PASSED=true");
}

run().catch((e) => {
  console.error("SCALABILITY TEST FAILED:", e);
  process.exit(1);
});
