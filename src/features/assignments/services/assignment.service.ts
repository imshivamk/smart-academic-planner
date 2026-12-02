import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database.types";
import type { AssignmentWithRelations } from "@/features/assignments/models/assignment.model";

export async function getAssignmentsForRole(
  profile: ProfileRow
): Promise<AssignmentWithRelations[]> {
  const supabase = await createClient();

  let query = supabase
    .from("assignments")
    .select("*")
    .order("due_at", { ascending: true });

  if (profile.role === "professor") {
    query = query.eq("professor_id", profile.id);
  } else if (profile.role === "student") {
    query = query.eq("status", "published");
  }

  const [
    { data: assignments, error: assErr },
    { data: subjects, error: subjErr },
    { data: professors, error: profErr },
    { data: allSubmissionRefs },
    { data: studentSubmissions },
  ] = await Promise.all([
    query,
    supabase.from("subjects").select("id, name, subject_code"),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("role", "professor"),
    supabase.from("submissions").select("id, assignment_id"),
    profile.role === "student"
      ? supabase.from("submissions").select("*").eq("student_id", profile.id)
      : Promise.resolve({ data: null }),
  ]);

  if (assErr) throw new Error(assErr.message);
  if (subjErr) throw new Error(subjErr.message);
  if (profErr) throw new Error(profErr.message);

  const subjectMap = new Map((subjects ?? []).map((s) => [s.id, s]));
  const profMap = new Map((professors ?? []).map((p) => [p.id, p]));

  const countByAssignment = new Map<string, number>();
  for (const sub of allSubmissionRefs ?? []) {
    countByAssignment.set(
      sub.assignment_id,
      (countByAssignment.get(sub.assignment_id) ?? 0) + 1
    );
  }

  const mySubmissionByAssignment = new Map<
    string,
    AssignmentWithRelations["my_submission"]
  >();
  for (const sub of studentSubmissions ?? []) {
    mySubmissionByAssignment.set(sub.assignment_id, {
      id: sub.id,
      file_url: sub.file_url,
      file_name: sub.file_name,
      submitted_at: sub.submitted_at,
      marks: sub.marks,
      feedback: sub.feedback,
      evaluated_at: sub.evaluated_at,
    });
  }

  return (assignments ?? []).map((a) => ({
    ...a,
    subject: subjectMap.get(a.subject_id) ?? null,
    professor: profMap.get(a.professor_id) ?? null,
    submission_count: countByAssignment.get(a.id) ?? 0,
    my_submission: mySubmissionByAssignment.get(a.id) ?? null,
  }));
}

export async function getAssignmentByIdForRole(
  assignmentId: string,
  profile: ProfileRow
): Promise<AssignmentWithRelations | null> {
  const all = await getAssignmentsForRole(profile);
  return all.find((a) => a.id === assignmentId) ?? null;
}
