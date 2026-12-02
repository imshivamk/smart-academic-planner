import type { SubmissionRow } from "@/types/database.types";

export interface SubmissionWithRelations extends SubmissionRow {
  student: {
    id: string;
    full_name: string;
    email: string;
  } | null;
  assignment: {
    id: string;
    title: string;
    due_at: string;
    max_marks: number;
    subject_id: string;
    subject_name: string;
    subject_code: string;
  } | null;
}
