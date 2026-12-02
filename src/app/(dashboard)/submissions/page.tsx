import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { getSubmissionsForRole } from "@/features/assignments/services/submission.service";
import { SubmissionsClient } from "@/features/assignments/components/evaluation-form";
import { LoadingState } from "@/components/shared/loading-state";

async function SubmissionsContent() {
  const profile = await requirePageAuth(["admin", "professor", "student"]);
  const submissions = await getSubmissionsForRole(profile);

  return <SubmissionsClient role={profile.role} submissions={submissions} />;
}

export default function SubmissionsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SubmissionsContent />
    </Suspense>
  );
}
