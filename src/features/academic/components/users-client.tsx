"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  AlertTriangle,
  BookOpen,
  Edit2,
  Eye,
  GraduationCap,
  Plus,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormDialog } from "@/components/shared/form-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  createUserSchema,
  type CreateUserInput,
} from "@/features/academic/schemas/academic.schema";
import {
  assignProfessorSubjectsAction,
  createManagedUserAction,
  updateStudentProfileAction,
} from "@/features/academic/controllers/academic.controller";
import type { BatchRow, ProfileRow, SemesterRow } from "@/types/database.types";
import type {
  SemesterWithBatch,
  SubjectWithRelations,
} from "@/features/academic/models/subject.model";

type StudentWithMeta = ProfileRow & {
  batch: BatchRow | null;
  semester: SemesterRow | null;
  enrolled_subject_ids: string[];
};

type ProfessorWithMeta = ProfileRow & {
  assigned_subject_ids: string[];
};

interface UsersClientProps {
  mode: "students" | "professors";
  students: StudentWithMeta[];
  professors: ProfessorWithMeta[];
  batches: BatchRow[];
  semesters: SemesterWithBatch[];
  subjects: SubjectWithRelations[];
  serviceRoleConfigured: boolean;
}

export function UsersClient({
  mode,
  students,
  professors,
  batches,
  semesters,
  subjects,
  serviceRoleConfigured,
}: UsersClientProps) {
  const [createOpen, setCreateOpen] = React.useState(false);
  const [editingStudent, setEditingStudent] =
    React.useState<StudentWithMeta | null>(null);
  const [editingProfessor, setEditingProfessor] =
    React.useState<ProfessorWithMeta | null>(null);
  const [viewingStudent, setViewingStudent] =
    React.useState<StudentWithMeta | null>(null);
  const [viewingProfessor, setViewingProfessor] =
    React.useState<ProfessorWithMeta | null>(null);

  const [selectedBatchFilter, setSelectedBatchFilter] = React.useState("all");
  const [selectedProfSubjects, setSelectedProfSubjects] = React.useState<
    string[]
  >([]);
  const [createSubjectIds, setCreateSubjectIds] = React.useState<string[]>([]);
  const [editStudentName, setEditStudentName] = React.useState("");
  const [editStudentBatch, setEditStudentBatch] = React.useState("");
  const [editStudentSemester, setEditStudentSemester] = React.useState("");
  const [pendingUpdate, startUpdateTransition] = React.useTransition();

  const subjectMap = React.useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects]
  );

  const createForm = useForm({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      role: mode === "professors" ? ("professor" as const) : ("student" as const),
      batch_id: batches[0]?.id ?? "",
      semester_id: semesters[0]?.id ?? "",
    },
  });

  const watchedBatchId = createForm.watch("batch_id");
  const availableSemestersForCreate = React.useMemo(() => {
    if (!watchedBatchId) return semesters;
    return semesters.filter((s) => s.batch_id === watchedBatchId);
  }, [semesters, watchedBatchId]);

  const openCreateDialog = () => {
    createForm.reset({
      full_name: "",
      email: "",
      password: "Password@123",
      role: mode === "professors" ? "professor" : "student",
      batch_id: batches[0]?.id ?? "",
      semester_id: semesters[0]?.id ?? "",
    });
    setCreateSubjectIds([]);
    setCreateOpen(true);
  };

  const onCreateSubmit = async (values: CreateUserInput) => {
    const res = await createManagedUserAction({
      ...values,
      role: mode === "professors" ? "professor" : "student",
      subject_ids: mode === "professors" ? createSubjectIds : undefined,
    });
    if (res.success) {
      toast.success(res.message ?? "Account created.");
      setCreateOpen(false);
    } else {
      toast.error(res.error);
    }
  };

  const filteredStudents = React.useMemo(() => {
    if (selectedBatchFilter === "all") return students;
    return students.filter((s) => s.batch_id === selectedBatchFilter);
  }, [students, selectedBatchFilter]);

  const studentColumns: DataTableColumn<StudentWithMeta>[] = [
    {
      key: "name",
      header: "Student",
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{row.full_name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.email}</p>
        </div>
      ),
    },
    {
      key: "batch",
      header: "Batch & Semester",
      render: (row) => (
        <div className="text-xs">
          <p className="font-medium text-slate-800 dark:text-slate-200">
            {row.batch?.name ?? "Unassigned Batch"}
          </p>
          <p className="text-slate-500 dark:text-slate-400">
            {row.semester?.name ?? "Unassigned Semester"}
          </p>
        </div>
      ),
    },
    {
      key: "subjects",
      header: "Enrolled Subjects",
      render: (row) => (
        <Badge variant="secondary">
          {row.enrolled_subject_ids.length} subject(s)
        </Badge>
      ),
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
            onClick={() => setViewingStudent(row)}
            aria-label={`View ${row.full_name}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setEditingStudent(row);
              setEditStudentName(row.full_name);
              setEditStudentBatch(row.batch_id ?? "");
              setEditStudentSemester(row.semester_id ?? "");
            }}
            aria-label={`Edit ${row.full_name}`}
          >
            <Edit2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const professorColumns: DataTableColumn<ProfessorWithMeta>[] = [
    {
      key: "name",
      header: "Professor",
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900 dark:text-slate-100">{row.full_name}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{row.email}</p>
        </div>
      ),
    },
    {
      key: "subjects",
      header: "Assigned Subjects",
      render: (row) =>
        row.assigned_subject_ids.length > 0 ? (
          <div className="flex flex-wrap gap-1">
            {row.assigned_subject_ids.map((id) => {
              const subj = subjectMap.get(id);
              return (
                <Badge key={id} variant="secondary">
                  {subj ? `${subj.subject_code}` : id.slice(0, 6)}
                </Badge>
              );
            })}
          </div>
        ) : (
          <span className="text-xs text-amber-600">No subjects assigned</span>
        ),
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
            onClick={() => setViewingProfessor(row)}
            aria-label={`View ${row.full_name}`}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setEditingProfessor(row);
              setSelectedProfSubjects(row.assigned_subject_ids);
            }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Assign Subjects
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          mode === "professors" ? "Professor Management" : "Student Management"
        }
        description={
          mode === "professors"
            ? "Create professor accounts and assign them to semester subjects."
            : "Create student accounts, assign cohorts, and inspect subject enrollments."
        }
        actions={
          <Button onClick={openCreateDialog}>
            <Plus className="h-4 w-4" />
            {mode === "professors" ? "Add Professor" : "Add Student"}
          </Button>
        }
      />

      {!serviceRoleConfigured && (
        <Alert variant="warning">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="text-xs">
            <p className="font-semibold">Service Role Key Not Configured</p>
            <p className="mt-0.5">
              Set <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code>{" "}
              in <code className="font-mono">.env.local</code> to create user
              accounts directly from this dashboard.
            </p>
          </div>
        </Alert>
      )}

      {mode === "students" ? (
        students.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No students registered"
            description="Create student accounts and assign them to a batch and semester."
            actionLabel="Add Student"
            onAction={openCreateDialog}
          />
        ) : (
          <DataTable
            data={filteredStudents}
            columns={studentColumns}
            getRowKey={(r) => r.id}
            searchPlaceholder="Search student name or email..."
            searchPredicate={(r, q) =>
              r.full_name.toLowerCase().includes(q) ||
              r.email.toLowerCase().includes(q)
            }
            filterSlot={
              <Select
                value={selectedBatchFilter}
                onChange={(e) => setSelectedBatchFilter(e.target.value)}
                className="w-52"
              >
                <option value="all">All Batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            }
          />
        )
      ) : professors.length === 0 ? (
        <EmptyState
          icon={UserCheck}
          title="No professors registered"
          description="Create professor accounts and assign subjects they teach."
          actionLabel="Add Professor"
          onAction={openCreateDialog}
        />
      ) : (
        <DataTable
          data={professors}
          columns={professorColumns}
          getRowKey={(r) => r.id}
          searchPlaceholder="Search professor name or email..."
          searchPredicate={(r, q) =>
            r.full_name.toLowerCase().includes(q) ||
            r.email.toLowerCase().includes(q)
          }
        />
      )}

      {/* Create User Dialog */}
      <FormDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={
          mode === "professors"
            ? "Create Professor Account"
            : "Create Student Account"
        }
        description="Provisioned securely via server-side Supabase Auth Admin API."
      >
        <form
          onSubmit={createForm.handleSubmit(onCreateSubmit)}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="u-name">Full Name</Label>
            <Input
              id="u-name"
              placeholder={
                mode === "professors" ? "Dr. Ananya Sharma" : "Aarav Mehta"
              }
              {...createForm.register("full_name")}
            />
            {createForm.formState.errors.full_name && (
              <p className="text-xs text-red-600">
                {createForm.formState.errors.full_name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="u-email">College Email</Label>
            <Input
              id="u-email"
              type="email"
              placeholder={
                mode === "professors"
                  ? "prof.sharma@smartcollege.edu"
                  : "aarav.student@smartcollege.edu"
              }
              {...createForm.register("email")}
            />
            {createForm.formState.errors.email && (
              <p className="text-xs text-red-600">
                {createForm.formState.errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="u-password">Initial Password</Label>
            <Input
              id="u-password"
              type="text"
              {...createForm.register("password")}
            />
            {createForm.formState.errors.password && (
              <p className="text-xs text-red-600">
                {createForm.formState.errors.password.message}
              </p>
            )}
          </div>

          {mode === "students" ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="u-batch">Batch</Label>
                <Select id="u-batch" {...createForm.register("batch_id")}>
                  <option value="">Unassigned</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="u-sem">Semester</Label>
                <Select id="u-sem" {...createForm.register("semester_id")}>
                  <option value="">Unassigned</option>
                  {availableSemestersForCreate.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label>Assign Subjects (Optional)</Label>
              <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                {subjects.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No subjects available yet.
                  </p>
                ) : (
                  subjects.map((sub) => (
                    <label
                      key={sub.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <input
                        type="checkbox"
                        checked={createSubjectIds.includes(sub.id)}
                        onChange={() =>
                          setCreateSubjectIds((prev) =>
                            prev.includes(sub.id)
                              ? prev.filter((id) => id !== sub.id)
                              : [...prev, sub.id]
                          )
                        }
                        className="h-4 w-4 rounded border-slate-300 text-indigo-600 dark:border-slate-600"
                      />
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {sub.subject_code} — {sub.name}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                !serviceRoleConfigured || createForm.formState.isSubmitting
              }
            >
              {createForm.formState.isSubmitting
                ? "Creating..."
                : "Create Account"}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Edit Student Batch/Semester */}
      <FormDialog
        open={Boolean(editingStudent)}
        onOpenChange={(open) => !open && setEditingStudent(null)}
        title="Edit Student Assignment"
        description="Update student name and batch/semester placement."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editingStudent) return;
            startUpdateTransition(async () => {
              const res = await updateStudentProfileAction({
                student_id: editingStudent.id,
                full_name: editStudentName,
                batch_id: editStudentBatch,
                semester_id: editStudentSemester,
              });
              if (res.success) {
                toast.success(res.message ?? "Updated.");
                setEditingStudent(null);
              } else {
                toast.error(res.error);
              }
            });
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="edit-stu-name">Full Name</Label>
            <Input
              id="edit-stu-name"
              value={editStudentName}
              onChange={(e) => setEditStudentName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-stu-batch">Batch</Label>
              <Select
                id="edit-stu-batch"
                value={editStudentBatch}
                onChange={(e) => setEditStudentBatch(e.target.value)}
              >
                <option value="">Unassigned</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-stu-sem">Semester</Label>
              <Select
                id="edit-stu-sem"
                value={editStudentSemester}
                onChange={(e) => setEditStudentSemester(e.target.value)}
              >
                <option value="">Unassigned</option>
                {semesters
                  .filter(
                    (s) => !editStudentBatch || s.batch_id === editStudentBatch
                  )
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setEditingStudent(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pendingUpdate}>
              {pendingUpdate ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Assign Professor Subjects Dialog */}
      <FormDialog
        open={Boolean(editingProfessor)}
        onOpenChange={(open) => !open && setEditingProfessor(null)}
        title={`Assign Subjects — ${editingProfessor?.full_name ?? ""}`}
        description="Select all subjects taught by this professor."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!editingProfessor) return;
            startUpdateTransition(async () => {
              const res = await assignProfessorSubjectsAction({
                professor_id: editingProfessor.id,
                subject_ids: selectedProfSubjects,
              });
              if (res.success) {
                toast.success(res.message ?? "Updated.");
                setEditingProfessor(null);
              } else {
                toast.error(res.error);
              }
            });
          }}
          className="space-y-4"
        >
          <div className="max-h-60 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
            {subjects.map((sub) => (
              <label
                key={sub.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800/60"
              >
                <input
                  type="checkbox"
                  checked={selectedProfSubjects.includes(sub.id)}
                  onChange={() =>
                    setSelectedProfSubjects((prev) =>
                      prev.includes(sub.id)
                        ? prev.filter((id) => id !== sub.id)
                        : [...prev, sub.id]
                    )
                  }
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 dark:border-slate-600"
                />
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {sub.subject_code} — {sub.name}
                </span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setEditingProfessor(null)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pendingUpdate}>
              {pendingUpdate ? "Saving..." : "Save Assignments"}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* View Student Details */}
      <FormDialog
        open={Boolean(viewingStudent)}
        onOpenChange={(open) => !open && setViewingStudent(null)}
        title={viewingStudent?.full_name ?? "Student Details"}
        description={viewingStudent?.email}
      >
        {viewingStudent && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/70">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Batch</p>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {viewingStudent.batch?.name ?? "Unassigned"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Semester</p>
                <p className="font-medium text-slate-900 dark:text-slate-100">
                  {viewingStudent.semester?.name ?? "Unassigned"}
                </p>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Enrolled Subjects ({viewingStudent.enrolled_subject_ids.length})
              </p>
              {viewingStudent.enrolled_subject_ids.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Not enrolled in any subjects yet.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {viewingStudent.enrolled_subject_ids.map((id) => {
                    const subj = subjectMap.get(id);
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {subj?.name ?? id}
                        </span>
                        <Badge>{subj?.subject_code ?? "—"}</Badge>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </FormDialog>

      {/* View Professor Details */}
      <FormDialog
        open={Boolean(viewingProfessor)}
        onOpenChange={(open) => !open && setViewingProfessor(null)}
        title={viewingProfessor?.full_name ?? "Professor Details"}
        description={viewingProfessor?.email}
      >
        {viewingProfessor && (
          <div className="space-y-3 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Assigned Subjects ({viewingProfessor.assigned_subject_ids.length})
            </p>
            {viewingProfessor.assigned_subject_ids.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No subjects assigned yet.
              </p>
            ) : (
              <div className="space-y-1.5">
                {viewingProfessor.assigned_subject_ids.map((id) => {
                  const subj = subjectMap.get(id);
                  return (
                    <div
                      key={id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {subj?.name ?? id}
                      </span>
                      <Badge>{subj?.subject_code ?? "—"}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </FormDialog>
    </div>
  );
}
