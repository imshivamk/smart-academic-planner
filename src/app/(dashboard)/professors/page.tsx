import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { isServiceRoleConfigured } from "@/lib/supabase/server";
import {
  getBatches,
  getProfessorsWithDetails,
  getSemesters,
  getSubjectsForRole,
} from "@/features/academic/services/academic.service";
import { UsersClient } from "@/features/academic/components/users-client";
import { LoadingState } from "@/components/shared/loading-state";

async function ProfessorsContent() {
  const profile = await requirePageAuth(["admin"]);
  const [professors, batches, semesters, subjects] = await Promise.all([
    getProfessorsWithDetails(),
    getBatches(),
    getSemesters(),
    getSubjectsForRole(profile),
  ]);

  return (
    <UsersClient
      mode="professors"
      students={[]}
      professors={professors}
      batches={batches}
      semesters={semesters}
      subjects={subjects}
      serviceRoleConfigured={isServiceRoleConfigured()}
    />
  );
}

export default function ProfessorsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ProfessorsContent />
    </Suspense>
  );
}
