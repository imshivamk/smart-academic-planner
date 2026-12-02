import type { AssignmentRow } from "@/types/database.types";

export interface AssignmentWithRelations extends AssignmentRow {
  subject: {
    id: string;
    name: string;
    subject_code: string;
  } | null;
  professor: {
    id: string;
    full_name: string;
    email: string;
  } | null;
  submission_count?: number;
  my_submission?: {
    id: string;
    file_url: string;
    file_name: string | null;
    submitted_at: string;
    marks: number | null;
    feedback: string | null;
    evaluated_at: string | null;
  } | null;
}
