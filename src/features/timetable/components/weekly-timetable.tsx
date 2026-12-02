"use client";

import * as React from "react";
import {
  addDays,
  endOfWeek,
  format,
  isSameDay,
  isWithinInterval,
  startOfWeek,
} from "date-fns";
import { toast } from "sonner";
import { Calendar, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { FormDialog } from "@/components/shared/form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { LectureCard } from "@/features/timetable/components/lecture-card";
import { LectureForm } from "@/features/timetable/components/lecture-form";
import { cancelLectureAction } from "@/features/timetable/controllers/timetable.controller";
import type { ClassroomRow, UserRole } from "@/types/database.types";
import type { SubjectWithRelations } from "@/features/academic/models/subject.model";
import type { LectureWithRelations } from "@/features/timetable/models/lecture.model";

interface WeeklyTimetableProps {
  role: UserRole;
  lectures: LectureWithRelations[];
  subjects: SubjectWithRelations[];
  classrooms: ClassroomRow[];
}

export function WeeklyTimetable({
  role,
  lectures,
  subjects,
  classrooms,
}: WeeklyTimetableProps) {
  const [weekAnchor, setWeekAnchor] = React.useState(() => new Date());
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingLecture, setEditingLecture] =
    React.useState<LectureWithRelations | null>(null);
  const [cancellingLecture, setCancellingLecture] =
    React.useState<LectureWithRelations | null>(null);
  const [pendingCancel, startCancelTransition] = React.useTransition();

  const weekStart = startOfWeek(weekAnchor, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(weekAnchor, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const lecturesInWeek = lectures.filter((lec) => {
    const d = new Date(lec.starts_at);
    return isWithinInterval(d, { start: weekStart, end: weekEnd });
  });

  const canManage = role === "admin";

  return (
    <div className="space-y-6">
      <PageHeader
        title={role === "admin" ? "Lecture Scheduling" : "Weekly Timetable"}
        description={
          role === "admin"
            ? "Schedule lectures across subjects and classrooms with automatic professor and classroom conflict detection."
            : role === "professor"
              ? "Your scheduled lectures across assigned subjects."
              : "Your scheduled classes across all enrolled subjects."
        }
        actions={
          canManage ? (
            <Button
              onClick={() => {
                setEditingLecture(null);
                setDialogOpen(true);
              }}
              disabled={subjects.length === 0 || classrooms.length === 0}
            >
              <Plus className="h-4 w-4" />
              Schedule Lecture
            </Button>
          ) : undefined
        }
      />

      {/* Week Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {format(weekStart, "MMM d")} – {format(weekEnd, "MMM d, yyyy")}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            ({lecturesInWeek.filter((l) => l.status === "scheduled").length}{" "}
            scheduled)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekAnchor((d) => addDays(d, -7))}
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekAnchor(new Date())}
          >
            This Week
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekAnchor((d) => addDays(d, 7))}
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {lectures.length === 0 ? (
        <EmptyState
          icon={Calendar}
          title="No lectures scheduled yet"
          description={
            canManage
              ? "Schedule your first lecture for a subject. Classroom and professor overlaps are automatically prevented."
              : role === "professor"
                ? "No lectures have been scheduled for your assigned subjects yet."
                : "No lectures have been scheduled for your enrolled subjects yet."
          }
          actionLabel={
            canManage && subjects.length > 0 && classrooms.length > 0
              ? "Schedule Lecture"
              : undefined
          }
          onAction={
            canManage && subjects.length > 0 && classrooms.length > 0
              ? () => {
                  setEditingLecture(null);
                  setDialogOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {weekDays.slice(0, 6).map((day) => {
            const dayLectures = lecturesInWeek.filter((lec) =>
              isSameDay(new Date(lec.starts_at), day)
            );
            const isToday = isSameDay(day, new Date());

            return (
              <Card
                key={day.toISOString()}
                className={isToday ? "border-indigo-300 ring-1 ring-indigo-100 dark:border-indigo-700 dark:ring-indigo-900/50" : ""}
              >
                <CardHeader className="border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold">
                      {format(day, "EEEE")}
                    </CardTitle>
                    <span
                      className={`text-xs font-medium ${
                        isToday ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500 dark:text-slate-400"
                      }`}
                    >
                      {format(day, "MMM d")}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 pt-3">
                  {dayLectures.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                      No lectures
                    </p>
                  ) : (
                    dayLectures.map((lec) => (
                      <LectureCard
                        key={lec.id}
                        lecture={lec}
                        canManage={canManage}
                        onEdit={(l) => {
                          setEditingLecture(l);
                          setDialogOpen(true);
                        }}
                        onCancel={(l) => setCancellingLecture(l)}
                      />
                    ))
                  )}
                </CardContent>
              </Card>
            );
          })}

          {/* Sunday + Other Weeks Summary */}
          <Card className="md:col-span-2 xl:col-span-2">
            <CardHeader className="border-b border-slate-100 pb-3 dark:border-slate-800">
              <CardTitle className="text-sm font-semibold">
                All Upcoming &amp; Scheduled Lectures ({lectures.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {lectures.map((lec) => (
                  <div
                    key={lec.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-xs dark:border-slate-800"
                  >
                    <div>
                      <span className="font-semibold text-indigo-700 dark:text-indigo-400">
                        {lec.subject?.subject_code}
                      </span>{" "}
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {lec.subject?.name}
                      </span>
                      <p className="text-slate-500 dark:text-slate-400">
                        {format(new Date(lec.starts_at), "EEE, MMM d • hh:mm a")}{" "}
                        – {format(new Date(lec.ends_at), "hh:mm a")} •{" "}
                        {lec.classroom?.name}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          lec.status === "cancelled"
                            ? "bg-red-50 text-red-700"
                            : "bg-indigo-50 text-indigo-700"
                        }`}
                      >
                        {lec.status}
                      </span>
                      {canManage && lec.status === "scheduled" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setEditingLecture(lec);
                            setDialogOpen(true);
                          }}
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editingLecture ? "Edit Lecture" : "Schedule Lecture"}
        description="End time must be after start time. Double-booked professors or classrooms are blocked."
      >
        <LectureForm
          initialLecture={editingLecture}
          subjects={subjects}
          classrooms={classrooms}
          onSuccess={() => setDialogOpen(false)}
          onCancel={() => setDialogOpen(false)}
        />
      </FormDialog>

      <ConfirmDialog
        open={Boolean(cancellingLecture)}
        onOpenChange={(open) => !open && setCancellingLecture(null)}
        title="Cancel Lecture"
        description={`Cancel ${cancellingLecture?.subject?.name} on ${
          cancellingLecture
            ? format(new Date(cancellingLecture.starts_at), "MMM d, hh:mm a")
            : ""
        }? Cancelled lectures are excluded from attendance calculations.`}
        confirmLabel="Cancel Lecture"
        destructive
        loading={pendingCancel}
        onConfirm={() => {
          if (!cancellingLecture) return;
          startCancelTransition(async () => {
            const res = await cancelLectureAction(cancellingLecture.id);
            if (res.success) {
              toast.success(res.message ?? "Lecture cancelled.");
              setCancellingLecture(null);
            } else {
              toast.error(res.error);
            }
          });
        }}
      />
    </div>
  );
}
