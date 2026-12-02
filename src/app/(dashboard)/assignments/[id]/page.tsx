import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft, CalendarClock, ExternalLink } from "lucide-react";
import { requirePageAuth } from "@/lib/permissions/roles";
import { isCloudinaryConfigured } from "@/lib/cloudinary/cloudinary";
import { getAssignmentByIdForRole } from "@/features/assignments/services/assignment.service";
import { getSubmissionsForRole } from "@/features/assignments/services/submission.service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { LoadingState } from "@/components/shared/loading-state";
import { SubmissionForm } from "@/features/assignments/components/submission-form";
import { SubmissionsClient } from "@/features/assignments/components/evaluation-form";

async function AssignmentDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const profile = await requirePageAuth(["admin", "professor", "student"]);
  const assignment = await getAssignmentByIdForRole(id, profile);

  if (!assignment) {
    notFound();
  }

  const submissions =
    profile.role === "professor" || profile.role === "admin"
      ? await getSubmissionsForRole(profile, assignment.id)
      : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={assignment.title}
        description={`${assignment.subject?.subject_code ?? ""} — ${
          assignment.subject?.name ?? ""
        }`}
        actions={
          <Link
            href="/assignments"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" />
            All Assignments
          </Link>
        }
      />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge>{assignment.subject?.subject_code ?? "SUBJ"}</Badge>
              <StatusBadge status={assignment.status} />
            </div>
            <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Maximum Marks: {assignment.max_marks}
            </span>
          </div>
          <CardTitle className="mt-2">Assignment Brief</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
          <p className="whitespace-pre-line">
            {assignment.description || "No additional instructions provided."}
          </p>

          <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4 text-slate-400 dark:text-slate-500" />
              Deadline:{" "}
              <strong className="text-slate-700 dark:text-slate-200">
                {format(
                  new Date(assignment.due_at),
                  "EEE, MMM d, yyyy 'at' hh:mm a"
                )}
              </strong>
            </span>

            {assignment.attachment_url && (
              <a
                href={assignment.attachment_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Open Reference PDF <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </CardContent>
      </Card>

      {profile.role === "student" ? (
        <SubmissionForm
          assignment={assignment}
          cloudinaryConfigured={isCloudinaryConfigured()}
        />
      ) : (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Student Submissions ({submissions.length})
          </h2>
          <SubmissionsClient
            role={profile.role}
            submissions={submissions}
            hideHeader
          />
        </div>
      )}
    </div>
  );
}

export default function AssignmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<LoadingState />}>
      <AssignmentDetailContent params={params} />
    </Suspense>
  );
}
