import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database.types";
import type {
  LectureAttendanceRosterItem,
  StudentAttendanceReport,
  SubjectAttendanceSummary,
} from "@/features/attendance/models/attendance.model";

export async function getLectureRosterForAttendance(
  lectureId: string,
  profile: ProfileRow
): Promise<{
  lecture: {
    id: string;
    subject_id: string;
    subject_name: string;
    subject_code: string;
    starts_at: string;
    ends_at: string;
    status: "scheduled" | "cancelled";
    attendance_finalized: boolean;
  } | null;
  roster: LectureAttendanceRosterItem[];
}> {
  const supabase = await createClient();

  const { data: lecture, error: lecErr } = await supabase
    .from("lectures")
    .select("*")
    .eq("id", lectureId)
    .single();

  if (lecErr || !lecture) {
    return { lecture: null, roster: [] };
  }

  if (profile.role === "professor" && lecture.professor_id !== profile.id) {
    return { lecture: null, roster: [] };
  }

  const [
    { data: subject },
    { data: enrollments, error: enrErr },
    { data: attendanceRows, error: attErr },
  ] = await Promise.all([
    supabase
      .from("subjects")
      .select("id, name, subject_code")
      .eq("id", lecture.subject_id)
      .single(),
    supabase
      .from("enrollments")
      .select("student_id")
      .eq("subject_id", lecture.subject_id),
    supabase.from("attendance").select("*").eq("lecture_id", lectureId),
  ]);

  if (enrErr) throw new Error(enrErr.message);
  if (attErr) throw new Error(attErr.message);

  const studentIds = (enrollments ?? []).map((e) => e.student_id);
  const { data: students } =
    studentIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", studentIds)
          .order("full_name")
      : { data: [] };

  const attMap = new Map(
    (attendanceRows ?? []).map((row) => [row.student_id, row])
  );

  const roster: LectureAttendanceRosterItem[] = (students ?? []).map((st) => {
    const existing = attMap.get(st.id);
    return {
      student_id: st.id,
      full_name: st.full_name,
      email: st.email,
      status: existing?.status ?? "present",
      marked_at: existing?.marked_at ?? null,
    };
  });

  return {
    lecture: {
      id: lecture.id,
      subject_id: lecture.subject_id,
      subject_name: subject?.name ?? "Unknown Subject",
      subject_code: subject?.subject_code ?? "",
      starts_at: lecture.starts_at,
      ends_at: lecture.ends_at,
      status: lecture.status,
      attendance_finalized: lecture.attendance_finalized,
    },
    roster,
  };
}

export async function getStudentAttendanceReport(
  studentId: string
): Promise<StudentAttendanceReport> {
  const supabase = await createClient();

  const { data: enrollments, error: enrErr } = await supabase
    .from("enrollments")
    .select("subject_id")
    .eq("student_id", studentId);

  if (enrErr) throw new Error(enrErr.message);
  const enrolledSubjectIds = (enrollments ?? []).map((e) => e.subject_id);

  if (enrolledSubjectIds.length === 0) {
    return {
      overall_conducted: 0,
      overall_attended: 0,
      overall_percentage: null,
      below_threshold: false,
      subjects: [],
      recent_records: [],
    };
  }

  const [
    { data: subjects, error: subjErr },
    { data: finalizedLectures, error: lecErr },
    { data: attendanceRows, error: attErr },
  ] = await Promise.all([
    supabase
      .from("subjects")
      .select("id, name, subject_code")
      .in("id", enrolledSubjectIds)
      .order("subject_code"),
    supabase
      .from("lectures")
      .select("id, subject_id, starts_at, status, attendance_finalized")
      .in("subject_id", enrolledSubjectIds)
      .eq("status", "scheduled")
      .eq("attendance_finalized", true),
    supabase
      .from("attendance")
      .select("*")
      .eq("student_id", studentId)
      .order("marked_at", { ascending: false }),
  ]);

  if (subjErr) throw new Error(subjErr.message);
  if (lecErr) throw new Error(lecErr.message);
  if (attErr) throw new Error(attErr.message);

  const finalizedMap = new Map(
    (finalizedLectures ?? []).map((l) => [l.id, l])
  );
  const attendanceByLecture = new Map(
    (attendanceRows ?? []).map((a) => [a.lecture_id, a])
  );
  const subjectMap = new Map((subjects ?? []).map((s) => [s.id, s]));

  const summaryList: SubjectAttendanceSummary[] = (subjects ?? []).map(
    (subj) => {
      const subjectLectures = (finalizedLectures ?? []).filter(
        (l) => l.subject_id === subj.id
      );
      const conducted = subjectLectures.length;
      let attended = 0;
      for (const lec of subjectLectures) {
        const rec = attendanceByLecture.get(lec.id);
        if (rec?.status === "present") {
          attended += 1;
        }
      }
      const absent = Math.max(0, conducted - attended);
      const percentage =
        conducted > 0 ? Math.round((attended / conducted) * 1000) / 10 : null;

      return {
        subject_id: subj.id,
        subject_code: subj.subject_code,
        subject_name: subj.name,
        classes_conducted: conducted,
        classes_attended: attended,
        classes_absent: absent,
        percentage,
        below_threshold: percentage !== null && percentage < 75,
      };
    }
  );

  const overallConducted = summaryList.reduce(
    (acc, s) => acc + s.classes_conducted,
    0
  );
  const overallAttended = summaryList.reduce(
    (acc, s) => acc + s.classes_attended,
    0
  );
  const overallPercentage =
    overallConducted > 0
      ? Math.round((overallAttended / overallConducted) * 1000) / 10
      : null;

  const recentRecords = (attendanceRows ?? [])
    .filter((rec) => finalizedMap.has(rec.lecture_id))
    .slice(0, 15)
    .map((rec) => {
      const lec = finalizedMap.get(rec.lecture_id)!;
      const subj = subjectMap.get(lec.subject_id);
      return {
        id: rec.id,
        lecture_id: rec.lecture_id,
        subject_code: subj?.subject_code ?? "",
        subject_name: subj?.name ?? "Unknown Subject",
        starts_at: lec.starts_at,
        status: rec.status,
        marked_at: rec.marked_at,
      };
    });

  return {
    overall_conducted: overallConducted,
    overall_attended: overallAttended,
    overall_percentage: overallPercentage,
    below_threshold: overallPercentage !== null && overallPercentage < 75,
    subjects: summaryList,
    recent_records: recentRecords,
  };
}
