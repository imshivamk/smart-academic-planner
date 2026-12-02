"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { BookOpen, Edit2, Plus, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormDialog } from "@/components/shared/form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  subjectSchema,
  type SubjectInput,
} from "@/features/academic/schemas/academic.schema";
import {
  deleteSubjectAction,
  saveSubjectAction,
} from "@/features/academic/controllers/academic.controller";
import type { ProfileRow, UserRole } from "@/types/database.types";
import type {
  SemesterWithBatch,
  SubjectWithRelations,
} from "@/features/academic/models/subject.model";

export function SubjectForm({
  initialSubject,
  semesters,
  professors,
  onSuccess,
  onCancel,
}: {
  initialSubject?: SubjectWithRelations | null;
  semesters: SemesterWithBatch[];
  professors: ProfileRow[];
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const [selectedProfessors, setSelectedProfessors] = React.useState<string[]>(
    initialSubject?.professors.map((p) => p.id) ?? []
  );

  const form = useForm({
    resolver: zodResolver(subjectSchema),
    defaultValues: {
      id: initialSubject?.id,
      semester_id: initialSubject?.semester_id ?? semesters[0]?.id ?? "",
      name: initialSubject?.name ?? "",
      subject_code: initialSubject?.subject_code ?? "",
      description: initialSubject?.description ?? "",
    },
  });

  const toggleProfessor = (profId: string) => {
    setSelectedProfessors((prev) =>
      prev.includes(profId)
        ? prev.filter((id) => id !== profId)
        : [...prev, profId]
    );
  };

  const onSubmit = async (values: SubjectInput) => {
    const res = await saveSubjectAction({
      ...values,
      id: initialSubject?.id,
      professor_ids: selectedProfessors,
    });
    if (res.success) {
      toast.success(res.message ?? "Subject saved.");
      onSuccess();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="subj-semester">Semester</Label>
        <Select id="subj-semester" {...form.register("semester_id")}>
          <option value="">Select semester</option>
          {semesters.map((s) => (
            <option key={s.id} value={s.id}>
              {s.batch?.name ? `${s.batch.name} — ` : ""}
              {s.name} ({s.academic_year})
            </option>
          ))}
        </Select>
        {form.formState.errors.semester_id && (
          <p className="text-xs text-red-600">
            {form.formState.errors.semester_id.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1.5 sm:col-span-1">
          <Label htmlFor="subj-code">Subject Code</Label>
          <Input
            id="subj-code"
            placeholder="MCA101"
            {...form.register("subject_code")}
          />
          {form.formState.errors.subject_code && (
            <p className="text-xs text-red-600">
              {form.formState.errors.subject_code.message}
            </p>
          )}
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="subj-name">Subject Name</Label>
          <Input
            id="subj-name"
            placeholder="Database Management Systems"
            {...form.register("name")}
          />
          {form.formState.errors.name && (
            <p className="text-xs text-red-600">
              {form.formState.errors.name.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="subj-desc">Description (Optional)</Label>
        <Textarea
          id="subj-desc"
          placeholder="Course overview and key topics..."
          {...form.register("description")}
        />
      </div>

      <div className="space-y-2">
        <Label>Assign Professors</Label>
        {professors.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            No professor accounts registered yet. Create professors first or
            assign later.
          </p>
        ) : (
          <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
            {professors.map((prof) => (
              <label
                key={prof.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <input
                  type="checkbox"
                  checked={selectedProfessors.includes(prof.id)}
                  onChange={() => toggleProfessor(prof.id)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 dark:border-slate-600"
                />
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {prof.full_name}
                </span>
                <span className="text-xs text-slate-400 dark:text-slate-500">{prof.email}</span>
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving..." : "Save Subject"}
        </Button>
      </div>
    </form>
  );
}

export function SubjectsClient({
  role,
  subjects,
  semesters,
  professors,
}: {
  role: UserRole;
  subjects: SubjectWithRelations[];
  semesters: SemesterWithBatch[];
  professors: ProfileRow[];
}) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<SubjectWithRelations | null>(
    null
  );
  const [deleting, setDeleting] = React.useState<SubjectWithRelations | null>(
    null
  );
  const [semesterFilter, setSemesterFilter] = React.useState<string>("all");
  const [pendingDelete, startDeleteTransition] = React.useTransition();

  const filteredSubjects = React.useMemo(() => {
    if (semesterFilter === "all") return subjects;
    return subjects.filter((s) => s.semester_id === semesterFilter);
  }, [subjects, semesterFilter]);

  if (role !== "admin") {
    return (
      <div className="space-y-6">
        <PageHeader
          title="My Subjects"
          description={
            role === "professor"
              ? "Subjects currently assigned to you for teaching, scheduling, and evaluation."
              : "Subjects you are enrolled in for the current academic term."
          }
        />

        {subjects.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title={
              role === "professor"
                ? "No subjects assigned yet"
                : "Not enrolled in any subjects yet"
            }
            description="Ask an administrator to link subjects to your account."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {subjects.map((subj) => (
              <Card key={subj.id} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge>{subj.subject_code}</Badge>
                    {subj.semester && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {subj.semester.batch?.name} • {subj.semester.name}
                      </span>
                    )}
                  </div>
                  <CardTitle className="mt-2 text-lg">{subj.name}</CardTitle>
                </CardHeader>
                <CardContent className="flex-1 space-y-3">
                  {subj.description && (
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2">
                      {subj.description}
                    </p>
                  )}
                  <div className="border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 space-y-1.5">
                    {role === "professor" ? (
                      <div className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                        <Users className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        <span>{subj.enrolled_count} Enrolled Student(s)</span>
                      </div>
                    ) : (
                      <div>
                        <p className="font-semibold text-slate-700 dark:text-slate-200">
                          Faculty:
                        </p>
                        {subj.professors.length > 0 ? (
                          <p>
                            {subj.professors.map((p) => p.full_name).join(", ")}
                          </p>
                        ) : (
                          <p className="italic">Faculty not assigned yet</p>
                        )}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    );
  }

  const columns: DataTableColumn<SubjectWithRelations>[] = [
    {
      key: "code",
      header: "Code",
      render: (row) => <Badge>{row.subject_code}</Badge>,
    },
    {
      key: "name",
      header: "Subject",
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{row.name}</p>
          {row.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "semester",
      header: "Batch & Semester",
      render: (row) =>
        row.semester ? (
          <span className="text-xs text-slate-600 dark:text-slate-300">
            {row.semester.batch?.name} — {row.semester.name}
          </span>
        ) : (
          <span className="text-xs text-slate-400 dark:text-slate-500">Unassigned</span>
        ),
    },
    {
      key: "professors",
      header: "Assigned Professors",
      render: (row) =>
        row.professors.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {row.professors.map((p) => (
              <Badge key={p.id} variant="secondary">
                {p.full_name}
              </Badge>
            ))}
          </div>
        ) : (
          <span className="text-xs text-amber-600">Unassigned</span>
        ),
    },
    {
      key: "enrolled",
      header: "Enrolled",
      render: (row) => <span>{row.enrolled_count} student(s)</span>,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setEditing(row);
              setDialogOpen(true);
            }}
            aria-label={`Edit ${row.name}`}
          >
            <Edit2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setDeleting(row)}
            aria-label={`Delete ${row.name}`}
          >
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subjects"
        description="Create subjects, link them to semesters, and assign teaching faculty."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
            disabled={semesters.length === 0}
          >
            <Plus className="h-4 w-4" />
            Create Subject
          </Button>
        }
      />

      {subjects.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No subjects created"
          description={
            semesters.length === 0
              ? "Create a batch and semester first before adding subjects."
              : "Add subjects (e.g. Database Management Systems) and assign professors."
          }
          actionLabel={semesters.length > 0 ? "Create Subject" : undefined}
          onAction={
            semesters.length > 0
              ? () => {
                  setEditing(null);
                  setDialogOpen(true);
                }
              : undefined
          }
        />
      ) : (
        <DataTable
          data={filteredSubjects}
          columns={columns}
          getRowKey={(r) => r.id}
          searchPlaceholder="Search by subject name or code..."
          searchPredicate={(r, q) =>
            r.name.toLowerCase().includes(q) ||
            r.subject_code.toLowerCase().includes(q)
          }
          filterSlot={
            <Select
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value)}
              className="w-56"
            >
              <option value="all">All Semesters</option>
              {semesters.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.batch?.name} — {s.name}
                </option>
              ))}
            </Select>
          }
        />
      )}

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? "Edit Subject" : "Create Subject"}
        description="Configure subject code, semester association, and assigned professors."
      >
        <SubjectForm
          initialSubject={editing}
          semesters={semesters}
          professors={professors}
          onSuccess={() => setDialogOpen(false)}
          onCancel={() => setDialogOpen(false)}
        />
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete Subject"
        description={`Delete "${deleting?.name}" (${deleting?.subject_code})? Associated enrollments, lectures, and assignments will be removed.`}
        confirmLabel="Delete Subject"
        destructive
        loading={pendingDelete}
        onConfirm={() => {
          if (!deleting) return;
          startDeleteTransition(async () => {
            const res = await deleteSubjectAction(deleting.id);
            if (res.success) {
              toast.success(res.message ?? "Subject deleted.");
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
