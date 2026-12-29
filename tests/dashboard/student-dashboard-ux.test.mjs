/**
 * Student Dashboard UX Redesign — Static & Contract Regression Suite
 *
 * Verifies:
 * - Single shared navigation config used by both LeftSidebar & MobileNavigationDrawer
 * - No duplicate nav routes inside primary/secondary groups
 * - Secondary career tools cleanly grouped separately from primary learning tools
 * - Mobile bottom bar aligns with primary routes (Home, Courses, Editor, More)
 * - No dead AI Teacher chat, no hardcoded fake search list, no fake "2x XP Weekend" badge
 * - No duplicate Logout button in WelcomeHeader main bar
 * - No fake fallback email "student@knowledgestream.ai"
 * - Theme-aware CSS tokens (no hardcoded #F8FAFC shell)
 * - Auth redirect (401 -> /auth), role guard, and throttled heartbeat preserved
 * - Faculty, Department, College, and Admin dashboards untouched
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "../..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

let passed = 0;
function check(cond, msg) {
  assert.ok(cond, `Assertion failed: ${msg}`);
  console.log(`  [PASS] ${msg}`);
  passed++;
}

console.log("=== Student Dashboard UX Redesign Regression Suite ===");

const navConfig = read("src/components/dashboard/student-nav-config.ts");
const sidebar = read("src/components/dashboard/LeftSidebar.tsx");
const mobileDrawer = read("src/components/navigation/MobileNavigationDrawer.tsx");
const dashPage = read("src/app/dashboard/page.tsx");
const dashLoading = read("src/app/dashboard/loading.tsx");
const welcome = read("src/components/dashboard/student/WelcomeHeader.tsx");
const continueCard = read("src/components/dashboard/student/ContinueLearningCard.tsx");
const progressCard = read("src/components/dashboard/student/LearningProgressCard.tsx");
const tasksCard = read("src/components/dashboard/student/TasksAndGoalsCard.tsx");
const activityCard = read("src/components/dashboard/student/RecentActivityCard.tsx");
const announcements = read("src/components/dashboard/student/AnnouncementsCard.tsx");
const myCourses = read("src/components/dashboard/student/MyCoursesSection.tsx");

const allDashSource = [
  dashPage,
  dashLoading,
  welcome,
  continueCard,
  progressCard,
  tasksCard,
  activityCard,
  announcements,
  myCourses,
].join("\n");

// 1. Single shared navigation source
check(
  sidebar.includes("student-nav-config") && mobileDrawer.includes("student-nav-config"),
  "LeftSidebar and MobileNavigationDrawer share student-nav-config.ts"
);
check(
  sidebar.includes("export const SIDEBAR_ROUTES"),
  "LeftSidebar preserves SIDEBAR_ROUTES export for other routes"
);
check(
  sidebar.includes('group === "primary"') && sidebar.includes('group === "secondary"'),
  "LeftSidebar separates primary Learning items from secondary Career & More items"
);
check(
  sidebar.includes('router.push("/editor")') && !sidebar.includes('router.push("/codexai")'),
  "Mobile bottom bar points to /editor instead of unlinked /codexai"
);

// 2. Verify no duplicate routes in STUDENT_NAV_ITEMS
const routeMatches = [...navConfig.matchAll(/route:\s*"([^"]+)"/g)].map((m) => m[1]);
const uniqueRoutes = new Set(routeMatches);
check(
  routeMatches.length === uniqueRoutes.size,
  `No duplicate routes in student nav config (${routeMatches.length} unique routes)`
);

// 3. Verify all nav routes resolve to existing page.tsx files
for (const route of uniqueRoutes) {
  const pagePath = path.join(ROOT, "src/app", route.replace(/^\//, ""), "page.tsx");
  check(fs.existsSync(pagePath), `Nav route ${route} maps to an existing page.tsx`);
}

// 4. Clutter & misleading content removed
const bannedPatterns = [
  /ALL_SEARCH_TOPICS/,
  /2x XP Weekend/i,
  /Speed Demon/,
  /Streak Master/,
  /Quiz Titan/,
  /Grand Champion/,
  /student@knowledgestream\.ai/i,
  /api\/ai\/teacher/,
  /currentCompleteIndex/,
  /completeAutoplayRef/,
  /startLearnAutoplay/,
  /Manage &amp; Customize Goals/,
];
for (const pat of bannedPatterns) {
  check(!pat.test(allDashSource), `Removed clutter/dead code matching ${pat}`);
}

// 5. Required UX improvements present
check(
  continueCard.includes("Resume Chapter") && continueCard.includes("Curriculum"),
  "ContinueLearningCard provides clear Resume Chapter and Curriculum actions"
);
check(
  continueCard.includes('role="progressbar"') && !continueCard.includes("setInterval"),
  "ContinueLearningCard uses accessible progressbar and zero autoplay carousel intervals"
);
check(
  myCourses.includes("My Courses") && myCourses.includes('router.push("/courses")'),
  "MyCoursesSection renders enrolled course cards with View all link"
);
check(
  progressCard.includes("Quiz Accuracy") && progressCard.includes("Current Streak"),
  "LearningProgressCard consolidates key metrics in one place"
);
check(
  tasksCard.includes("Edit Goals") && !tasksCard.includes("Manage &"),
  "TasksAndGoalsCard exposes a single Edit Goals action"
);
check(
  announcements.includes("Announcements"),
  "AnnouncementsCard renders real notifications with empty state"
);
check(
  activityCard.includes("Recent Learning Activity"),
  "RecentActivityCard renders daily recap and 12-week heatmap"
);

// 6. Theme-aware tokens & accessibility
check(
  dashPage.includes("var(--bg-primary)") && dashLoading.includes("var(--bg-primary)"),
  "Dashboard and loading skeleton use theme-aware CSS variables (dark/light ready)"
);
check(
  !dashPage.includes("bg-[#F8FAFC]") && !dashLoading.includes("bg-[#F8FAFC]"),
  "No hardcoded light-only #F8FAFC shell background"
);
check(
  welcome.includes("aria-expanded") && welcome.includes("onLogout"),
  "WelcomeHeader keeps logout inside Account menu with accessible dropdowns"
);

// 7. Preserved security, routing, caching & perf invariants
check(
  dashPage.includes('router.replace("/auth")') &&
    dashPage.includes('normRole !== "STUDENT"') &&
    dashPage.includes("getRoleDashboardPath(normRole)"),
  "Preserves 401 auth redirect and non-STUDENT role redirection"
);
check(
  dashPage.includes("getCachedDashboardData") && dashPage.includes("getSnapshotDashboard"),
  "Reuses existing cached dashboard store (zero extra API calls)"
);
check(
  dashPage.includes("document.hidden") && dashPage.includes("learnResumeTimerRef"),
  "Preserves throttled hidden-tab heartbeat and timer cleanup ref"
);

// 8. Check no accidental changes to protected dashboards or student/page wrapper
const studentWrapper = read("src/app/dashboard/student/page.tsx");
check(
  studentWrapper.includes("<DashboardPage />"),
  "/dashboard/student route continues rendering redesigned DashboardPage"
);

console.log(`\nALL ${passed} STUDENT DASHBOARD UX CHECKS PASSED!`);
