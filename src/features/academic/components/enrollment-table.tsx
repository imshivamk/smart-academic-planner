"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  ClipboardList,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormDialog } from "@/components/shared/form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { enrollmentSchema } from "@/features/academic/schemas/academic.schema";
import {
  bulkEnrollStudentsAction,
  createEnrollmentAction,
  deleteEnrollmentAction,
} from "@/features/academic/controllers/academic.controller";
import type { EnrollmentWithDetails } from "@/features/academic/models/enrollment.model";
import type { SubjectWithRelations } from "@/features/academic/models/subject.model";
import type { BatchRow, ProfileRow, SemesterRow } from "@/types/database.types";

type StudentWithMeta = ProfileRow & {
  batch: BatchRow | null;
  semester: SemesterRow | null;
  enrolled_subject_ids: string[];
};

export function EnrollmentTable({
  enrollments,
  students,
  subjects,
}: {
  enrollments: EnrollmentWithDetails[];
  students: StudentWithMeta[];
  subjects: SubjectWithRelations[];
}) {
  const [singleDialogOpen, setSingleDialogOpen] = React.useState(false);
  const [bulkDialogOpen, setBulkDialogOpen] = React.useState(false);
  const [deleting, setDeleting] =
    React.useState<EnrollmentWithDetails | null>(null);
  const [subjectFilter, setSubjectFilter] = React.useState("all");
  const [pendingAction, startTransition] = React.useTransition();

  // Bulk form state
  const [bulkSubjectId, setBulkSubjectId] = React.useState(
    subjects[0]?.id ?? ""
  );
  const [bulkSelectedStudents, setBulkSelectedStudents] = React.useState<
    string[]
  >([]);

  const singleForm = useForm({
    resolver: zodResolver(enrollmentSchema),
    defaultValues: {
      student_id: students[0]?.id ?? "",
      subject_id: subjects[0]?.id ?? "",
    },
  });

  const filteredEnrollments = React.useMemo(() => {
    if (subjectFilter === "all") return enrollments;
    return enrollments.filter((e) => e.subject_id === subjectFilter);
  }, [enrollments, subjectFilter]);

  const columns: DataTableColumn<EnrollmentWithDetails>[] = [
    {
      key: "student",
      header: "Student",
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">
            {row.student?.full_name ?? "Unknown"}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.student?.email}</p>
        </div>
      ),
    },
    {
      key: "subject",
      header: "Subject",
      render: (row) => (
        <div className="flex items-center gap-2">
          <Badge>{row.subject?.subject_code ?? "—"}</Badge>
          <span className="font-medium text-slate-800 dark:text-slate-200">
            {row.subject?.name ?? "Unknown"}
          </span>
        </div>
      ),
    },
    {
      key: "created_at",
      header: "Enrolled On",
      render: (row) => (
        <span className="text-xs text-slate-500 dark:text-slate-400">
          {new Date(row.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setDeleting(row)}
          aria-label="Remove enrollment"
        >
          <Trash2 className="h-4 w-4 text-red-500" />
        </Button>
      ),
    },
  ];

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const res = await bulkEnrollStudentsAction({
        subject_id: bulkSubjectId,
        student_ids: bulkSelectedStudents,
      });
      if (res.success) {
        toast.success(res.message ?? "Students enrolled.");
        setBulkDialogOpen(false);
        setBulkSelectedStudents([]);
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subject Enrollments"
        description="Enroll registered students into subjects individually or in bulk."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setBulkSubjectId(subjects[0]?.id ?? "");
                setBulkSelectedStudents([]);
                setBulkDialogOpen(true);
              }}
              disabled={students.length === 0 || subjects.length === 0}
            >
              <Users className="h-4 w-4" />
              Bulk Enroll
            </Button>
            <Button
              onClick={() => {
                singleForm.reset({
                  student_id: students[0]?.id ?? "",
                  subject_id: subjects[0]?.id ?? "",
                });
                setSingleDialogOpen(true);
              }}
              disabled={students.length === 0 || subjects.length === 0}
            >
              <Plus className="h-4 w-4" />
              Enroll Student
            </Button>
          </>
        }
      />

      {(students.length === 0 || subjects.length === 0) && (
        <Alert variant="warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="text-sm">
            Create at least one student account and one subject before managing
            enrollments.
          </p>
        </Alert>
      )}

      {enrollments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No enrollments recorded yet"
          description="Enroll students in semester subjects so they appear in lecture attendance rosters and student timetables."
          actionLabel={
            students.length > 0 && subjects.length > 0
              ? "Enroll Student"
              : undefined
          }
          onAction={
            students.length > 0 && subjects.length > 0
              ? () => setSingleDialogOpen(true)
              : undefined
          }
        />
      ) : (
        <DataTable
          data={filteredEnrollments}
          columns={columns}
          getRowKey={(r) => r.id}
          searchPlaceholder="Search student or subject..."
          searchPredicate={(r, q) =>
            (r.student?.full_name.toLowerCase().includes(q) ?? false) ||
            (r.student?.email.toLowerCase().includes(q) ?? false) ||
            (r.subject?.name.toLowerCase().includes(q) ?? false) ||
            (r.subject?.subject_code.toLowerCase().includes(q) ?? false)
          }
          filterSlot={
            <Select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="w-60"
            >
              <option value="all">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.subject_code} — {s.name}
                </option>
              ))}
            </Select>
          }
        />
      )}

      {/* Single Enrollment Dialog */}
      <FormDialog
        open={singleDialogOpen}
        onOpenChange={setSingleDialogOpen}
        title="Enroll Student"
        description="Link a student to a subject. Duplicate enrollments are prevented."
      >
        <form
          onSubmit={singleForm.handleSubmit(async (values) => {
            const res = await createEnrollmentAction(values);
            if (res.success) {
              toast.success(res.message ?? "Enrolled.");
              setSingleDialogOpen(false);
            } else {
              toast.error(res.error);
            }
          })}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="enr-student">Student</Label>
            <Select id="enr-student" {...singleForm.register("student_id")}>
              <option value="">Select student</option>
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.full_name} ({st.email})
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="enr-subject">Subject</Label>
            <Select id="enr-subject" {...singleForm.register("subject_id")}>
              <option value="">Select subject</option>
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.subject_code} — {sub.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setSingleDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={singleForm.formState.isSubmitting}>
              {singleForm.formState.isSubmitting ? "Enrolling..." : "Enroll"}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Bulk Enrollment Dialog */}
      <FormDialog
        open={bulkDialogOpen}
        onOpenChange={setBulkDialogOpen}
        title="Bulk Enroll Students"
        description="Select a subject and check all students to enroll at once."
      >
        <form onSubmit={handleBulkSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="bulk-subj">Subject</Label>
            <Select
              id="bulk-subj"
              value={bulkSubjectId}
              onChange={(e) => setBulkSubjectId(e.target.value)}
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.subject_code} — {sub.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Students ({bulkSelectedStudents.length} selected)</Label>
              <button
                type="button"
                onClick={() =>
                  setBulkSelectedStudents(
                    bulkSelectedStudents.length === students.length
                      ? []
                      : students.map((s) => s.id)
                  )
                }
                className="text-xs font-medium text-indigo-600 hover:text-indigo-700 cursor-pointer"
              >
                {bulkSelectedStudents.length === students.length
                  ? "Clear all"
                  : "Select all"}
              </button>
            </div>
            <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
              {students.map((st) => (
                <label
                  key={st.id}
                  className="flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/60"
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={bulkSelectedStudents.includes(st.id)}
                      onChange={() =>
                        setBulkSelectedStudents((prev) =>
                          prev.includes(st.id)
                            ? prev.filter((id) => id !== st.id)
                            : [...prev, st.id]
                        )
                      }
                      className="h-4 w-4 rounded border-slate-300 text-indigo-600 dark:border-slate-600"
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {st.full_name}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {st.batch?.name ?? "No batch"}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setBulkDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={pendingAction || bulkSelectedStudents.length === 0}
            >
              {pendingAction ? "Enrolling..." : "Enroll Selected"}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Remove Enrollment"
        description={`Remove ${deleting?.student?.full_name} from ${deleting?.subject?.name}?`}
        confirmLabel="Remove"
        destructive
        loading={pendingAction}
        onConfirm={() => {
          if (!deleting) return;
          startTransition(async () => {
            const res = await deleteEnrollmentAction(deleting.id);
            if (res.success) {
              toast.success(res.message ?? "Enrollment removed.");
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
