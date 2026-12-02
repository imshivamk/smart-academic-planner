"use server";

import { revalidatePath } from "next/cache";
import { requireActionAuth } from "@/lib/permissions/roles";
import {
  lectureFormSchema,
  type LectureFormInput,
} from "@/features/timetable/schemas/lecture.schema";
import { checkLectureConflicts } from "@/features/timetable/services/conflict.service";
import type { ActionResult } from "@/features/auth/controllers/auth.controller";

function revalidateTimetablePaths() {
  revalidatePath("/dashboard");
  revalidatePath("/timetable");
  revalidatePath("/attendance");
  revalidatePath("/notifications");
}

function mapPgLectureError(message: string): string {
  if (message.includes("PROFESSOR_CONFLICT")) {
    return message.replace(/^.*PROFESSOR_CONFLICT:\s*/, "");
  }
  if (message.includes("CLASSROOM_CONFLICT")) {
    return message.replace(/^.*CLASSROOM_CONFLICT:\s*/, "");
  }
  if (message.includes("UNASSIGNED_SUBJECT")) {
    return "The selected professor is not assigned to this subject.";
  }
  if (message.includes("INVALID_TIME_RANGE")) {
    return "End time must be later than start time.";
  }
  return message;
}

export async function saveLectureAction(
  input: LectureFormInput
): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const parsed = lectureFormSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid lecture details.",
      };
    }

    const {
      id,
      subject_id,
      professor_id,
      classroom_id,
      lecture_date,
      start_time,
      end_time,
      description,
    } = parsed.data;

    // Verify professor assignment to the selected subject server-side
    const { data: assigned, error: assignErr } = await supabase
      .from("subject_professors")
      .select("id")
      .eq("professor_id", professor_id)
      .eq("subject_id", subject_id)
      .maybeSingle();

    if (assignErr || !assigned) {
      return {
        success: false,
        error: "The selected professor is not assigned to this subject.",
      };
    }

    const startsAt = new Date(`${lecture_date}T${start_time}:00`).toISOString();
    const endsAt = new Date(`${lecture_date}T${end_time}:00`).toISOString();

    if (new Date(endsAt) <= new Date(startsAt)) {
      return {
        success: false,
        error: "End time must be later than start time.",
      };
    }

    if (id) {
      const { data: existing, error: existingErr } = await supabase
        .from("lectures")
        .select("id, status")
        .eq("id", id)
        .single();

      if (existingErr || !existing) {
        return { success: false, error: "Lecture not found." };
      }
    }

    const conflictCheck = await checkLectureConflicts({
      lectureId: id,
      professorId: professor_id,
      classroomId: classroom_id,
      startsAt,
      endsAt,
    });

    if (conflictCheck.conflict) {
      return { success: false, error: conflictCheck.message };
    }

    if (id) {
      const { error } = await supabase
        .from("lectures")
        .update({
          subject_id,
          professor_id,
          classroom_id,
          starts_at: startsAt,
          ends_at: endsAt,
          description: description || null,
        })
        .eq("id", id);

      if (error) {
        return { success: false, error: mapPgLectureError(error.message) };
      }
    } else {
      const { error } = await supabase.from("lectures").insert({
        subject_id,
        professor_id,
        classroom_id,
        starts_at: startsAt,
        ends_at: endsAt,
        description: description || null,
        status: "scheduled",
      });

      if (error) {
        return { success: false, error: mapPgLectureError(error.message) };
      }
    }

    revalidateTimetablePaths();
    return {
      success: true,
      message: id
        ? "Lecture updated successfully."
        : "Lecture scheduled successfully.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to schedule lecture.",
    };
  }
}

export async function cancelLectureAction(
  lectureId: string
): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const { error } = await supabase
      .from("lectures")
      .update({ status: "cancelled" })
      .eq("id", lectureId);

    if (error) return { success: false, error: error.message };
    revalidateTimetablePaths();
    return { success: true, message: "Lecture cancelled." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to cancel lecture.",
    };
  }
}

export async function deleteLectureAction(
  lectureId: string
): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const { error } = await supabase
      .from("lectures")
      .delete()
      .eq("id", lectureId);
    if (error) return { success: false, error: error.message };
    revalidateTimetablePaths();
    return { success: true, message: "Lecture deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete lecture.",
    };
  }
}
