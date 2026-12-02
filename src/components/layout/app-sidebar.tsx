"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Building,
  Calendar,
  CheckSquare,
  ClipboardList,
  FileText,
  GraduationCap,
  Inbox,
  Layers,
  LayoutDashboard,
  Settings,
  UserCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ROLE_LABELS,
  ROLE_NAV_ITEMS,
  type NavItem,
} from "@/lib/permissions/nav";
import type { UserRole } from "@/types/database.types";

const ICON_MAP: Record<NavItem["icon"], React.ComponentType<{ className?: string }>> = {
  "layout-dashboard": LayoutDashboard,
  layers: Layers,
  "graduation-cap": GraduationCap,
  "user-check": UserCheck,
  "book-open": BookOpen,
  building: Building,
  "clipboard-list": ClipboardList,
  settings: Settings,
  calendar: Calendar,
  "file-text": FileText,
  "check-square": CheckSquare,
  inbox: Inbox,
};

interface AppSidebarProps {
  role: UserRole;
  fullName: string;
  email: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({
  role,
  fullName,
  email,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const pathname = usePathname();
  const navItems = ROLE_NAV_ITEMS[role];

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5"
          onClick={onCloseMobile}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight text-slate-900 dark:text-slate-100">
              Smart Academics
            </p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Smart College
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 lg:hidden cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          {ROLE_LABELS[role]} Workspace
        </p>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive
                      ? "text-indigo-600 dark:text-indigo-400"
                      : "text-slate-400 dark:text-slate-500"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-slate-200 p-4 dark:border-slate-800">
        <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-2.5 dark:bg-slate-800/70">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
            {fullName.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
              {fullName}
            </p>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{email}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] shrink-0">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
