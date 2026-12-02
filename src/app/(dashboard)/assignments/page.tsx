import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { isCloudinaryConfigured } from "@/lib/cloudinary/cloudinary";
import { getSubjectsForRole } from "@/features/academic/services/academic.service";
import { getAssignmentsForRole } from "@/features/assignments/services/assignment.service";
import { AssignmentList } from "@/features/assignments/components/assignment-list";
import { LoadingState } from "@/components/shared/loading-state";

async function AssignmentsContent() {
  const profile = await requirePageAuth(["admin", "professor", "student"]);
  const [assignments, subjects] = await Promise.all([
    getAssignmentsForRole(profile),
    getSubjectsForRole(profile),
  ]);

  return (
    <AssignmentList
      role={profile.role}
      assignments={assignments}
      subjects={subjects}
      cloudinaryConfigured={isCloudinaryConfigured()}
    />
  );
}

export default function AssignmentsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AssignmentsContent />
    </Suspense>
  );
}
