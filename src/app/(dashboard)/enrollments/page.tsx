import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import {
  getEnrollments,
  getStudentsWithDetails,
  getSubjectsForRole,
} from "@/features/academic/services/academic.service";
import { EnrollmentTable } from "@/features/academic/components/enrollment-table";
import { LoadingState } from "@/components/shared/loading-state";

async function EnrollmentsContent() {
  const profile = await requirePageAuth(["admin"]);
  const [enrollments, students, subjects] = await Promise.all([
    getEnrollments(),
    getStudentsWithDetails(),
    getSubjectsForRole(profile),
  ]);

  return (
    <EnrollmentTable
      enrollments={enrollments}
      students={students}
      subjects={subjects}
    />
  );
}

export default function EnrollmentsPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <EnrollmentsContent />
    </Suspense>
  );
}
