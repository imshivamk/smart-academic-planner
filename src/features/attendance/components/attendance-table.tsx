"use client";

import * as React from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  AlertTriangle,
  CalendarCheck,
  Check,
  CheckSquare,
  Save,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { saveLectureAttendanceAction } from "@/features/attendance/controllers/attendance.controller";
import type { LectureWithRelations } from "@/features/timetable/models/lecture.model";
import type { LectureAttendanceRosterItem } from "@/features/attendance/models/attendance.model";

interface AttendanceTableProps {
  lectures: LectureWithRelations[];
  initialLectureId: string | null;
  initialRoster: LectureAttendanceRosterItem[];
}

export function AttendanceTable({
  lectures,
  initialLectureId,
  initialRoster,
}: AttendanceTableProps) {
  const scheduledLectures = React.useMemo(
    () => lectures.filter((l) => l.status === "scheduled"),
    [lectures]
  );

  const [selectedLectureId, setSelectedLectureId] = React.useState(
    initialLectureId ?? scheduledLectures[0]?.id ?? ""
  );
  const [roster, setRoster] =
    React.useState<LectureAttendanceRosterItem[]>(initialRoster);
  const [loadingRoster, setLoadingRoster] = React.useState(false);
  const [saving, startSaveTransition] = React.useTransition();

  const selectedLecture = scheduledLectures.find(
    (l) => l.id === selectedLectureId
  );

  const loadRoster = async (lectureId: string) => {
    setSelectedLectureId(lectureId);
    if (!lectureId) {
      setRoster([]);
      return;
    }
    setLoadingRoster(true);
    try {
      const res = await fetch(
        `/api/attendance/roster?lectureId=${encodeURIComponent(lectureId)}`
      );
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Failed to load student roster.");
        setRoster([]);
        return;
      }
      setRoster(json.roster ?? []);
    } catch {
      toast.error("Failed to fetch enrolled students.");
    } finally {
      setLoadingRoster(false);
    }
  };

  const setStudentStatus = (
    studentId: string,
    status: "present" | "absent"
  ) => {
    setRoster((prev) =>
      prev.map((item) =>
        item.student_id === studentId ? { ...item, status } : item
      )
    );
  };

  const markAll = (status: "present" | "absent") => {
    setRoster((prev) => prev.map((item) => ({ ...item, status })));
  };

  const handleSave = () => {
    if (!selectedLectureId || roster.length === 0) return;
    startSaveTransition(async () => {
      const res = await saveLectureAttendanceAction({
        lecture_id: selectedLectureId,
        records: roster.map((r) => ({
          student_id: r.student_id,
          status: r.status,
        })),
      });
      if (res.success) {
        toast.success(res.message ?? "Attendance finalized.");
        await loadRoster(selectedLectureId);
      } else {
        toast.error(res.error);
      }
    });
  };

  const presentCount = roster.filter((r) => r.status === "present").length;
  const absentCount = roster.length - presentCount;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Attendance Management"
        description="Select a scheduled lecture, mark student attendance, and view previously finalized attendance."
      />

      {scheduledLectures.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No scheduled lectures available"
          description="No lectures have been scheduled for your subjects yet. Once an administrator schedules a lecture, you can mark attendance here."
        />
      ) : (
        <>
          <Card>
            <CardContent className="p-5 space-y-4">
              <div className="grid gap-4 md:grid-cols-2 md:items-end">
                <div className="space-y-1.5">
                  <Label htmlFor="att-lecture">Select Scheduled Lecture</Label>
                  <Select
                    id="att-lecture"
                    value={selectedLectureId}
                    onChange={(e) => loadRoster(e.target.value)}
                  >
                    {scheduledLectures.map((lec) => (
                      <option key={lec.id} value={lec.id}>
                        {lec.subject?.subject_code} — {lec.subject?.name} (
                        {format(
                          new Date(lec.starts_at),
                          "MMM d, yyyy hh:mm a"
                        )}
                        ){lec.attendance_finalized ? " [Recorded]" : ""}
                      </option>
                    ))}
                  </Select>
                </div>

                {selectedLecture && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-4 py-2.5 text-xs dark:bg-slate-800/70">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {selectedLecture.subject?.name}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        {selectedLecture.classroom?.name} •{" "}
                        {format(
                          new Date(selectedLecture.starts_at),
                          "EEE, MMM d • hh:mm a"
                        )}
                      </p>
                    </div>
                    <Badge
                      variant={
                        selectedLecture.attendance_finalized
                          ? "success"
                          : "warning"
                      }
                    >
                      {selectedLecture.attendance_finalized
                        ? "Finalized"
                        : "Pending"}
                    </Badge>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {loadingRoster ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Loading enrolled student roster...
              </CardContent>
            </Card>
          ) : roster.length === 0 ? (
            <Alert variant="warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <p className="text-sm">
                No students are enrolled in{" "}
                <strong>{selectedLecture?.subject?.name}</strong> yet. Ask an
                administrator to enroll students first.
              </p>
            </Alert>
          ) : (
            <Card>
              <CardHeader className="flex flex-col gap-3 border-b border-slate-100 pb-4 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <CalendarCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                    Student Roster ({roster.length})
                  </CardTitle>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Present: <strong className="text-emerald-700 dark:text-emerald-400">{presentCount}</strong>{" "}
                    • Absent: <strong className="text-red-600 dark:text-red-400">{absentCount}</strong>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => markAll("present")}
                  >
                    Mark All Present
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => markAll("absent")}
                  >
                    Mark All Absent
                  </Button>
                  <Button size="sm" onClick={handleSave} disabled={saving}>
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Saving..." : "Save Attendance"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {roster.map((student) => (
                    <div
                      key={student.student_id}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/75 dark:hover:bg-slate-800/40"
                    >
                      <div>
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {student.full_name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {student.email}
                          {student.marked_at && (
                            <>
                              {" "}
                              • Last saved{" "}
                              {format(
                                new Date(student.marked_at),
                                "MMM d, hh:mm a"
                              )}
                            </>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusBadge status={student.status} />
                        <div className="flex overflow-hidden rounded-lg border border-slate-200 dark:border-slate-700">
                          <button
                            type="button"
                            onClick={() =>
                              setStudentStatus(student.student_id, "present")
                            }
                            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                              student.status === "present"
                                ? "bg-emerald-600 text-white"
                                : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setStudentStatus(student.student_id, "absent")
                            }
                            className={`flex items-center gap-1 border-l border-slate-200 px-3 py-1.5 text-xs font-medium transition-colors dark:border-slate-700 cursor-pointer ${
                              student.status === "absent"
                                ? "bg-red-600 text-white"
                                : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
                            }`}
                          >
                            <X className="h-3.5 w-3.5" />
                            Absent
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
