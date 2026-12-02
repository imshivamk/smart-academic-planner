import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/permissions/roles";
import { LoadingState } from "@/components/shared/loading-state";

async function RootRedirector(): Promise<React.ReactNode> {
  const profile = await getCurrentProfile();
  if (profile) {
    redirect("/dashboard");
  }
  redirect("/login");
  return null;
}

export default function HomePage() {
  return (
    <div className="p-8">
      <Suspense fallback={<LoadingState rows={3} />}>
        <RootRedirector />
      </Suspense>
    </div>
  );
}
