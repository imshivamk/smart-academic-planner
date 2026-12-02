"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import {
  lectureFormSchema,
  type LectureFormInput,
} from "@/features/timetable/schemas/lecture.schema";
import { saveLectureAction } from "@/features/timetable/controllers/timetable.controller";
import type { ClassroomRow } from "@/types/database.types";
import type { SubjectWithRelations } from "@/features/academic/models/subject.model";
import type { LectureWithRelations } from "@/features/timetable/models/lecture.model";

interface LectureFormProps {
  initialLecture?: LectureWithRelations | null;
  subjects: SubjectWithRelations[];
  classrooms: ClassroomRow[];
  onSuccess: () => void;
  onCancel: () => void;
}

export function LectureForm({
  initialLecture,
  subjects,
  classrooms,
  onSuccess,
  onCancel,
}: LectureFormProps) {
  const [serverConflict, setServerConflict] = React.useState<string | null>(
    null
  );

  const defaultDate = initialLecture
    ? format(new Date(initialLecture.starts_at), "yyyy-MM-dd")
    : format(new Date(), "yyyy-MM-dd");
  const defaultStart = initialLecture
    ? format(new Date(initialLecture.starts_at), "HH:mm")
    : "10:00";
  const defaultEnd = initialLecture
    ? format(new Date(initialLecture.ends_at), "HH:mm")
    : "11:00";

  const initialSubjectId = initialLecture?.subject_id ?? subjects[0]?.id ?? "";
  const initialSubject = subjects.find((s) => s.id === initialSubjectId);
  const initialProfessorId =
    initialLecture?.professor_id ??
    initialSubject?.professors[0]?.id ??
    "";

  const form = useForm({
    resolver: zodResolver(lectureFormSchema),
    defaultValues: {
      id: initialLecture?.id,
      subject_id: initialSubjectId,
      professor_id: initialProfessorId,
      classroom_id: initialLecture?.classroom_id ?? classrooms[0]?.id ?? "",
      lecture_date: defaultDate,
      start_time: defaultStart,
      end_time: defaultEnd,
      description: initialLecture?.description ?? "",
    },
  });

  const selectedSubjectId = form.watch("subject_id");
  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId);
  const availableProfessors = React.useMemo(
    () => selectedSubject?.professors ?? [],
    [selectedSubject]
  );

  React.useEffect(() => {
    const currentProfId = form.getValues("professor_id");
    const isValidForSubject = availableProfessors.some(
      (p) => p.id === currentProfId
    );
    if (!isValidForSubject) {
      form.setValue("professor_id", availableProfessors[0]?.id ?? "", {
        shouldValidate: Boolean(currentProfId),
      });
    }
  }, [selectedSubjectId, availableProfessors, form]);

  const onSubmit = async (values: LectureFormInput) => {
    setServerConflict(null);
    const res = await saveLectureAction({
      ...values,
      id: initialLecture?.id,
    });
    if (res.success) {
      toast.success(res.message ?? "Lecture scheduled.");
      onSuccess();
    } else {
      setServerConflict(res.error);
      toast.error(res.error);
    }
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
      {serverConflict && (
        <Alert variant="destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p className="text-xs leading-relaxed">{serverConflict}</p>
        </Alert>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="lec-subject">Subject</Label>
        <Select id="lec-subject" {...form.register("subject_id")}>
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
        <Label htmlFor="lec-professor">Professor</Label>
        <Select
          id="lec-professor"
          {...form.register("professor_id")}
          disabled={availableProfessors.length === 0}
        >
          <option value="">
            {availableProfessors.length === 0
              ? "No professor assigned to this subject"
              : "Select professor"}
          </option>
          {availableProfessors.map((p) => (
            <option key={p.id} value={p.id}>
              {p.full_name} ({p.email})
            </option>
          ))}
        </Select>
        {selectedSubject && availableProfessors.length === 0 && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Assign a professor to this subject on the Subjects page before scheduling.
          </p>
        )}
        {form.formState.errors.professor_id && (
          <p className="text-xs text-red-600">
            {form.formState.errors.professor_id.message}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="lec-room">Classroom</Label>
        <Select id="lec-room" {...form.register("classroom_id")}>
          <option value="">Select classroom</option>
          {classrooms.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} ({c.capacity} seats)
            </option>
          ))}
        </Select>
        {form.formState.errors.classroom_id && (
          <p className="text-xs text-red-600">
            {form.formState.errors.classroom_id.message}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="lec-date">Date</Label>
          <Input
            id="lec-date"
            type="date"
            {...form.register("lecture_date")}
          />
          {form.formState.errors.lecture_date && (
            <p className="text-xs text-red-600">
              {form.formState.errors.lecture_date.message}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lec-start">Start Time</Label>
          <Input id="lec-start" type="time" {...form.register("start_time")} />
          {form.formState.errors.start_time && (
            <p className="text-xs text-red-600">
              {form.formState.errors.start_time.message}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lec-end">End Time</Label>
          <Input id="lec-end" type="time" {...form.register("end_time")} />
          {form.formState.errors.end_time && (
            <p className="text-xs text-red-600">
              {form.formState.errors.end_time.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="lec-desc">Topic / Description (Optional)</Label>
        <Textarea
          id="lec-desc"
          placeholder="e.g. Unit 2: B-Tree Indexing & Query Optimization"
          {...form.register("description")}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting
            ? "Checking & Saving..."
            : initialLecture
              ? "Update Lecture"
              : "Schedule Lecture"}
        </Button>
      </div>
    </form>
  );
}
