import type {
  BatchRow,
  SemesterRow,
  SubjectRow,
} from "@/types/database.types";

export interface SemesterWithBatch extends SemesterRow {
  batch: BatchRow | null;
}

export interface SubjectWithRelations extends SubjectRow {
  semester: SemesterWithBatch | null;
  professors: Array<{
    id: string;
    full_name: string;
    email: string;
  }>;
  enrolled_count: number;
}
