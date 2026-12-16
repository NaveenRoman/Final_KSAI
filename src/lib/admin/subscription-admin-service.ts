import { db } from "@/lib/db";
import { resolveSubjectLabel } from "@/lib/subscription-config";
import {
  SubscriptionItem,
  SummaryStats,
} from "@/components/admin/SubscriptionManagementClient";

export interface GetSubscriptionsAdminOptions {
  search?: string;
  plan?: string;
  status?: string;
  timeframe?: string;
  page?: number;
  pageSize?: number;
}

export interface AdminSubscriptionsDataResult {
  subscriptions: SubscriptionItem[];
  summaryStats: SummaryStats;
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export async function getAdminSubscriptionsData(
  options: GetSubscriptionsAdminOptions = {}
): Promise<AdminSubscriptionsDataResult> {
  const {
    search = "",
    plan = "ALL",
    status = "ALL",
    timeframe = "all",
    page = 1,
    pageSize = 20,
  } = options;

  const now = new Date();

  // 1. Compute timeframe boundary
  let dateFilter: Date | undefined;
  if (timeframe === "today") {
    dateFilter = new Date();
    dateFilter.setHours(0, 0, 0, 0);
  } else if (timeframe === "7d") {
    dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  } else if (timeframe === "30d") {
    dateFilter = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  } else if (timeframe === "3m") {
    dateFilter = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  } else if (timeframe === "1y") {
    dateFilter = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000);
  }

