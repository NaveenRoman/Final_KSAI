import {
  LayoutDashboard,
  BookOpen,
  Code2,
  Brain,
  Compass,
  Trophy,
  Award,
  FileText,
  Video,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface StudentNavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  route: string;
  group: "primary" | "secondary";
  proOnly?: boolean;
  match: (pathname: string) => boolean;
}

export const STUDENT_NAV_ITEMS: readonly StudentNavItem[] = [
  // Primary — daily core learning workflow
  {
    id: "Dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    route: "/dashboard",
    group: "primary",
    match: (p) => p === "/dashboard" || p === "/dashboard/student",
  },
  {
    id: "Courses",
    label: "My Courses",
    icon: BookOpen,
    route: "/courses",
    group: "primary",
    match: (p) => p === "/courses" || (p.startsWith("/courses/") && !p.startsWith("/courses/catalog")),
  },
  {
    id: "Editor",
    label: "Code Editor",
    icon: Code2,
    route: "/editor",
    group: "primary",
    match: (p) => p.startsWith("/editor"),
  },
  {
    id: "AI Quiz Generator",
    label: "Practice Quizzes",
    icon: Brain,
    route: "/quiz-generator",
    group: "primary",
    match: (p) => p.startsWith("/quiz-generator") || p.startsWith("/practice"),
  },
  {
    id: "Explore Courses",
    label: "Explore Catalog",
    icon: Compass,
    route: "/courses/catalog",
    group: "primary",
    match: (p) => p.startsWith("/courses/catalog"),
  },

  // Secondary — achievements, community, and career tools
  {
    id: "Leaderboard",
    label: "Leaderboard",
    icon: Trophy,
    route: "/leaderboard",
    group: "secondary",
    match: (p) => p.startsWith("/leaderboard"),
  },
  {
    id: "Certificates",
    label: "Certificates",
    icon: Award,
    route: "/certificates",
    group: "secondary",
    match: (p) => p.startsWith("/certificates"),
  },
  {
    id: "Resume Builder",
    label: "Resume Builder",
    icon: FileText,
    route: "/resume-builder",
    group: "secondary",
    proOnly: true,
    match: (p) => p.startsWith("/resume-builder"),
  },
  {
    id: "Interview Prep",
    label: "Interview Prep",
    icon: Video,
    route: "/interview",
    group: "secondary",
    proOnly: true,
    match: (p) => p.startsWith("/interview"),
  },
] as const;

export const STUDENT_SETTINGS_ITEM: StudentNavItem = {
  id: "Settings",
  label: "Settings",
  icon: Settings,
  route: "/settings",
  group: "secondary",
  match: (p) => p.startsWith("/settings"),
};

export const STUDENT_SIDEBAR_ROUTES: Record<string, string> = {
  "Explore Courses": "/courses/catalog",
  "Explore Catalog": "/courses/catalog",
  Dashboard: "/dashboard",
  Courses: "/courses",
  "My Courses": "/courses",
  "AI Mentor": "/codexai",
  "AI Quiz Generator": "/quiz-generator",
  "Practice Quizzes": "/quiz-generator",
  Editor: "/editor",
  "Code Editor": "/editor",
  Workspace: "/editor",
  Certificates: "/certificates",
  Leaderboard: "/leaderboard",
  "Resume Builder": "/resume-builder",
  "Interview Prep": "/interview",
  Settings: "/settings",
  Contests: "/contests",
};
