import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import {
  getProfessorsWithDetails,
  getSemesters,
  getSubjectsForRole,
} from "@/features/academic/services/academic.service";
import { SubjectsClient } from "@/features/academic/components/subject-form";
import { LoadingState } from "@/components/shared/loading-state";

async function SubjectsContent() {
  const profile = await requirePageAuth(["admin", "professor", "student"]);

  if (profile.role === "admin") {
    const [subjects, semesters, professors] = await Promise.all([
      getSubjectsForRole(profile),
      getSemesters(),
      getProfessorsWithDetails(),
    ]);
    return (
      <SubjectsClient
        role={profile.role}
        subjects={subjects}
        semesters={semesters}
        professors={professors}
      />
    );
  }

  const subjects = await getSubjectsForRole(profile);
  return (
    <SubjectsClient
      role={profile.role}
      subjects={subjects}
      semesters={[]}
      professors={[]}
    />
  );
}

export default function SubjectsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SubjectsContent />
    </Suspense>
  );
}