  // 2. Fetch subscription rows (courses loaded once; heavy order/progress hydration scoped to paginated page)
  const [allSubs, allCourses] = await Promise.all([
    db.subscription.findMany({
      where: dateFilter ? { createdAt: { gte: dateFilter } } : undefined,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
    db.course.findMany({
      select: {
        id: true,
        title: true,
        language: true,
        chapters: { select: { id: true } },
      },
    }),
  ]);

  // 3. Compute effective status, summary stats, and apply filters BEFORE hydrating page items
  const userSubsMap = new Map<string, typeof allSubs>();
  let activeCount = 0;
  let expiredCount = 0;
  let proCount = 0;
  let basicCount = 0;
  let totalRevenue = 0;

  const resolveStatus = (sub: typeof allSubs[number]): "ACTIVE" | "EXPIRED" | "UPGRADED" | "CANCELLED" => {
    if (sub.status === "CANCELLED") return "CANCELLED";
    if (sub.status === "UPGRADED") return "UPGRADED";
    if (new Date(sub.endDate) < now || sub.status === "EXPIRED") return "EXPIRED";
    return "ACTIVE";
  };

  for (const sub of allSubs) {
    const list = userSubsMap.get(sub.userId) || [];
    list.push(sub);
    userSubsMap.set(sub.userId, list);

    const eff = resolveStatus(sub);
    if (eff === "ACTIVE") activeCount++;
    else if (eff === "EXPIRED") expiredCount++;
    if (sub.plan === "PRO") proCount++;
    else if (sub.plan === "BASIC") basicCount++;
    totalRevenue += sub.totalAmount || 0;
  }

  const totalCount = allSubs.length;
  const planFilterUpper = plan.toUpperCase();
  const statusFilterUpper = status.toUpperCase();
  const cleanSearch = search.trim().toLowerCase();

  const filteredSubs = allSubs.filter((sub) => {
    if (plan !== "ALL" && sub.plan !== planFilterUpper) return false;
    if (status !== "ALL" && resolveStatus(sub) !== statusFilterUpper) return false;
    if (cleanSearch) {
      const nameMatch = (sub.user?.name || "").toLowerCase().includes(cleanSearch);
      const emailMatch = (sub.user?.email || "").toLowerCase().includes(cleanSearch);
      const idMatch = sub.userId.toLowerCase().includes(cleanSearch);
      const orderMatch = (sub.orderId || "").toLowerCase().includes(cleanSearch);
      const payMatch = (sub.paymentId || "").toLowerCase().includes(cleanSearch);
      if (!nameMatch && !emailMatch && !idMatch && !orderMatch && !payMatch) return false;
    }
    return true;
  });

  const totalFiltered = filteredSubs.length;
  const totalPages = Math.ceil(totalFiltered / pageSize) || 1;
  const pagedSubs = filteredSubs.slice((page - 1) * pageSize, page * pageSize);

  // 4. Hydrate paymentOrders and completed chapterProgresses ONLY for the paginated slice (O(pageSize))
  const pagedUserIds = Array.from(new Set(pagedSubs.map((s) => s.userId)));
  const pagedFamilySubs = pagedSubs.flatMap((s) => userSubsMap.get(s.userId) || [s]);
  const pagedOrderIds = Array.from(new Set(pagedFamilySubs.map((s) => s.orderId).filter(Boolean) as string[]));
  const pagedPaymentIds = Array.from(new Set(pagedFamilySubs.map((s) => s.paymentId).filter(Boolean) as string[]));

  const [paymentOrders, pagedCompletedProgresses] = await Promise.all([
    pagedOrderIds.length > 0 || pagedPaymentIds.length > 0
      ? db.paymentOrder.findMany({
          where: {
            OR: [
              ...(pagedOrderIds.length > 0 ? [{ orderId: { in: pagedOrderIds } }] : []),
              ...(pagedPaymentIds.length > 0 ? [{ paymentId: { in: pagedPaymentIds } }] : []),
            ],
          },
          select: {
            orderId: true,
            paymentId: true,
            receipt: true,
            status: true,
            metadata: true,
          },
        })
      : [],
    pagedUserIds.length > 0
      ? db.chapterProgress.findMany({
          where: {
            userId: { in: pagedUserIds },
            isCompleted: true,
          },
          select: { userId: true, chapterId: true },
        })
      : [],
  ]);

  const orderMap = new Map<string, typeof paymentOrders[number]>();
  paymentOrders.forEach((po) => {
    if (po.orderId) orderMap.set(po.orderId, po);
    if (po.paymentId) orderMap.set(po.paymentId, po);
  });

  const courseIdMap = new Map(allCourses.map((c) => [c.id, c]));
  const userCompletedChaptersMap = new Map<string, Set<string>>();
  for (const cp of pagedCompletedProgresses) {
    let set = userCompletedChaptersMap.get(cp.userId);
    if (!set) {
      set = new Set<string>();
      userCompletedChaptersMap.set(cp.userId, set);
    }
    set.add(cp.chapterId);
  }

  // 5. Enrich only the current page (max pageSize rows)
  const paginated: SubscriptionItem[] = pagedSubs.map((sub) => {
      const po =
        (sub.orderId ? orderMap.get(sub.orderId) : null) ||
        (sub.paymentId ? orderMap.get(sub.paymentId) : null);

      let metadata: {
        courseIds?: string[];
        subject?: string;
        targetCourse?: string;
        isUpgrade?: boolean;
        previousSubscriptionId?: string;
        unusedCredit?: number;
        originalBasicTotal?: number;
        upgradeExplanation?: string;
      } = {};
      if (po?.metadata) {
        try {
          metadata = JSON.parse(po.metadata);
        } catch {}
      }

      const computedStatus = resolveStatus(sub);

      const msRemaining = new Date(sub.endDate).getTime() - now.getTime();
      const daysRemaining =
        computedStatus === "ACTIVE"
          ? Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)))
          : 0;

      let subjects: string[] = [];
      const courseTitles: string[] = [];

      if (Array.isArray(metadata.courseIds) && metadata.courseIds.length > 0) {
        metadata.courseIds.forEach((cid: string) => {
          const match = courseIdMap.get(cid);
          if (match) {
            courseTitles.push(match.title);
            subjects.push(resolveSubjectLabel(match.language));
          }
        });
      } else if (metadata.subject) {
        subjects.push(resolveSubjectLabel(metadata.subject));
      } else if (sub.plan === "PRO" || sub.durationMonths === 4) {
        subjects = ["Python", "Java", "C", "C++"];
      } else {
        subjects = ["Python"];
      }

      subjects = Array.from(new Set(subjects));

      const targetCourseIds: string[] | undefined =
        Array.isArray(metadata.courseIds) && metadata.courseIds.length > 0
          ? metadata.courseIds
          : undefined;
      const relevantCourses = targetCourseIds
        ? allCourses.filter((c) => targetCourseIds.includes(c.id))
        : allCourses;
      const completedSet = userCompletedChaptersMap.get(sub.userId);

      let totalChaptersCount = 0;
      let completedChaptersCount = 0;
      const courseDetails = relevantCourses.map((course) => {
        const courseChapters = course.chapters.length;
        const completedInCourse = completedSet
          ? course.chapters.filter((ch) => completedSet.has(ch.id)).length
          : 0;
        totalChaptersCount += courseChapters;
        completedChaptersCount += completedInCourse;
        return {
          courseId: course.id,
          title: course.title,
          language: course.language,
          progressPercentage:
            courseChapters > 0 ? Math.round((completedInCourse / courseChapters) * 100) : 0,
          completedChapters: completedInCourse,
          totalChapters: courseChapters,
        };
      });

      const courseProgress = {
        overallPercentage:
          totalChaptersCount > 0
            ? Math.round((completedChaptersCount / totalChaptersCount) * 100)
            : 0,
        completedChaptersCount,
        totalChaptersCount,
        courses: courseDetails,
      };

      const siblingSubs = (userSubsMap.get(sub.userId) || []).filter((s) => s.id !== sub.id);
      const renewalHistory = siblingSubs.map((sib) => {
        const sibPo =
          (sib.orderId ? orderMap.get(sib.orderId) : null) ||
          (sib.paymentId ? orderMap.get(sib.paymentId) : null);
        return {
          subscriptionId: sib.id,
          plan: sib.plan,
          status: sib.status,
          durationMonths: sib.durationMonths,
          startDate: sib.startDate,
          endDate: sib.endDate,
          totalAmount: sib.totalAmount,
          paymentId: sib.paymentId,
          orderId: sib.orderId,
          receipt: sibPo?.receipt || null,
        };
      });

      const upgradeHistory = metadata.isUpgrade
        ? {
            isUpgrade: true,
            previousSubscriptionId: metadata.previousSubscriptionId,
            unusedCreditApplied: metadata.unusedCredit || 0,
            originalBasicTotal: metadata.originalBasicTotal,
            explanation: metadata.upgradeExplanation,
          }
        : null;

      return {
        id: sub.id,
        userId: sub.userId,
        studentName: sub.user?.name || "Student",
        studentEmail: sub.user?.email || "No email",
        studentRole: sub.user?.role || "STUDENT",
        studentJoinedAt: sub.user?.createdAt || sub.createdAt,
        plan: sub.plan as "BASIC" | "PRO",
        durationMonths: sub.durationMonths,
        billingInterval: sub.billingInterval,
        status: computedStatus,
        originalDbStatus: sub.status,
        baseAmount: sub.baseAmount,
        gstAmount: sub.gstAmount,
        feeAmount: sub.feeAmount,
        totalAmount: sub.totalAmount,
        currency: sub.currency,
        paymentId: sub.paymentId,
        orderId: sub.orderId,
        receipt: po?.receipt || null,
        paymentStatus: po?.status || (sub.paymentId ? "PAID" : "CREATED"),
        purchaseDate: sub.createdAt,
        startDate: sub.startDate,
        endDate: sub.endDate,
        daysRemaining,
        subjects,
        courseTitles,
        courseProgress,
        renewalHistory,
        upgradeHistory,
        isLivePayment: Boolean(sub.paymentId && sub.paymentId.startsWith("pay_")),
      };
    });

  return {
    subscriptions: paginated,
    summaryStats: {
      totalSubscriptions: totalCount,
      activeSubscriptions: activeCount,
      expiredSubscriptions: expiredCount,
      proCount,
      basicCount,
      totalRevenue: Number(totalRevenue.toFixed(2)),
      formattedTotalRevenue: `₹${totalRevenue.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
    },
    totalCount: totalFiltered,
    page,
    pageSize,
    totalPages,
  };
}
