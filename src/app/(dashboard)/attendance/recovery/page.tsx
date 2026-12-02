import { Suspense } from "react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { getStudentAttendanceReport } from "@/features/attendance/services/attendance.service";
import { RecoverySimulator } from "@/features/attendance/components/recovery-simulator";
import { LoadingState } from "@/components/shared/loading-state";

async function RecoveryContent() {
  const profile = await requirePageAuth(["student"]);
  const report = await getStudentAttendanceReport(profile.id);
  return <RecoverySimulator subjects={report.subjects} />;
}

export default function AttendanceRecoveryPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <RecoveryContent />
    </Suspense>
  );
}
