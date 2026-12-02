import { format } from "date-fns";
import type { ProfileRow } from "@/types/database.types";
import type { AcademicNotification } from "@/features/notifications/models/notification.model";
import { getLecturesForRole } from "@/features/timetable/services/lecture.service";
import { getAssignmentsForRole } from "@/features/assignments/services/assignment.service";
import { getSubmissionsForRole } from "@/features/assignments/services/submission.service";
import { getStudentAttendanceReport } from "@/features/attendance/services/attendance.service";

export async function getAcademicNotifications(
  profile: ProfileRow
): Promise<AcademicNotification[]> {
  const items: AcademicNotification[] = [];
  const now = Date.now();

  if (profile.role === "student") {
    const [lectures, assignments, attendance] = await Promise.all([
      getLecturesForRole(profile),
      getAssignmentsForRole(profile),
      getStudentAttendanceReport(profile.id),
    ]);

    if (attendance.below_threshold && attendance.overall_percentage !== null) {
      items.push({
        id: "att-overall-low",
        title: "Low Overall Attendance Warning",
        message: `Your overall attendance is ${attendance.overall_percentage}%, below the 75% threshold.`,
        type: "warning",
        href: "/attendance",
        timestamp: new Date().toISOString(),
      });
    }

    for (const sub of attendance.subjects) {
      if (sub.below_threshold && sub.percentage !== null) {
        items.push({
          id: `att-low-${sub.subject_id}`,
          title: `${sub.subject_code}: Attendance Below 75%`,
          message: `Currently at ${sub.percentage}% (${sub.classes_attended}/${sub.classes_conducted} classes).`,
          type: "warning",
          href: "/attendance/recovery",
          timestamp: new Date().toISOString(),
        });
      }
    }

    for (const a of assignments) {
      if (a.my_submission?.evaluated_at) {
        items.push({
          id: `eval-${a.id}`,
          title: `Assignment Evaluated: ${a.title}`,
          message: `Scored ${a.my_submission.marks} / ${a.max_marks} in ${a.subject?.subject_code ?? "subject"}.`,
          type: "success",
          href: `/assignments/${a.id}`,
          timestamp: a.my_submission.evaluated_at,
        });
      } else if (!a.my_submission && new Date(a.due_at).getTime() > now) {
        items.push({
          id: `due-${a.id}`,
          title: `Upcoming Deadline: ${a.title}`,
          message: `Due ${format(new Date(a.due_at), "MMM d, hh:mm a")} (${a.subject?.subject_code ?? ""}).`,
          type: "info",
          href: `/assignments/${a.id}`,
          timestamp: a.created_at,
        });
      }
    }

    for (const lec of lectures.filter((l) => l.status === "cancelled").slice(0, 5)) {
      items.push({
        id: `lec-cancel-${lec.id}`,
        title: `Lecture Cancelled: ${lec.subject?.name ?? "Class"}`,
        message: `Scheduled for ${format(new Date(lec.starts_at), "MMM d, hh:mm a")} was cancelled.`,
        type: "warning",
        href: "/timetable",
        timestamp: lec.created_at,
      });
    }
  } else if (profile.role === "professor") {
    const [submissions, lectures] = await Promise.all([
      getSubmissionsForRole(profile),
      getLecturesForRole(profile),
    ]);

    const pendingSubmissions = submissions.filter(
      (s) => s.evaluated_at === null && s.marks === null
    );
    for (const sub of pendingSubmissions.slice(0, 8)) {
      items.push({
        id: `pending-eval-${sub.id}`,
        title: `Submission Pending Evaluation`,
        message: `${sub.student?.full_name ?? "A student"} submitted "${sub.assignment?.title ?? "assignment"}".`,
        type: "info",
        href: `/assignments/${sub.assignment_id}`,
        timestamp: sub.submitted_at,
      });
    }

    for (const lec of lectures
      .filter(
        (l) =>
          l.status === "scheduled" &&
          !l.attendance_finalized &&
          new Date(l.ends_at).getTime() < now
      )
      .slice(0, 5)) {
      items.push({
        id: `att-pending-${lec.id}`,
        title: `Attendance Not Finalized: ${lec.subject?.subject_code ?? "Lecture"}`,
        message: `Lecture on ${format(new Date(lec.starts_at), "MMM d, hh:mm a")} is awaiting attendance.`,
        type: "warning",
        href: "/attendance",
        timestamp: lec.ends_at,
      });
    }
  }

  return items.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}
