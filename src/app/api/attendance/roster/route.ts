import { NextResponse } from "next/server";
import { requireActionAuth } from "@/lib/permissions/roles";
import { getLectureRosterForAttendance } from "@/features/attendance/services/attendance.service";

export async function GET(request: Request) {
  try {
    const { profile } = await requireActionAuth(["professor", "admin"]);
    const { searchParams } = new URL(request.url);
    const lectureId = searchParams.get("lectureId");

    if (!lectureId) {
      return NextResponse.json(
        { error: "lectureId query parameter is required." },
        { status: 400 }
      );
    }

    const data = await getLectureRosterForAttendance(lectureId, profile);
    if (!data.lecture) {
      return NextResponse.json(
        { error: "Lecture not found or access denied." },
        { status: 404 }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to load lecture roster.";
    const status = message.startsWith("Unauthorized")
      ? 401
      : message.startsWith("Forbidden")
        ? 403
        : message.includes("not configured")
          ? 503
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
