"use client";

import * as React from "react";
import Link from "next/link";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Edit2,
  FileText,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { FormDialog } from "@/components/shared/form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { AssignmentForm } from "@/features/assignments/components/assignment-form";
import {
  deleteAssignmentAction,
  publishAssignmentAction,
} from "@/features/assignments/controllers/assignment.controller";
import type { UserRole } from "@/types/database.types";
import type { SubjectWithRelations } from "@/features/academic/models/subject.model";
import type { AssignmentWithRelations } from "@/features/assignments/models/assignment.model";

type StudentFilter = "all" | "pending" | "submitted" | "evaluated" | "overdue";

interface AssignmentListProps {
  role: UserRole;
  assignments: AssignmentWithRelations[];
  subjects: SubjectWithRelations[];
  cloudinaryConfigured: boolean;
}

function getStudentStatus(
  a: AssignmentWithRelations
): Exclude<StudentFilter, "all"> {
  if (a.my_submission) {
    if (a.my_submission.evaluated_at !== null || a.my_submission.marks !== null) {
      return "evaluated";
    }
    return "submitted";
  }
  if (new Date(a.due_at).getTime() < Date.now()) {
    return "overdue";
  }
  return "pending";
}

export function AssignmentList({
  role,
  assignments,
  subjects,
  cloudinaryConfigured,
}: AssignmentListProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<AssignmentWithRelations | null>(
    null
  );
  const [deleting, setDeleting] =
    React.useState<AssignmentWithRelations | null>(null);
  const [studentFilter, setStudentFilter] =
    React.useState<StudentFilter>("all");
  const [pendingAction, startTransition] = React.useTransition();

  const filteredAssignments = React.useMemo(() => {
    if (role !== "student" || studentFilter === "all") return assignments;
    return assignments.filter((a) => getStudentStatus(a) === studentFilter);
  }, [assignments, role, studentFilter]);

  const canManage = role === "professor";

  return (
    <div className="space-y-6">
      <PageHeader
        title="Assignments"
        description={
          role === "professor"
            ? "Create, publish, and manage assignments for your assigned subjects."
            : "View deadlines, upload your PDF submissions, and review marks."
        }
        actions={
          canManage ? (
            <Button
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
              disabled={subjects.length === 0}
            >
              <Plus className="h-4 w-4" />
              New Assignment
            </Button>
          ) : undefined
        }
      />

      {role === "student" && assignments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All"],
              ["pending", "Pending"],
              ["submitted", "Submitted"],
              ["evaluated", "Evaluated"],
              ["overdue", "Overdue"],
            ] as const
          ).map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={studentFilter === value ? "default" : "outline"}
              onClick={() => setStudentFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>
      )}

      {filteredAssignments.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={
            role === "student" && studentFilter !== "all"
              ? `No ${studentFilter} assignments`
              : "No assignments found"
          }
          description={
            canManage
              ? "Publish your first assignment for students to submit."
              : "Published assignments for your enrolled subjects will appear here."
          }
          actionLabel={
            canManage && subjects.length > 0 ? "New Assignment" : undefined
          }
          onAction={
            canManage && subjects.length > 0
              ? () => {
                  setEditing(null);
                  setDialogOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredAssignments.map((assignment) => {
            const studentStatus =
              role === "student" ? getStudentStatus(assignment) : null;

            return (
              <Card key={assignment.id} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge>{assignment.subject?.subject_code ?? "SUBJ"}</Badge>
                      {role === "professor" && (
                        <StatusBadge status={assignment.status} />
                      )}
                      {role === "student" && studentStatus && (
                        <StatusBadge status={studentStatus} />
                      )}
                    </div>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Max Marks: {assignment.max_marks}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-lg">
                    {assignment.title}
                  </CardTitle>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {assignment.subject?.name}
                  </p>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-4">
                  <div className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                    {assignment.description && (
                      <p className="line-clamp-2">{assignment.description}</p>
                    )}
                    <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <CalendarClock className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                      <span>
                        Due:{" "}
                        {format(
                          new Date(assignment.due_at),
                          "MMM d, yyyy 'at' hh:mm a"
                        )}
                      </span>
                    </div>

                    {role === "student" && assignment.my_submission && (
                      <div className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800/70">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-slate-700 dark:text-slate-200">
                            Submitted{" "}
                            {format(
                              new Date(assignment.my_submission.submitted_at),
                              "MMM d, hh:mm a"
                            )}
                          </span>
                          {assignment.my_submission.marks !== null && (
                            <span className="font-bold text-emerald-700 dark:text-emerald-400">
                              Score: {assignment.my_submission.marks} /{" "}
                              {assignment.max_marks}
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {canManage ? (
                      <div className="flex items-center gap-1.5">
                        {assignment.status === "draft" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={pendingAction}
                            onClick={() =>
                              startTransition(async () => {
                                const res = await publishAssignmentAction(
                                  assignment.id
                                );
                                if (res.success) {
                                  toast.success(res.message ?? "Published.");
                                } else {
                                  toast.error(res.error);
                                }
                              })
                            }
                          >
                            <Send className="h-3.5 w-3.5" />
                            Publish
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditing(assignment);
                            setDialogOpen(true);
                          }}
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleting(assignment)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-500" />
                        </Button>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {assignment.professor?.full_name
                          ? `By ${assignment.professor.full_name}`
                          : ""}
                      </span>
                    )}

                    <Link
                      href={`/assignments/${assignment.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      {role === "professor" ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          View Submissions ({assignment.submission_count ?? 0})
                        </>
                      ) : assignment.my_submission ? (
                        <>View / Replace Submission</>
                      ) : (
                        <>Submit Assignment</>
                      )}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? "Edit Assignment" : "Create Assignment"}
        description="Configure assignment details, deadline, marks, and visibility."
      >
        <AssignmentForm
          initialAssignment={editing}
          subjects={subjects}
          cloudinaryConfigured={cloudinaryConfigured}
          onSuccess={() => setDialogOpen(false)}
          onCancel={() => setDialogOpen(false)}
        />
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete Assignment"
        description={`Delete "${deleting?.title}"? All student submissions under this assignment will also be removed.`}
        confirmLabel="Delete Assignment"
        destructive
        loading={pendingAction}
        onConfirm={() => {
          if (!deleting) return;
          startTransition(async () => {
            const res = await deleteAssignmentAction(deleting.id);
            if (res.success) {
              toast.success(res.message ?? "Assignment deleted.");
              setDeleting(null);
            } else {
              toast.error(res.error);
            }
          });
        }}
      />
    </div>
  );
}
