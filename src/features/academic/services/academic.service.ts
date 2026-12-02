import { createClient } from "@/lib/supabase/server";
import type {
  BatchRow,
  ClassroomRow,
  ProfileRow,
  SemesterRow,
} from "@/types/database.types";
import type { EnrollmentWithDetails } from "@/features/academic/models/enrollment.model";
import type {
  SemesterWithBatch,
  SubjectWithRelations,
} from "@/features/academic/models/subject.model";

export async function getBatches(): Promise<BatchRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("batches")
    .select("*")
    .order("start_year", { ascending: false })
    .order("name");

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getSemesters(): Promise<SemesterWithBatch[]> {
  const supabase = await createClient();
  const [{ data: semesters, error: semErr }, { data: batches, error: batErr }] =
    await Promise.all([
      supabase.from("semesters").select("*").order("name"),
      supabase.from("batches").select("*"),
    ]);

  if (semErr) throw new Error(semErr.message);
  if (batErr) throw new Error(batErr.message);

  const batchMap = new Map((batches ?? []).map((b) => [b.id, b]));
  return (semesters ?? []).map((s) => ({
    ...s,
    batch: batchMap.get(s.batch_id) ?? null,
  }));
}

export async function getClassrooms(): Promise<ClassroomRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classrooms")
    .select("*")
    .order("name");

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getSubjectsForRole(
  profile: ProfileRow
): Promise<SubjectWithRelations[]> {
  const supabase = await createClient();

  const [
    { data: subjects, error: subjErr },
    { data: semesters, error: semErr },
    { data: batches, error: batErr },
    { data: spRows, error: spErr },
    { data: enrollments, error: enrErr },
    { data: profiles, error: profErr },
  ] = await Promise.all([
    supabase.from("subjects").select("*").order("subject_code"),
    supabase.from("semesters").select("*"),
    supabase.from("batches").select("*"),
    supabase.from("subject_professors").select("*"),
    supabase.from("enrollments").select("id, student_id, subject_id"),
    supabase
      .from("profiles")
      .select("id, full_name, email, role")
      .eq("role", "professor"),
  ]);

  if (subjErr) throw new Error(subjErr.message);
  if (semErr) throw new Error(semErr.message);
  if (batErr) throw new Error(batErr.message);
  if (spErr) throw new Error(spErr.message);
  if (enrErr) throw new Error(enrErr.message);
  if (profErr) throw new Error(profErr.message);

  const batchMap = new Map((batches ?? []).map((b) => [b.id, b]));
  const semesterMap = new Map(
    (semesters ?? []).map((s) => [
      s.id,
      { ...s, batch: batchMap.get(s.batch_id) ?? null },
    ])
  );
  const profMap = new Map((profiles ?? []).map((p) => [p.id, p]));

  const enrollmentCountBySubject = new Map<string, number>();
  for (const enr of enrollments ?? []) {
    enrollmentCountBySubject.set(
      enr.subject_id,
      (enrollmentCountBySubject.get(enr.subject_id) ?? 0) + 1
    );
  }

  let list = subjects ?? [];

  if (profile.role === "professor") {
    const assignedIds = new Set(
      (spRows ?? [])
        .filter((sp) => sp.professor_id === profile.id)
        .map((sp) => sp.subject_id)
    );
    list = list.filter((s) => assignedIds.has(s.id));
  } else if (profile.role === "student") {
    const enrolledIds = new Set(
      (enrollments ?? [])
        .filter((e) => e.student_id === profile.id)
        .map((e) => e.subject_id)
    );
    list = list.filter((s) => enrolledIds.has(s.id));
  }

  return list.map((subj) => {
    const profs = (spRows ?? [])
      .filter((sp) => sp.subject_id === subj.id)
      .map((sp) => profMap.get(sp.professor_id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => ({
        id: p.id,
        full_name: p.full_name,
        email: p.email,
      }));

    return {
      ...subj,
      semester: semesterMap.get(subj.semester_id) ?? null,
      professors: profs,
      enrolled_count: enrollmentCountBySubject.get(subj.id) ?? 0,
    };
  });
}

export async function getStudentsWithDetails(): Promise<
  Array<
    ProfileRow & {
      batch: BatchRow | null;
      semester: SemesterRow | null;
      enrolled_subject_ids: string[];
    }
  >
> {
  const supabase = await createClient();
  const [
    { data: students, error: stuErr },
    { data: batches, error: batErr },
    { data: semesters, error: semErr },
    { data: enrollments, error: enrErr },
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .eq("role", "student")
      .order("full_name"),
    supabase.from("batches").select("*"),
    supabase.from("semesters").select("*"),
    supabase.from("enrollments").select("student_id, subject_id"),
  ]);

  if (stuErr) throw new Error(stuErr.message);
  if (batErr) throw new Error(batErr.message);
  if (semErr) throw new Error(semErr.message);
  if (enrErr) throw new Error(enrErr.message);

  const batchMap = new Map((batches ?? []).map((b) => [b.id, b]));
  const semesterMap = new Map((semesters ?? []).map((s) => [s.id, s]));

  return (students ?? []).map((st) => ({
    ...st,
    batch: st.batch_id ? batchMap.get(st.batch_id) ?? null : null,
    semester: st.semester_id ? semesterMap.get(st.semester_id) ?? null : null,
    enrolled_subject_ids: (enrollments ?? [])
      .filter((e) => e.student_id === st.id)
      .map((e) => e.subject_id),
  }));
}

export async function getProfessorsWithDetails(): Promise<
  Array<
    ProfileRow & {
      assigned_subject_ids: string[];
    }
  >
> {
  const supabase = await createClient();
  const [{ data: professors, error: profErr }, { data: spRows, error: spErr }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("role", "professor")
        .order("full_name"),
      supabase.from("subject_professors").select("professor_id, subject_id"),
    ]);

  if (profErr) throw new Error(profErr.message);
  if (spErr) throw new Error(spErr.message);

  return (professors ?? []).map((prof) => ({
    ...prof,
    assigned_subject_ids: (spRows ?? [])
      .filter((sp) => sp.professor_id === prof.id)
      .map((sp) => sp.subject_id),
  }));
}

export async function getEnrollments(): Promise<EnrollmentWithDetails[]> {
  const supabase = await createClient();
  const [
    { data: enrollments, error: enrErr },
    { data: students, error: stuErr },
    { data: subjects, error: subjErr },
  ] = await Promise.all([
    supabase
      .from("enrollments")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("profiles")
      .select("id, full_name, email, batch_id, semester_id")
      .eq("role", "student"),
    supabase.from("subjects").select("id, name, subject_code, semester_id"),
  ]);

  if (enrErr) throw new Error(enrErr.message);
  if (stuErr) throw new Error(stuErr.message);
  if (subjErr) throw new Error(subjErr.message);

  const studentMap = new Map((students ?? []).map((s) => [s.id, s]));
  const subjectMap = new Map((subjects ?? []).map((s) => [s.id, s]));

  return (enrollments ?? []).map((enr) => ({
    ...enr,
    student: studentMap.get(enr.student_id) ?? null,
    subject: subjectMap.get(enr.subject_id) ?? null,
  }));
}
