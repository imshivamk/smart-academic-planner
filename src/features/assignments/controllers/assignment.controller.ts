"use server";

import { revalidatePath } from "next/cache";
import { requireActionAuth } from "@/lib/permissions/roles";
import {
  assignmentFormSchema,
  evaluateSubmissionSchema,
  submitAssignmentSchema,
  type AssignmentFormInput,
  type EvaluateSubmissionInput,
  type SubmitAssignmentInput,
} from "@/features/assignments/schemas/assignment.schema";
import type { ActionResult } from "@/features/auth/controllers/auth.controller";

function revalidateAssignmentPaths(assignmentId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/assignments");
  if (assignmentId) revalidatePath(`/assignments/${assignmentId}`);
  revalidatePath("/submissions");
  revalidatePath("/notifications");
  revalidatePath("/tasks");
}

export async function saveAssignmentAction(
  input: AssignmentFormInput
): Promise<ActionResult> {
  try {
    const { profile, supabase } = await requireActionAuth(["professor"]);
    const parsed = assignmentFormSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid assignment details.",
      };
    }

    const {
      id,
      subject_id,
      title,
      description,
      due_at,
      max_marks,
      attachment_url,
      status,
    } = parsed.data;

    // Verify professor is assigned to subject
    const { data: assigned, error: assignErr } = await supabase
      .from("subject_professors")
      .select("id")
      .eq("professor_id", profile.id)
      .eq("subject_id", subject_id)
      .maybeSingle();

    if (assignErr || !assigned) {
      return {
        success: false,
        error: "Forbidden: You can only manage assignments for your assigned subjects.",
      };
    }

    const dueIso = new Date(due_at).toISOString();
    if (Number.isNaN(new Date(dueIso).getTime())) {
      return { success: false, error: "Invalid deadline date/time." };
    }

    if (id) {
      const { error } = await supabase
        .from("assignments")
        .update({
          subject_id,
          title,
          description: description || null,
          due_at: dueIso,
          max_marks,
          attachment_url: attachment_url || null,
          status,
        })
        .eq("id", id)
        .eq("professor_id", profile.id);

      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from("assignments").insert({
        subject_id,
        professor_id: profile.id,
        title,
        description: description || null,
        due_at: dueIso,
        max_marks,
        attachment_url: attachment_url || null,
        status,
      });

      if (error) return { success: false, error: error.message };
    }

    revalidateAssignmentPaths(id);
    return {
      success: true,
      message: id
        ? "Assignment updated successfully."
        : status === "published"
          ? "Assignment published to students."
          : "Assignment saved as draft.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save assignment.",
    };
  }
}

export async function publishAssignmentAction(
  assignmentId: string
): Promise<ActionResult> {
  try {
    const { profile, supabase } = await requireActionAuth(["professor"]);
    const { error } = await supabase
      .from("assignments")
      .update({ status: "published" })
      .eq("id", assignmentId)
      .eq("professor_id", profile.id);

    if (error) return { success: false, error: error.message };
    revalidateAssignmentPaths(assignmentId);
    return { success: true, message: "Assignment published to students." };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to publish assignment.",
    };
  }
}

export async function deleteAssignmentAction(
  assignmentId: string
): Promise<ActionResult> {
  try {
    const { profile, supabase } = await requireActionAuth(["professor", "admin"]);
    let query = supabase.from("assignments").delete().eq("id", assignmentId);
    if (profile.role === "professor") {
      query = query.eq("professor_id", profile.id);
    }
    const { error } = await query;
    if (error) return { success: false, error: error.message };
    revalidateAssignmentPaths(assignmentId);
    return { success: true, message: "Assignment deleted." };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to delete assignment.",
    };
  }
}

export async function submitAssignmentAction(
  input: SubmitAssignmentInput
): Promise<ActionResult> {
  try {
    const { profile, supabase } = await requireActionAuth(["student"]);
    const parsed = submitAssignmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid submission data.",
      };
    }

    const { assignment_id, file_url, file_name } = parsed.data;

    // Fetch assignment & check published + deadline + enrollment
    const { data: assignment, error: assErr } = await supabase
      .from("assignments")
      .select("id, subject_id, status, due_at")
      .eq("id", assignment_id)
      .single();

    if (assErr || !assignment) {
      return { success: false, error: "Assignment not found." };
    }

    if (assignment.status !== "published") {
      return {
        success: false,
        error: "This assignment is not open for submissions.",
      };
    }

    if (new Date(assignment.due_at).getTime() < Date.now()) {
      return {
        success: false,
        error: "Submission deadline has passed. Late replacements are blocked.",
      };
    }

    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("id")
      .eq("student_id", profile.id)
      .eq("subject_id", assignment.subject_id)
      .maybeSingle();

    if (!enrollment) {
      return {
        success: false,
        error: "Forbidden: You are not enrolled in this subject.",
      };
    }

    const { data: existing } = await supabase
      .from("submissions")
      .select("id, evaluated_at, marks")
      .eq("assignment_id", assignment_id)
      .eq("student_id", profile.id)
      .maybeSingle();

    if (existing && (existing.evaluated_at !== null || existing.marks !== null)) {
      return {
        success: false,
        error: "Your submission has already been evaluated and cannot be replaced.",
      };
    }

    const { error } = await supabase.from("submissions").upsert(
      {
        assignment_id,
        student_id: profile.id,
        file_url,
        file_name: file_name || "submission.pdf",
        submitted_at: new Date().toISOString(),
      },
      { onConflict: "assignment_id,student_id" }
    );

    if (error) return { success: false, error: error.message };
    revalidateAssignmentPaths(assignment_id);
    return {
      success: true,
      message: existing
        ? "Submission replaced successfully."
        : "Assignment submitted successfully.",
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to submit assignment.",
    };
  }
}

export async function evaluateSubmissionAction(
  input: EvaluateSubmissionInput
): Promise<ActionResult> {
  try {
    const { profile, supabase } = await requireActionAuth(["professor"]);
    const parsed = evaluateSubmissionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid evaluation marks.",
      };
    }

    const { submission_id, marks, feedback } = parsed.data;

    // Fetch submission & parent assignment to verify professor ownership and max_marks
    const { data: submission, error: subErr } = await supabase
      .from("submissions")
      .select("id, assignment_id")
      .eq("id", submission_id)
      .single();

    if (subErr || !submission) {
      return { success: false, error: "Submission not found." };
    }

    const { data: assignment, error: assErr } = await supabase
      .from("assignments")
      .select("id, professor_id, max_marks")
      .eq("id", submission.assignment_id)
      .single();

    if (assErr || !assignment) {
      return { success: false, error: "Parent assignment not found." };
    }

    if (assignment.professor_id !== profile.id) {
      return {
        success: false,
        error: "Forbidden: You can only evaluate submissions for your assignments.",
      };
    }

    if (marks < 0 || marks > Number(assignment.max_marks)) {
      return {
        success: false,
        error: `Marks must be between 0 and ${assignment.max_marks}.`,
      };
    }

    const { error } = await supabase
      .from("submissions")
      .update({
        marks,
        feedback: feedback || null,
        evaluated_at: new Date().toISOString(),
      })
      .eq("id", submission_id);

    if (error) return { success: false, error: error.message };
    revalidateAssignmentPaths(assignment.id);
    return { success: true, message: "Evaluation saved." };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to save evaluation.",
    };
  }
}
