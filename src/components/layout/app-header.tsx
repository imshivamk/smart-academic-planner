"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { logoutAction } from "@/features/auth/controllers/auth.controller";
import type { UserRole } from "@/types/database.types";

interface AppHeaderProps {
  fullName: string;
  role: UserRole;
  onOpenMobileMenu: () => void;
}

export function AppHeader({
  fullName,
  role,
  onOpenMobileMenu,
}: AppHeaderProps) {
  const [signingOut, startTransition] = React.useTransition();

  const handleLogout = () => {
    startTransition(async () => {
      await logoutAction();
    });
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            Smart College
          </span>
          <span className="text-slate-300 dark:text-slate-700">/</span>
          <StatusBadge status={role} />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle />

        <Link
          href="/notifications"
          aria-label="Notifications"
          className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <Bell className="h-4 w-4" />
        </Link>

        <div className="hidden text-right sm:block">
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{fullName}</p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleLogout}
          disabled={signingOut}
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{signingOut ? "Signing out..." : "Sign out"}</span>
        </Button>
      </div>
    </header>
  );
}
