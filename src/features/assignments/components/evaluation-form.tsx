"use client";

import * as React from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { CheckCircle2, ExternalLink, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormDialog } from "@/components/shared/form-dialog";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { evaluateSubmissionAction } from "@/features/assignments/controllers/assignment.controller";
import type { SubmissionWithRelations } from "@/features/assignments/models/submission.model";
import type { UserRole } from "@/types/database.types";

export function EvaluationForm({
  submission,
  onSuccess,
  onCancel,
}: {
  submission: SubmissionWithRelations;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const maxMarks = Number(submission.assignment?.max_marks ?? 100);
  const [marks, setMarks] = React.useState<string>(
    submission.marks !== null ? String(submission.marks) : ""
  );
  const [feedback, setFeedback] = React.useState(submission.feedback ?? "");
  const [pending, startTransition] = React.useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(marks);
    if (Number.isNaN(numeric) || numeric < 0 || numeric > maxMarks) {
      toast.error(`Marks must be between 0 and ${maxMarks}.`);
      return;
    }

    startTransition(async () => {
      const res = await evaluateSubmissionAction({
        submission_id: submission.id,
        marks: numeric,
        feedback,
      });
      if (res.success) {
        toast.success(res.message ?? "Evaluation saved.");
        onSuccess();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg bg-slate-50 p-3 text-xs space-y-1 dark:bg-slate-800/70">
        <p className="font-semibold text-slate-900 dark:text-slate-100">
          Student: {submission.student?.full_name}
        </p>
        <p className="text-slate-600 dark:text-slate-300">
          Assignment: {submission.assignment?.title} (Max {maxMarks} marks)
        </p>
        <a
          href={submission.file_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 pt-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
        >
          Open Submitted PDF <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="eval-marks">Marks (0 – {maxMarks})</Label>
        <Input
          id="eval-marks"
          type="number"
          step="0.5"
          min={0}
          max={maxMarks}
          value={marks}
          onChange={(e) => setMarks(e.target.value)}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="eval-feedback">Feedback</Label>
        <Textarea
          id="eval-feedback"
          placeholder="Constructive feedback on the student's solution..."
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save Evaluation"}
        </Button>
      </div>
    </form>
  );
}

export function SubmissionsClient({
  role,
  submissions,
  hideHeader = false,
}: {
  role: UserRole;
  submissions: SubmissionWithRelations[];
  hideHeader?: boolean;
}) {
  const [evaluating, setEvaluating] =
    React.useState<SubmissionWithRelations | null>(null);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");

  const filtered = React.useMemo(() => {
    if (statusFilter === "all") return submissions;
    if (statusFilter === "evaluated") {
      return submissions.filter(
        (s) => s.evaluated_at !== null || s.marks !== null
      );
    }
    return submissions.filter(
      (s) => s.evaluated_at === null && s.marks === null
    );
  }, [submissions, statusFilter]);

  const columns: DataTableColumn<SubmissionWithRelations>[] = [
    ...(role !== "student"
      ? [
          {
            key: "student",
            header: "Student",
            render: (row: SubmissionWithRelations) => (
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {row.student?.full_name ?? "Student"}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{row.student?.email}</p>
              </div>
            ),
          },
        ]
      : []),
    {
      key: "assignment",
      header: "Assignment",
      render: (row) => (
        <div>
          <div className="flex items-center gap-1.5">
            <Badge>{row.assignment?.subject_code ?? "SUBJ"}</Badge>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {row.assignment?.title ?? "Assignment"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {row.assignment?.subject_name}
          </p>
        </div>
      ),
    },
    {
      key: "file",
      header: "File & Timestamp",
      render: (row) => (
        <div className="space-y-0.5 text-xs">
          <a
            href={row.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {row.file_name || "View PDF"}
            <ExternalLink className="h-3 w-3" />
          </a>
          <p className="text-slate-500 dark:text-slate-400">
            {format(new Date(row.submitted_at), "MMM d, yyyy • hh:mm a")}
          </p>
        </div>
      ),
    },
    {
      key: "evaluation",
      header: "Marks & Status",
      render: (row) => {
        const isEvaluated =
          row.evaluated_at !== null || row.marks !== null;
        return (
          <div className="space-y-1">
            <StatusBadge status={isEvaluated ? "evaluated" : "submitted"} />
            {isEvaluated && (
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {row.marks} / {row.assignment?.max_marks}
              </p>
            )}
            {row.feedback && (
              <p className="max-w-xs text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {row.feedback}
              </p>
            )}
          </div>
        );
      },
    },
    ...(role === "professor"
      ? [
          {
            key: "actions",
            header: "Action",
            className: "text-right",
            render: (row: SubmissionWithRelations) => (
              <Button
                size="sm"
                variant={row.evaluated_at ? "outline" : "default"}
                onClick={() => setEvaluating(row)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {row.evaluated_at ? "Edit Grade" : "Evaluate"}
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      {!hideHeader && (
        <PageHeader
          title={role === "student" ? "My Submissions" : "Student Submissions"}
          description={
            role === "student"
              ? "Track your submitted assignments, timestamps, marks, and professor feedback."
              : "Review uploaded student PDFs and record marks and feedback."
          }
        />
      )}

      {submissions.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No submissions yet"
          description={
            role === "student"
              ? "Submissions you upload on the Assignments page will appear here."
              : "Student assignment submissions will appear here once uploaded."
          }
        />
      ) : (
        <DataTable
          data={filtered}
          columns={columns}
          getRowKey={(r) => r.id}
          searchPlaceholder="Search student or assignment..."
          searchPredicate={(r, q) =>
            (r.student?.full_name.toLowerCase().includes(q) ?? false) ||
            (r.assignment?.title.toLowerCase().includes(q) ?? false) ||
            (r.assignment?.subject_code.toLowerCase().includes(q) ?? false)
          }
          filterSlot={
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-44"
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending Evaluation</option>
              <option value="evaluated">Evaluated</option>
            </Select>
          }
        />
      )}

      <FormDialog
        open={Boolean(evaluating)}
        onOpenChange={(open) => !open && setEvaluating(null)}
        title="Evaluate Submission"
        description="Enter marks within the assignment maximum and provide student feedback."
      >
        {evaluating && (
          <EvaluationForm
            submission={evaluating}
            onSuccess={() => setEvaluating(null)}
            onCancel={() => setEvaluating(null)}
          />
        )}
      </FormDialog>
    </div>
  );
}
