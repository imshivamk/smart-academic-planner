import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { LoadingState } from "@/components/shared/loading-state";

async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requirePageAuth();
  return <DashboardShell profile={profile}>{children}</DashboardShell>;
}

export default function DashboardRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 p-6 dark:bg-slate-950 sm:p-10">
          <div className="mx-auto max-w-7xl">
            <LoadingState rows={5} />
          </div>
        </div>
      }
    >
      <AuthenticatedLayout>{children}</AuthenticatedLayout>
    </Suspense>
  );
}
