"use client";

import { format } from "date-fns";
import { Building, Clock, Edit2, User, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/status-badge";
import type { LectureWithRelations } from "@/features/timetable/models/lecture.model";

interface LectureCardProps {
  lecture: LectureWithRelations;
  canManage: boolean;
  onEdit?: (lecture: LectureWithRelations) => void;
  onCancel?: (lecture: LectureWithRelations) => void;
}

export function LectureCard({
  lecture,
  canManage,
  onEdit,
  onCancel,
}: LectureCardProps) {
  const start = new Date(lecture.starts_at);
  const end = new Date(lecture.ends_at);
  const isCancelled = lecture.status === "cancelled";

  return (
    <div
      className={`rounded-xl border p-3.5 transition-colors ${
        isCancelled
          ? "border-red-200 bg-red-50/40 opacity-80 dark:border-red-900/60 dark:bg-red-950/30"
          : "border-slate-200 bg-white hover:border-indigo-200 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-800"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
              {lecture.subject?.subject_code ?? "SUBJ"}
            </span>
            <StatusBadge status={lecture.status} />
            {lecture.attendance_finalized && !isCancelled && (
              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                Attendance Marked
              </span>
            )}
          </div>
          <p className="mt-1.5 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
            {lecture.subject?.name ?? "Unknown Subject"}
          </p>
        </div>

        {canManage && !isCancelled && (
          <div className="flex shrink-0 items-center gap-1">
            {onEdit && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onEdit(lecture)}
                aria-label="Edit lecture"
              >
                <Edit2 className="h-3.5 w-3.5" />
              </Button>
            )}
            {onCancel && (
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onCancel(lecture)}
                aria-label="Cancel lecture"
              >
                <XCircle className="h-3.5 w-3.5 text-red-500" />
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="mt-2.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
          <span>
            {format(start, "hh:mm a")} – {format(end, "hh:mm a")}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Building className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
          <span>{lecture.classroom?.name ?? "Room TBA"}</span>
        </div>
        {lecture.professor && (
          <div className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
            <span>{lecture.professor.full_name}</span>
          </div>
        )}
      </div>

      {lecture.description && (
        <p className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {lecture.description}
        </p>
      )}
    </div>
  );
}
