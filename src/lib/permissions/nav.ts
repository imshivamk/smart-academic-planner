import type { UserRole } from "@/types/database.types";

export interface NavItem {
  label: string;
  href: string;
  icon:
    | "layout-dashboard"
    | "layers"
    | "graduation-cap"
    | "user-check"
    | "book-open"
    | "building"
    | "clipboard-list"
    | "settings"
    | "calendar"
    | "file-text"
    | "check-square"
    | "inbox";
}

export const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  admin: [
    { label: "Overview", href: "/dashboard", icon: "layout-dashboard" },
    { label: "Batches", href: "/batches", icon: "layers" },
    { label: "Students", href: "/students", icon: "graduation-cap" },
    { label: "Professors", href: "/professors", icon: "user-check" },
    { label: "Subjects", href: "/subjects", icon: "book-open" },
    { label: "Classrooms", href: "/classrooms", icon: "building" },
    { label: "Enrollments", href: "/enrollments", icon: "clipboard-list" },
    { label: "Lecture Scheduling", href: "/timetable", icon: "calendar" },
    { label: "Settings", href: "/settings", icon: "settings" },
  ],
  professor: [
    { label: "Dashboard", href: "/dashboard", icon: "layout-dashboard" },
    { label: "My Subjects", href: "/subjects", icon: "book-open" },
    { label: "Timetable", href: "/timetable", icon: "calendar" },
    { label: "Assignments", href: "/assignments", icon: "file-text" },
    { label: "Submissions", href: "/submissions", icon: "inbox" },
    { label: "Attendance", href: "/attendance", icon: "check-square" },
  ],
  student: [
    { label: "Dashboard", href: "/dashboard", icon: "layout-dashboard" },
    { label: "My Subjects", href: "/subjects", icon: "book-open" },
    { label: "Timetable", href: "/timetable", icon: "calendar" },
    { label: "Assignments", href: "/assignments", icon: "file-text" },
    { label: "My Submissions", href: "/submissions", icon: "inbox" },
    { label: "Attendance", href: "/attendance", icon: "check-square" },
  ],
};

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrator",
  professor: "Professor",
  student: "Student",
};
