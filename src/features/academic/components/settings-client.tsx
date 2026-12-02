"use client";

import * as React from "react";
import { toast } from "sonner";
import { CheckCircle2, Database, Palette, Sparkles, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { ThemeSegmentedControl } from "@/components/shared/theme-toggle";
import { seedDemoDataAction } from "@/features/academic/controllers/academic.controller";

interface SettingsClientProps {
  supabaseConfigured: boolean;
  serviceRoleConfigured: boolean;
  cloudinaryConfigured: boolean;
}

export function SettingsClient({
  supabaseConfigured,
  serviceRoleConfigured,
  cloudinaryConfigured,
}: SettingsClientProps) {
  const [seeding, startSeedTransition] = React.useTransition();
  const [includeAccounts, setIncludeAccounts] = React.useState(true);

  const handleSeed = () => {
    startSeedTransition(async () => {
      const res = await seedDemoDataAction({
        includeDemoAccounts: includeAccounts && serviceRoleConfigured,
      });
      if (res.success) {
        toast.success(res.message ?? "Demo data seeded.");
      } else {
        toast.error(res.error);
      }
    });
  };

  const statusItem = (label: string, ok: boolean, detail: string) => (
    <div className="flex items-start justify-between gap-4 rounded-lg border border-slate-200 p-3.5 dark:border-slate-800">
      <div>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{detail}</p>
      </div>
      {ok ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Configured
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
          <XCircle className="h-3.5 w-3.5" />
          Missing
        </span>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Institution Settings"
        description="Smart College system diagnostics and demonstration data bootstrap."
      />

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Appearance
            </CardTitle>
            <CardDescription>
              Choose your preferred color theme or follow your system setting.
            </CardDescription>
          </div>
          <ThemeSegmentedControl />
        </CardHeader>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Environment &amp; Integration Status
            </CardTitle>
            <CardDescription>
              Verified server-side configuration for Supabase and Cloudinary.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {statusItem(
              "Supabase URL & Anon Key",
              supabaseConfigured,
              "Required for authentication, session management, and RLS database queries."
            )}
            {statusItem(
              "Supabase Service Role Key",
              serviceRoleConfigured,
              "Server-only key required for admin user provisioning and demo account creation."
            )}
            {statusItem(
              "Cloudinary PDF Upload",
              cloudinaryConfigured,
              "Required for server-validated PDF uploads on assignments and student submissions."
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              Smart College Demo Bootstrap
            </CardTitle>
            <CardDescription>
              Populate realistic demonstration data for MCA 2025–2027 (Semesters
              1 &amp; 2, 4 core subjects, 3 classrooms) idempotently.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {serviceRoleConfigured && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-800 dark:bg-slate-800/60">
                <input
                  type="checkbox"
                  checked={includeAccounts}
                  onChange={(e) => setIncludeAccounts(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 dark:border-slate-600"
                />
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    Also provision demo Professor &amp; Student accounts
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Creates <code className="font-mono">prof.sharma@smartcollege.edu</code>,{" "}
                    <code className="font-mono">prof.patel@smartcollege.edu</code>,{" "}
                    <code className="font-mono">aarav.student@smartcollege.edu</code>, and{" "}
                    <code className="font-mono">priya.student@smartcollege.edu</code>{" "}
                    (password: <code className="font-mono">Password@123</code>)
                    and links their subjects and enrollments.
                  </p>
                </div>
              </label>
            )}

            <Button onClick={handleSeed} disabled={seeding || !supabaseConfigured}>
              <Sparkles className="h-4 w-4" />
              {seeding ? "Seeding Smart College Data..." : "Seed Smart College Demo Data"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
