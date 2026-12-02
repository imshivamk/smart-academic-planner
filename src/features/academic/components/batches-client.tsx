"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Edit2, Layers, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/page-header";
import { FormDialog } from "@/components/shared/form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  batchSchema,
  semesterSchema,
  type BatchInput,
  type SemesterInput,
} from "@/features/academic/schemas/academic.schema";
import {
  deleteBatchAction,
  deleteSemesterAction,
  saveBatchAction,
  saveSemesterAction,
} from "@/features/academic/controllers/academic.controller";
import type { BatchRow } from "@/types/database.types";
import type { SemesterWithBatch } from "@/features/academic/models/subject.model";

interface BatchesClientProps {
  batches: BatchRow[];
  semesters: SemesterWithBatch[];
}

export function BatchesClient({ batches, semesters }: BatchesClientProps) {
  const [batchDialogOpen, setBatchDialogOpen] = React.useState(false);
  const [editingBatch, setEditingBatch] = React.useState<BatchRow | null>(null);
  const [deletingBatch, setDeletingBatch] = React.useState<BatchRow | null>(
    null
  );

  const [semesterDialogOpen, setSemesterDialogOpen] = React.useState(false);
  const [editingSemester, setEditingSemester] =
    React.useState<SemesterWithBatch | null>(null);
  const [deletingSemester, setDeletingSemester] =
    React.useState<SemesterWithBatch | null>(null);

  const [pendingDelete, startDeleteTransition] = React.useTransition();

  const batchForm = useForm({
    resolver: zodResolver(batchSchema),
    defaultValues: {
      name: "",
      program: "",
      start_year: 2025,
      end_year: 2027,
    },
  });

  const semesterForm = useForm({
    resolver: zodResolver(semesterSchema),
    defaultValues: {
      batch_id: batches[0]?.id ?? "",
      name: "",
      academic_year: "2025–2026",
    },
  });

  const openCreateBatch = () => {
    setEditingBatch(null);
    batchForm.reset({
      name: "",
      program: "",
      start_year: 2025,
      end_year: 2027,
    });
    setBatchDialogOpen(true);
  };

  const openEditBatch = (batch: BatchRow) => {
    setEditingBatch(batch);
    batchForm.reset({
      id: batch.id,
      name: batch.name,
      program: batch.program,
      start_year: batch.start_year,
      end_year: batch.end_year,
    });
    setBatchDialogOpen(true);
  };

  const openCreateSemester = (defaultBatchId?: string) => {
    setEditingSemester(null);
    semesterForm.reset({
      batch_id: defaultBatchId ?? batches[0]?.id ?? "",
      name: "",
      academic_year: "2025–2026",
    });
    setSemesterDialogOpen(true);
  };

  const openEditSemester = (semester: SemesterWithBatch) => {
    setEditingSemester(semester);
    semesterForm.reset({
      id: semester.id,
      batch_id: semester.batch_id,
      name: semester.name,
      academic_year: semester.academic_year,
    });
    setSemesterDialogOpen(true);
  };

  const onSaveBatch = async (values: BatchInput) => {
    const res = await saveBatchAction({
      ...values,
      id: editingBatch?.id,
    });
    if (res.success) {
      toast.success(res.message ?? "Batch saved.");
      setBatchDialogOpen(false);
    } else {
      toast.error(res.error);
    }
  };

  const onSaveSemester = async (values: SemesterInput) => {
    const res = await saveSemesterAction({
      ...values,
      id: editingSemester?.id,
    });
    if (res.success) {
      toast.success(res.message ?? "Semester saved.");
      setSemesterDialogOpen(false);
    } else {
      toast.error(res.error);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batches & Semesters"
        description="Manage academic cohorts, degree programs, and associated semesters."
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => openCreateSemester()}
              disabled={batches.length === 0}
            >
              <Plus className="h-4 w-4" />
              Add Semester
            </Button>
            <Button onClick={openCreateBatch}>
              <Plus className="h-4 w-4" />
              Create Batch
            </Button>
          </>
        }
      />

      {batches.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No academic batches yet"
          description="Create your first academic batch (e.g. MCA 2025–2027) and associate semesters with it."
          actionLabel="Create Batch"
          onAction={openCreateBatch}
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {batches.map((batch) => {
            const batchSemesters = semesters.filter(
              (s) => s.batch_id === batch.id
            );

            return (
              <Card key={batch.id} className="flex flex-col">
                <CardHeader className="flex flex-row items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-lg">{batch.name}</CardTitle>
                      <Badge variant="outline">
                        {batch.start_year}–{batch.end_year}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      {batch.program}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditBatch(batch)}
                      aria-label={`Edit ${batch.name}`}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeletingBatch(batch)}
                      aria-label={`Delete ${batch.name}`}
                    >
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 pt-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Semesters ({batchSemesters.length})
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openCreateSemester(batch.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Semester
                    </Button>
                  </div>

                  {batchSemesters.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      No semesters associated with this batch yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                      {batchSemesters.map((sem) => (
                        <div
                          key={sem.id}
                          className="flex items-center justify-between px-3 py-2.5"
                        >
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              {sem.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Academic Year: {sem.academic_year}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditSemester(sem)}
                              aria-label={`Edit ${sem.name}`}
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeletingSemester(sem)}
                              aria-label={`Delete ${sem.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Batch Dialog */}
      <FormDialog
        open={batchDialogOpen}
        onOpenChange={setBatchDialogOpen}
        title={editingBatch ? "Edit Batch" : "Create Batch"}
        description="Define an academic batch cohort and its program years."
      >
        <form
          onSubmit={batchForm.handleSubmit(onSaveBatch)}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="batch-name">Batch Name</Label>
            <Input
              id="batch-name"
              placeholder="MCA 2025–2027"
              {...batchForm.register("name")}
            />
            {batchForm.formState.errors.name && (
              <p className="text-xs text-red-600">
                {batchForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="batch-program">Program</Label>
            <Input
              id="batch-program"
              placeholder="Master of Computer Applications"
              {...batchForm.register("program")}
            />
            {batchForm.formState.errors.program && (
              <p className="text-xs text-red-600">
                {batchForm.formState.errors.program.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="batch-start">Start Year</Label>
              <Input
                id="batch-start"
                type="number"
                {...batchForm.register("start_year")}
              />
              {batchForm.formState.errors.start_year && (
                <p className="text-xs text-red-600">
                  {batchForm.formState.errors.start_year.message}
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="batch-end">End Year</Label>
              <Input
                id="batch-end"
                type="number"
                {...batchForm.register("end_year")}
              />
              {batchForm.formState.errors.end_year && (
                <p className="text-xs text-red-600">
                  {batchForm.formState.errors.end_year.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setBatchDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={batchForm.formState.isSubmitting}
            >
              {batchForm.formState.isSubmitting ? "Saving..." : "Save Batch"}
            </Button>
          </div>
        </form>
      </FormDialog>

      {/* Semester Dialog */}
      <FormDialog
        open={semesterDialogOpen}
        onOpenChange={setSemesterDialogOpen}
        title={editingSemester ? "Edit Semester" : "Create Semester"}
        description="Associate a semester with a batch and set its academic year."
      >
        <form
          onSubmit={semesterForm.handleSubmit(onSaveSemester)}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="sem-batch">Batch</Label>
            <Select id="sem-batch" {...semesterForm.register("batch_id")}>
              <option value="">Select batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
            {semesterForm.formState.errors.batch_id && (
              <p className="text-xs text-red-600">
                {semesterForm.formState.errors.batch_id.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sem-name">Semester Name</Label>
            <Input
              id="sem-name"
              placeholder="Semester 1"
              {...semesterForm.register("name")}
            />
            {semesterForm.formState.errors.name && (
              <p className="text-xs text-red-600">
                {semesterForm.formState.errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sem-year">Academic Year</Label>
            <Input
              id="sem-year"
              placeholder="2025–2026"
              {...semesterForm.register("academic_year")}
            />
            {semesterForm.formState.errors.academic_year && (
              <p className="text-xs text-red-600">
                {semesterForm.formState.errors.academic_year.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setSemesterDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={semesterForm.formState.isSubmitting}
            >
              {semesterForm.formState.isSubmitting
                ? "Saving..."
                : "Save Semester"}
            </Button>
          </div>
        </form>
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deletingBatch)}
        onOpenChange={(open) => !open && setDeletingBatch(null)}
        title="Delete Batch"
        description={`Deleting "${deletingBatch?.name}" will also delete all associated semesters, subjects, lectures, and assignments. This cannot be undone.`}
        confirmLabel="Delete Batch"
        destructive
        loading={pendingDelete}
        onConfirm={() => {
          if (!deletingBatch) return;
          startDeleteTransition(async () => {
            const res = await deleteBatchAction(deletingBatch.id);
            if (res.success) {
              toast.success(res.message ?? "Batch deleted.");
              setDeletingBatch(null);
            } else {
              toast.error(res.error);
            }
          });
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingSemester)}
        onOpenChange={(open) => !open && setDeletingSemester(null)}
        title="Delete Semester"
        description={`Are you sure you want to delete "${deletingSemester?.name}"? Associated subjects will also be removed.`}
        confirmLabel="Delete Semester"
        destructive
        loading={pendingDelete}
        onConfirm={() => {
          if (!deletingSemester) return;
          startDeleteTransition(async () => {
            const res = await deleteSemesterAction(deletingSemester.id);
            if (res.success) {
              toast.success(res.message ?? "Semester deleted.");
              setDeletingSemester(null);
            } else {
              toast.error(res.error);
            }
          });
        }}
      />
    </div>
  );
}
