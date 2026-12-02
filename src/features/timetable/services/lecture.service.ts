import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database.types";
import type { LectureWithRelations } from "@/features/timetable/models/lecture.model";

export async function getLecturesForRole(
  profile: ProfileRow
): Promise<LectureWithRelations[]> {
  const supabase = await createClient();

  let lecturesQuery = supabase
    .from("lectures")
    .select("*")
    .order("starts_at", { ascending: true });

  if (profile.role === "professor") {
    lecturesQuery = lecturesQuery.eq("professor_id", profile.id);
  }

  const [
    { data: lectures, error: lecErr },
    { data: subjects, error: subjErr },
    { data: classrooms, error: roomErr },
    { data: professors, error: profErr },
    { data: enrollments },
  ] = await Promise.all([
    lecturesQuery,
    supabase.from("subjects").select("id, name, subject_code"),
    supabase.from("classrooms").select("id, name, capacity"),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("role", "professor"),
    profile.role === "student"
      ? supabase
          .from("enrollments")
          .select("subject_id")
          .eq("student_id", profile.id)
      : Promise.resolve({ data: null }),
  ]);

  if (lecErr) throw new Error(lecErr.message);
  if (subjErr) throw new Error(subjErr.message);
  if (roomErr) throw new Error(roomErr.message);
  if (profErr) throw new Error(profErr.message);

  const subjectMap = new Map((subjects ?? []).map((s) => [s.id, s]));
  const roomMap = new Map((classrooms ?? []).map((c) => [c.id, c]));
  const profMap = new Map((professors ?? []).map((p) => [p.id, p]));

  let filtered = lectures ?? [];
  if (profile.role === "student") {
    const enrolledIds = new Set((enrollments ?? []).map((e) => e.subject_id));
    filtered = filtered.filter((l) => enrolledIds.has(l.subject_id));
  }

  return filtered.map((l) => ({
    ...l,
    subject: subjectMap.get(l.subject_id) ?? null,
    classroom: roomMap.get(l.classroom_id) ?? null,
    professor: profMap.get(l.professor_id) ?? null,
  }));
}
