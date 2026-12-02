"use server";

import { revalidatePath } from "next/cache";
import { requireActionAuth } from "@/lib/permissions/roles";
import {
  saveAttendanceSchema,
  type SaveAttendanceInput,
} from "@/features/attendance/schemas/attendance.schema";
import type { ActionResult } from "@/features/auth/controllers/auth.controller";

export async function saveLectureAttendanceAction(
  input: SaveAttendanceInput
): Promise<ActionResult> {
  try {
    const { profile, supabase } = await requireActionAuth(["professor"]);
    const parsed = saveAttendanceSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid attendance records.",
      };
    }

    const { lecture_id, records } = parsed.data;

    // Verify lecture ownership & scheduled status
    const { data: lecture, error: lecErr } = await supabase
      .from("lectures")
      .select("id, professor_id, subject_id, status")
      .eq("id", lecture_id)
      .single();

    if (lecErr || !lecture) {
      return { success: false, error: "Lecture not found." };
    }

    if (lecture.professor_id !== profile.id) {
      return {
        success: false,
        error: "Forbidden: You can only record attendance for your own lectures.",
      };
    }

    if (lecture.status === "cancelled") {
      return {
        success: false,
        error: "Cannot record attendance for a cancelled lecture.",
      };
    }

    // Deduplicate by student_id & verify students are enrolled in the lecture's subject
    const { data: enrollments, error: enrErr } = await supabase
      .from("enrollments")
      .select("student_id")
      .eq("subject_id", lecture.subject_id);

    if (enrErr) return { success: false, error: enrErr.message };
    const enrolledSet = new Set((enrollments ?? []).map((e) => e.student_id));

    const dedupedMap = new Map<string, "present" | "absent">();
    for (const rec of records) {
      if (enrolledSet.has(rec.student_id)) {
        dedupedMap.set(rec.student_id, rec.status);
      }
    }

    if (dedupedMap.size === 0) {
      return {
        success: false,
        error: "No enrolled students selected for attendance.",
      };
    }

    const nowIso = new Date().toISOString();
    const upsertRows = Array.from(dedupedMap.entries()).map(
      ([student_id, status]) => ({
        lecture_id,
        student_id,
        status,
        marked_at: nowIso,
      })
    );

    const { error: upsertErr } = await supabase
      .from("attendance")
      .upsert(upsertRows, { onConflict: "lecture_id,student_id" });

    if (upsertErr) {
      return { success: false, error: upsertErr.message };
    }

    const { error: finalizeErr } = await supabase
      .from("lectures")
      .update({ attendance_finalized: true })
      .eq("id", lecture_id)
      .eq("professor_id", profile.id);

    if (finalizeErr) {
      return { success: false, error: finalizeErr.message };
    }

    revalidatePath("/dashboard");
    revalidatePath("/attendance");
    revalidatePath("/attendance/recovery");
    revalidatePath("/timetable");
    revalidatePath("/notifications");

    return {
      success: true,
      message: `Attendance saved and finalized for ${upsertRows.length} student(s).`,
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to save attendance.",
    };
  }
}
