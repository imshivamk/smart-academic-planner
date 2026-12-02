import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { getLecturesForRole } from "@/features/timetable/services/lecture.service";
import {
  getLectureRosterForAttendance,
  getStudentAttendanceReport,
} from "@/features/attendance/services/attendance.service";
import { AttendanceTable } from "@/features/attendance/components/attendance-table";
import { AttendanceSummary } from "@/features/attendance/components/attendance-summary";
import { LoadingState } from "@/components/shared/loading-state";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { CheckSquare } from "lucide-react";

async function AttendanceContent() {
  const profile = await requirePageAuth(["admin", "professor", "student"]);

  if (profile.role === "student") {
    const report = await getStudentAttendanceReport(profile.id);
    return <AttendanceSummary report={report} />;
  }

  if (profile.role === "professor") {
    const lectures = await getLecturesForRole(profile);
    const firstScheduled = lectures.find((l) => l.status === "scheduled");
    const initial = firstScheduled
      ? await getLectureRosterForAttendance(firstScheduled.id, profile)
      : { roster: [] };

    return (
      <AttendanceTable
        lectures={lectures}
        initialLectureId={firstScheduled?.id ?? null}
        initialRoster={initial.roster}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance"
        description="Attendance is recorded by subject professors on scheduled lectures."
      />
      <EmptyState
        icon={CheckSquare}
        title="Professor Attendance Workflow"
        description="Sign in as a professor to mark lecture attendance, or as a student to inspect subject-wise percentages."
      />
    </div>
  );
}

export default function AttendancePage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <AttendanceContent />
    </Suspense>
  );
}
