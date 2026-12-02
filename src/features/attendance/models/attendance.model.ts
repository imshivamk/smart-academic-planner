import type { AttendanceStatus } from "@/types/database.types";

export interface LectureAttendanceRosterItem {
  student_id: string;
  full_name: string;
  email: string;
  status: AttendanceStatus;
  marked_at: string | null;
}

export interface SubjectAttendanceSummary {
  subject_id: string;
  subject_code: string;
  subject_name: string;
  classes_conducted: number;
  classes_attended: number;
  classes_absent: number;
  percentage: number | null;
  below_threshold: boolean;
}

export interface StudentAttendanceReport {
  overall_conducted: number;
  overall_attended: number;
  overall_percentage: number | null;
  below_threshold: boolean;
  subjects: SubjectAttendanceSummary[];
  recent_records: Array<{
    id: string;
    lecture_id: string;
    subject_code: string;
    subject_name: string;
    starts_at: string;
    status: AttendanceStatus;
    marked_at: string;
  }>;
}
