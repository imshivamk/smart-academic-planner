"use client";

import * as React from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileUp,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/shared/status-badge";
import { submitAssignmentAction } from "@/features/assignments/controllers/assignment.controller";
import type { AssignmentWithRelations } from "@/features/assignments/models/assignment.model";

interface SubmissionFormProps {
  assignment: AssignmentWithRelations;
  cloudinaryConfigured: boolean;
}

export function SubmissionForm({
  assignment,
  cloudinaryConfigured,
}: SubmissionFormProps) {
  const existing = assignment.my_submission;
  const [renderedAt] = React.useState(() => Date.now());
  const isPastDeadline = new Date(assignment.due_at).getTime() < renderedAt;
  const isEvaluated =
    Boolean(existing) &&
    (existing?.evaluated_at !== null || existing?.marks !== null);
  const canSubmit = !isPastDeadline && !isEvaluated;

  const [uploading, setUploading] = React.useState(false);
  const [submitting, startSubmitTransition] = React.useTransition();
  const [fileUrl, setFileUrl] = React.useState(existing?.file_url ?? "");
  const [fileName, setFileName] = React.useState(
    existing?.file_name ?? "submission.pdf"
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "submission");
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Upload failed.");
        return;
      }
      setFileUrl(json.url);
      setFileName(json.fileName ?? file.name);
      toast.success("PDF uploaded to Cloudinary. Click Submit to finalize.");
    } catch {
      toast.error("Network error while uploading PDF.");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileUrl) {
      toast.error("Please upload a PDF file first.");
      return;
    }
    startSubmitTransition(async () => {
      const res = await submitAssignmentAction({
        assignment_id: assignment.id,
        file_url: fileUrl,
        file_name: fileName,
      });
      if (res.success) {
        toast.success(res.message ?? "Submission saved.");
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle>Your Submission</CardTitle>
          <StatusBadge
            status={
              isEvaluated
                ? "evaluated"
                : existing
                  ? "submitted"
                  : isPastDeadline
                    ? "overdue"
                    : "pending"
            }
          />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {existing && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>{existing.file_name || "Submitted PDF"}</span>
              </div>
              <a
                href={existing.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Open File <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submitted on{" "}
              {format(
                new Date(existing.submitted_at),
                "MMM d, yyyy 'at' hh:mm a"
              )}
            </p>
            {isEvaluated && (
              <div className="mt-2 border-t border-slate-200 pt-2.5 space-y-1 dark:border-slate-700">
                <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Marks Awarded: {existing.marks} / {assignment.max_marks}
                </p>
                {existing.feedback && (
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-semibold">Professor Feedback:</span>{" "}
                    {existing.feedback}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {!canSubmit ? (
          <Alert variant="warning">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p className="text-xs">
              {isEvaluated
                ? "This submission has already been evaluated and is locked."
                : "The submission deadline has passed. New or replacement uploads are closed."}
            </p>
          </Alert>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {!cloudinaryConfigured && (
              <Alert variant="warning">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold">Cloudinary Upload Not Configured</p>
                  <p className="mt-0.5">
                    Configure{" "}
                    <code className="font-mono">CLOUDINARY_CLOUD_NAME</code>,{" "}
                    <code className="font-mono">CLOUDINARY_API_KEY</code>, and{" "}
                    <code className="font-mono">CLOUDINARY_API_SECRET</code> in{" "}
                    <code className="font-mono">.env.local</code> for direct PDF
                    uploads. For demo continuity without Cloudinary, you can
                    paste a valid PDF URL below.
                  </p>
                </div>
              </Alert>
            )}

            {cloudinaryConfigured && (
              <div className="space-y-2">
                <Label htmlFor="sub-file">Upload PDF Assignment (Max 10 MB)</Label>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-4 py-6 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50/30 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/30">
                  <FileUp className="mb-2 h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {uploading
                      ? "Uploading PDF securely..."
                      : "Click to select a PDF file"}
                  </span>
                  <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Validated server-side (.pdf only, max 10 MB)
                  </span>
                  <input
                    id="sub-file"
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="sub-url">
                {cloudinaryConfigured
                  ? "Uploaded File URL"
                  : "PDF File URL (Demo Fallback)"}
              </Label>
              <Input
                id="sub-url"
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                readOnly={cloudinaryConfigured}
                placeholder="https://example.com/my-assignment.pdf"
              />
            </div>

            <Button
              type="submit"
              disabled={uploading || submitting || !fileUrl}
              className="w-full sm:w-auto"
            >
              {submitting
                ? "Submitting..."
                : existing
                  ? "Replace Submission"
                  : "Submit Assignment"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
