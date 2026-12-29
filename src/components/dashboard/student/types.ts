export interface DashboardUser {
  id?: string;
  name?: string;
  email?: string;
  role?: string;
  country?: string | null;
  college?: string | null;
  department?: string | null;
  image?: string | null;
  level?: number;
  xp?: number;
  levelProgressXp?: number;
  targetXp?: number;
}

export interface DashboardStats {
  coursesCount: number;
  newThisMonth: number;
  completedChaptersCount: number;
  totalChaptersCount: number;
  chaptersPercentage: number;
  quizAccuracy: number;
  quizImprovement: number;
  streak: number;
}

export interface CourseSlide {
  courseId: string;
  courseTitle: string;
  courseThumbnail?: string | null;
  courseLanguage: string;
  progressPercent: number;
  completedChaptersCount: number;
  totalChaptersCount: number;
  currentChapter: {
    id: string;
    title: string;
    orderNumber: number;
    description: string;
  } | null;
  upNext: {
    title: string;
  } | null;
}

export interface LearningProgressData {
  completedCount: number;
  completedPercentage: number;
  inProgressCount: number;
  inProgressPercentage: number;
  remainingCount: number;
  remainingPercentage: number;
  overallProgressPercent: number;
}

export interface WeeklyGoalsData {
  chapters: { current: number; target: number };
  quizzes: { current: number; target: number };
  aiSessions: { current: number; target: number };
}

export interface HeatmapDay {
  date: string;
  dayIndex: number;
  count: number;
  intensity: number;
}

export interface HeatmapWeek {
  weekIndex: number;
  days: HeatmapDay[];
}

export interface DailyRecapData {
  date: string;
  events: {
    total: number;
    questions: number;
    mistakes: number;
    corrections: number;
    practice: number;
    explanations: number;
    examples: number;
    visual: number;
    answers: number;
  };
  topicsStudied: string[];
  topicsCount: number;
  strengths: string[];
  weakConcepts: string[];
  hasActivity: boolean;
  summary: string;
}

export interface RecommendedCourse {
  id: string;
  title: string;
  description?: string;
  level?: string;
  category?: string;
  language: string;
  thumbnail?: string | null;
  rating?: number | null;
  badge?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  isUrgent?: boolean;
}

export interface DashboardPayload {
  success: boolean;
  user?: DashboardUser;
  stats?: DashboardStats;
  continueLearning?: CourseSlide | null;
  continueLearningCourses?: CourseSlide[];
  learningProgress?: LearningProgressData;
  weeklyGoals?: WeeklyGoalsData;
  heatmap?: HeatmapWeek[];
  dailyRecap?: DailyRecapData;
  recommended?: RecommendedCourse[];
  notifications?: {
    unreadCount: number;
    list: NotificationItem[];
  };
  error?: string;
}

export function getCourseStartOrder(course: Pick<CourseSlide, "currentChapter" | "courseLanguage">): number {
  if (typeof course.currentChapter?.orderNumber === "number") {
    return course.currentChapter.orderNumber;
  }
  const lang = (course.courseLanguage || "").toLowerCase();
  return lang === "c" || lang === "python" ? 0 : 1;
}

export function formatLanguageLabel(language?: string | null): string {
  const lang = (language || "").toLowerCase();
  if (lang === "cpp") return "C++";
  if (lang === "c") return "C";
  if (lang === "java") return "Java";
  if (lang === "python") return "Python";
  return language ? language.toUpperCase() : "Course";
}
