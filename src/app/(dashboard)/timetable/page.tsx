import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import {
  getClassrooms,
  getSubjectsForRole,
} from "@/features/academic/services/academic.service";
import { getLecturesForRole } from "@/features/timetable/services/lecture.service";
import { WeeklyTimetable } from "@/features/timetable/components/weekly-timetable";
import { LoadingState } from "@/components/shared/loading-state";

async function TimetableContent() {
  const profile = await requirePageAuth(["admin", "professor", "student"]);
  const [lectures, subjects, classrooms] = await Promise.all([
    getLecturesForRole(profile),
    getSubjectsForRole(profile),
    getClassrooms(),
  ]);

  return (
    <WeeklyTimetable
      role={profile.role}
      lectures={lectures}
      subjects={subjects}
      classrooms={classrooms}
    />
  );
}

export default function TimetablePage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <TimetableContent />
    </Suspense>
  );
}
