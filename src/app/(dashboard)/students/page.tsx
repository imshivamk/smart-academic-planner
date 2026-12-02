import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { isServiceRoleConfigured } from "@/lib/supabase/server";
import {
  getBatches,
  getSemesters,
  getStudentsWithDetails,
  getSubjectsForRole,
} from "@/features/academic/services/academic.service";
import { UsersClient } from "@/features/academic/components/users-client";
import { LoadingState } from "@/components/shared/loading-state";

async function StudentsContent() {
  const profile = await requirePageAuth(["admin"]);
  const [students, batches, semesters, subjects] = await Promise.all([
    getStudentsWithDetails(),
    getBatches(),
    getSemesters(),
    getSubjectsForRole(profile),
  ]);

  return (
    <UsersClient
      mode="students"
      students={students}
      professors={[]}
      batches={batches}
      semesters={semesters}
      subjects={subjects}
      serviceRoleConfigured={isServiceRoleConfigured()}
    />
  );
}

export default function StudentsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <StudentsContent />
    </Suspense>
  );
}
