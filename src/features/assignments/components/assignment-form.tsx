"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { toast } from "sonner";
import { FileUp, Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import {
  assignmentFormSchema,
  type AssignmentFormInput,
} from "@/features/assignments/schemas/assignment.schema";
import { saveAssignmentAction } from "@/features/assignments/controllers/assignment.controller";
import type { SubjectWithRelations } from "@/features/academic/models/subject.model";
import type { AssignmentWithRelations } from "@/features/assignments/models/assignment.model";

interface AssignmentFormProps {
  initialAssignment?: AssignmentWithRelations | null;
  subjects: SubjectWithRelations[];
  cloudinaryConfigured: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

export function AssignmentForm({
  initialAssignment,
  subjects,
  cloudinaryConfigured,
  onSuccess,
  onCancel,
}: AssignmentFormProps) {
  const [uploading, setUploading] = React.useState(false);

  const defaultDue = initialAssignment
    ? format(new Date(initialAssignment.due_at), "yyyy-MM-dd'T'HH:mm")
    : format(new Date(Date.now() + 7 * 86400_000), "yyyy-MM-dd'T'17:00");

  const form = useForm({
    resolver: zodResolver(assignmentFormSchema),
    defaultValues: {
      id: initialAssignment?.id,
      subject_id: initialAssignment?.subject_id ?? subjects[0]?.id ?? "",
      title: initialAssignment?.title ?? "",
      description: initialAssignment?.description ?? "",
      due_at: defaultDue,
      max_marks: initialAssignment?.max_marks ?? 100,
      attachment_url: initialAssignment?.attachment_url ?? "",
      status: initialAssignment?.status ?? ("published" as const),
    },
  });

  const currentAttachment = form.watch("attachment_url");

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", "assignment-reference");
      const res = await fetch("/api/uploads", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error ?? "Upload failed.");
        return;
      }
      form.setValue("attachment_url", json.url, { shouldValidate: true });
      toast.success("Reference PDF uploaded.");
    } catch {
      toast.error("Failed to upload reference PDF.");
    } finally {
      setUploading(false);
    }
  };

  const onSubmit = async (values: AssignmentFormInput) => {
    const res = await saveAssignmentAction({
      ...values,
      id: initialAssignment?.id,
    });
    if (res.success) {
      toast.success(res.message ?? "Assignment saved.");
      onSuccess();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="ass-subject">Assigned Subject</Label>
        <Select id="ass-subject" {...form.register("subject_id")}>
          <option value="">Select subject</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.subject_code} — {s.name}
            </option>
          ))}
        </Select>
        {form.formState.errors.subject_id && (
          <p className="text-xs text-red-600">
            {form.formState.errors.subject_id.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ass-title">Assignment Title</Label>
        <Input
          id="ass-title"
          placeholder="ER Diagram & Normalization Case Study"
          {...form.register("title")}
        />
        {form.formState.errors.title && (
          <p className="text-xs text-red-600">
            {form.formState.errors.title.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ass-desc">Instructions &amp; Description</Label>
        <Textarea
          id="ass-desc"
          placeholder="Describe deliverables, formatting requirements, and evaluation rubric..."
          {...form.register("description")}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="ass-due">Submission Deadline</Label>
          <Input
            id="ass-due"
            type="datetime-local"
            {...form.register("due_at")}
          />
          {form.formState.errors.due_at && (
            <p className="text-xs text-red-600">
              {form.formState.errors.due_at.message}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ass-marks">Max Marks</Label>
          <Input
            id="ass-marks"
            type="number"
            min={1}
            max={1000}
            {...form.register("max_marks")}
          />
          {form.formState.errors.max_marks && (
            <p className="text-xs text-red-600">
              {form.formState.errors.max_marks.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Reference PDF Attachment (Optional)</Label>
        {cloudinaryConfigured ? (
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800">
              <FileUp className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <span>{uploading ? "Uploading..." : "Upload Reference PDF"}</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={handleFileUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
            {currentAttachment && (
              <a
                href={currentAttachment}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
              >
                <Paperclip className="h-3.5 w-3.5" />
                Attached PDF
              </a>
            )}
          </div>
        ) : (
          <Alert variant="info" className="py-2.5 text-xs">
            Cloudinary is not configured in <code className="font-mono">.env.local</code>.
            You may still paste a hosted PDF URL below or publish without an attachment.
          </Alert>
        )}
        <Input
          placeholder="https://... (optional reference PDF URL)"
          {...form.register("attachment_url")}
        />
        {form.formState.errors.attachment_url && (
          <p className="text-xs text-red-600">
            {form.formState.errors.attachment_url.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="ass-status">Visibility Status</Label>
        <Select id="ass-status" {...form.register("status")}>
          <option value="published">Published (Visible to enrolled students)</option>
          <option value="draft">Draft (Hidden from students)</option>
        </Select>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting || uploading}>
          {form.formState.isSubmitting ? "Saving..." : "Save Assignment"}
        </Button>
      </div>
    </form>
  );
}
