import { format } from "date-fns";
import { createClient } from "@/lib/supabase/server";

export async function checkLectureConflicts(params: {
  lectureId?: string;
  professorId: string;
  classroomId: string;
  startsAt: string;
  endsAt: string;
}): Promise<{ conflict: false } | { conflict: true; message: string }> {
  const supabase = await createClient();

  let profQuery = supabase
    .from("lectures")
    .select("id, subject_id, starts_at, ends_at")
    .eq("professor_id", params.professorId)
    .eq("status", "scheduled")
    .lt("starts_at", params.endsAt)
    .gt("ends_at", params.startsAt);

  if (params.lectureId) {
    profQuery = profQuery.neq("id", params.lectureId);
  }

  const { data: profConflicts, error: profErr } = await profQuery.limit(1);
  if (profErr) {
    return { conflict: true, message: profErr.message };
  }

  if (profConflicts && profConflicts.length > 0) {
    const c = profConflicts[0];
    return {
      conflict: true,
      message: `Professor schedule conflict: Selected professor already has a scheduled lecture from ${format(new Date(c.starts_at), "hh:mm a")} to ${format(new Date(c.ends_at), "hh:mm a")} on ${format(new Date(c.starts_at), "MMM d, yyyy")}.`,
    };
  }

  let roomQuery = supabase
    .from("lectures")
    .select("id, classroom_id, starts_at, ends_at")
    .eq("classroom_id", params.classroomId)
    .eq("status", "scheduled")
    .lt("starts_at", params.endsAt)
    .gt("ends_at", params.startsAt);

  if (params.lectureId) {
    roomQuery = roomQuery.neq("id", params.lectureId);
  }

  const { data: roomConflicts, error: roomErr } = await roomQuery.limit(1);
  if (roomErr) {
    return { conflict: true, message: roomErr.message };
  }

  if (roomConflicts && roomConflicts.length > 0) {
    const c = roomConflicts[0];
    return {
      conflict: true,
      message: `Classroom booking conflict: Selected classroom is already booked from ${format(new Date(c.starts_at), "hh:mm a")} to ${format(new Date(c.ends_at), "hh:mm a")} on ${format(new Date(c.starts_at), "MMM d, yyyy")}.`,
    };
  }

  return { conflict: false };
}
