import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/types/database.types";
import type { SubmissionWithRelations } from "@/features/assignments/models/submission.model";

export async function getSubmissionsForRole(
  profile: ProfileRow,
  assignmentId?: string
): Promise<SubmissionWithRelations[]> {
  const supabase = await createClient();

  let subQuery = supabase
    .from("submissions")
    .select("*")
    .order("submitted_at", { ascending: false });

  if (profile.role === "student") {
    subQuery = subQuery.eq("student_id", profile.id);
  }
  if (assignmentId) {
    subQuery = subQuery.eq("assignment_id", assignmentId);
  }

  const [
    { data: submissions, error: subErr },
    { data: assignments, error: assErr },
    { data: subjects, error: subjErr },
    { data: students, error: stuErr },
  ] = await Promise.all([
    subQuery,
    supabase
      .from("assignments")
      .select("id, title, due_at, max_marks, subject_id, professor_id"),
    supabase.from("subjects").select("id, name, subject_code"),
    supabase
      .from("profiles")
      .select("id, full_name, email")
      .eq("role", "student"),
  ]);

  if (subErr) throw new Error(subErr.message);
  if (assErr) throw new Error(assErr.message);
  if (subjErr) throw new Error(subjErr.message);
  if (stuErr) throw new Error(stuErr.message);

  const subjectMap = new Map((subjects ?? []).map((s) => [s.id, s]));
  const assignmentMap = new Map((assignments ?? []).map((a) => [a.id, a]));
  const studentMap = new Map((students ?? []).map((s) => [s.id, s]));

  let filtered = submissions ?? [];
  if (profile.role === "professor") {
    const ownedAssignmentIds = new Set(
      (assignments ?? [])
        .filter((a) => a.professor_id === profile.id)
        .map((a) => a.id)
    );
    filtered = filtered.filter((s) => ownedAssignmentIds.has(s.assignment_id));
  }

  return filtered.map((sub) => {
    const assignment = assignmentMap.get(sub.assignment_id);
    const subject = assignment ? subjectMap.get(assignment.subject_id) : null;
    return {
      ...sub,
      student: studentMap.get(sub.student_id) ?? null,
      assignment: assignment
        ? {
            id: assignment.id,
            title: assignment.title,
            due_at: assignment.due_at,
            max_marks: assignment.max_marks,
            subject_id: assignment.subject_id,
            subject_name: subject?.name ?? "Unknown Subject",
            subject_code: subject?.subject_code ?? "",
          }
        : null,
    };
  });
}
