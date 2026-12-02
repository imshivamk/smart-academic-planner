import { Suspense } from "react";
import { redirect } from "next/navigation";
import {
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/permissions/roles";
import { hasExistingAdmin } from "@/features/auth/services/auth.service";
import { LoginForm } from "@/features/auth/components/login-form";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Skeleton } from "@/components/ui/skeleton";

async function LoginContent() {
  const supabaseConfigured = isSupabaseConfigured();
  const serviceRoleConfigured = isServiceRoleConfigured();

  if (supabaseConfigured) {
    const profile = await getCurrentProfile();
    if (profile) {
      redirect("/dashboard");
    }
  }

  const adminExists = await hasExistingAdmin();

  return (
    <LoginForm
      supabaseConfigured={supabaseConfigured}
      serviceRoleConfigured={serviceRoleConfigured}
      needsAdminBootstrap={!adminExists}
    />
  );
}

export default function LoginPage() {
  return (
    <div className="relative flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <Suspense fallback={<Skeleton className="h-[420px] w-full max-w-md rounded-xl" />}>
        <LoginContent />
      </Suspense>
    </div>
  );
}
