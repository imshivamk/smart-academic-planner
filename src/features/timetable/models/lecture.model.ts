import type { LectureRow } from "@/types/database.types";

export interface LectureWithRelations extends LectureRow {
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
  classroom: {
    id: string;
    name: string;
    capacity: number;
  } | null;
}
