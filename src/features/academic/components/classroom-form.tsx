"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Building, Edit2, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { PageHeader } from "@/components/shared/page-header";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { FormDialog } from "@/components/shared/form-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import {
  classroomSchema,
  type ClassroomInput,
} from "@/features/academic/schemas/academic.schema";
import {
  deleteClassroomAction,
  saveClassroomAction,
} from "@/features/academic/controllers/academic.controller";
import type { ClassroomRow } from "@/types/database.types";

export function ClassroomForm({
  initialClassroom,
  onSuccess,
  onCancel,
}: {
  initialClassroom?: ClassroomRow | null;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const form = useForm({
    resolver: zodResolver(classroomSchema),
    defaultValues: {
      id: initialClassroom?.id,
      name: initialClassroom?.name ?? "",
      capacity: initialClassroom?.capacity ?? 60,
    },
  });

  const onSubmit = async (values: ClassroomInput) => {
    const res = await saveClassroomAction({
      ...values,
      id: initialClassroom?.id,
    });
    if (res.success) {
      toast.success(res.message ?? "Classroom saved.");
      onSuccess();
    } else {
      toast.error(res.error);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="room-name">Room Name / Number</Label>
        <Input
          id="room-name"
          placeholder="e.g. Lab 1 or Room 101"
          {...form.register("name")}
        />
        {form.formState.errors.name && (
          <p className="text-xs text-red-600">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="room-capacity">Seating Capacity</Label>
        <Input
          id="room-capacity"
          type="number"
          min={1}
          max={1000}
          {...form.register("capacity")}
        />
        {form.formState.errors.capacity && (
          <p className="text-xs text-red-600">
            {form.formState.errors.capacity.message}
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving..." : "Save Classroom"}
        </Button>
      </div>
    </form>
  );
}

export function ClassroomsClient({
  classrooms,
}: {
  classrooms: ClassroomRow[];
}) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ClassroomRow | null>(null);
  const [deleting, setDeleting] = React.useState<ClassroomRow | null>(null);
  const [pendingDelete, startDeleteTransition] = React.useTransition();

  const columns: DataTableColumn<ClassroomRow>[] = [
    {
      key: "name",
      header: "Classroom",
      render: (row) => (
        <span className="font-medium text-slate-900 dark:text-slate-100">{row.name}</span>
      ),
    },
    {
      key: "capacity",
      header: "Capacity",
      render: (row) => <span>{row.capacity} seats</span>,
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
        title="Classrooms"
        description="Manage lecture halls and computer laboratories used for timetable scheduling."
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add Classroom
          </Button>
        }
      />

      {classrooms.length === 0 ? (
        <EmptyState
          icon={Building}
          title="No classrooms added"
          description="Add lecture rooms and labs (e.g. Lab 1, Room 101) for lecture scheduling."
          actionLabel="Add Classroom"
          onAction={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        />
      ) : (
        <DataTable
          data={classrooms}
          columns={columns}
          getRowKey={(r) => r.id}
          searchPlaceholder="Search classrooms..."
          searchPredicate={(r, q) => r.name.toLowerCase().includes(q)}
        />
      )}

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? "Edit Classroom" : "Add Classroom"}
        description="Specify the room identifier and seating capacity."
      >
        <ClassroomForm
          initialClassroom={editing}
          onSuccess={() => setDialogOpen(false)}
          onCancel={() => setDialogOpen(false)}
        />
      </FormDialog>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete Classroom"
        description={`Delete "${deleting?.name}"? Classrooms with scheduled lectures cannot be removed until lectures are reassigned or removed.`}
        confirmLabel="Delete Classroom"
        destructive
        loading={pendingDelete}
        onConfirm={() => {
          if (!deleting) return;
          startDeleteTransition(async () => {
            const res = await deleteClassroomAction(deleting.id);
            if (res.success) {
              toast.success(res.message ?? "Classroom deleted.");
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
