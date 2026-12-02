import type { EnrollmentRow } from "@/types/database.types";

export interface EnrollmentWithDetails extends EnrollmentRow {
  student: {
    id: string;
    full_name: string;
    email: string;
    batch_id: string | null;
    semester_id: string | null;
  } | null;
  subject: {
    id: string;
    name: string;
    subject_code: string;
    semester_id: string;
  } | null;
}
