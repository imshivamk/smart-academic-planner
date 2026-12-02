export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = "admin" | "professor" | "student";
export type LectureStatus = "scheduled" | "cancelled";
export type AssignmentStatus = "draft" | "published";
export type AttendanceStatus = "present" | "absent";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          role: UserRole;
          batch_id: string | null;
          semester_id: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          role?: UserRole;
          batch_id?: string | null;
          semester_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          role?: UserRole;
          batch_id?: string | null;
          semester_id?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      batches: {
        Row: {
          id: string;
          name: string;
          program: string;
          start_year: number;
          end_year: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          program: string;
          start_year: number;
          end_year: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          program?: string;
          start_year?: number;
          end_year?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      semesters: {
        Row: {
          id: string;
          batch_id: string;
          name: string;
          academic_year: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          batch_id: string;
          name: string;
          academic_year: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          batch_id?: string;
          name?: string;
          academic_year?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      subjects: {
        Row: {
          id: string;
          semester_id: string;
          name: string;
          subject_code: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          semester_id: string;
          name: string;
          subject_code: string;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          semester_id?: string;
          name?: string;
          subject_code?: string;
          description?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      classrooms: {
        Row: {
          id: string;
          name: string;
          capacity: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          capacity: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          capacity?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      enrollments: {
        Row: {
          id: string;
          student_id: string;
          subject_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          subject_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          subject_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      subject_professors: {
        Row: {
          id: string;
          professor_id: string;
          subject_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          professor_id: string;
          subject_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          professor_id?: string;
          subject_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      lectures: {
        Row: {
          id: string;
          subject_id: string;
          professor_id: string;
          classroom_id: string;
          description: string | null;
          starts_at: string;
          ends_at: string;
          status: LectureStatus;
          attendance_finalized: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          subject_id: string;
          professor_id: string;
          classroom_id: string;
          description?: string | null;
          starts_at: string;
          ends_at: string;
          status?: LectureStatus;
          attendance_finalized?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          subject_id?: string;
          professor_id?: string;
          classroom_id?: string;
          description?: string | null;
          starts_at?: string;
          ends_at?: string;
          status?: LectureStatus;
          attendance_finalized?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      assignments: {
        Row: {
          id: string;
          subject_id: string;
          professor_id: string;
          title: string;
          description: string | null;
          due_at: string;
          max_marks: number;
          attachment_url: string | null;
          status: AssignmentStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          subject_id: string;
          professor_id: string;
          title: string;
          description?: string | null;
          due_at: string;
          max_marks: number;
          attachment_url?: string | null;
          status?: AssignmentStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          subject_id?: string;
          professor_id?: string;
          title?: string;
          description?: string | null;
          due_at?: string;
          max_marks?: number;
          attachment_url?: string | null;
          status?: AssignmentStatus;
          created_at?: string;
        };
        Relationships: [];
      };
      submissions: {
        Row: {
          id: string;
          assignment_id: string;
          student_id: string;
          file_url: string;
          file_name: string | null;
          submitted_at: string;
          marks: number | null;
          feedback: string | null;
          evaluated_at: string | null;
        };
        Insert: {
          id?: string;
          assignment_id: string;
          student_id: string;
          file_url: string;
          file_name?: string | null;
          submitted_at?: string;
          marks?: number | null;
          feedback?: string | null;
          evaluated_at?: string | null;
        };
        Update: {
          id?: string;
          assignment_id?: string;
          student_id?: string;
          file_url?: string;
          file_name?: string | null;
          submitted_at?: string;
          marks?: number | null;
          feedback?: string | null;
          evaluated_at?: string | null;
        };
        Relationships: [];
      };
      attendance: {
        Row: {
          id: string;
          lecture_id: string;
          student_id: string;
          status: AttendanceStatus;
          marked_at: string;
        };
        Insert: {
          id?: string;
          lecture_id: string;
          student_id: string;
          status: AttendanceStatus;
          marked_at?: string;
        };
        Update: {
          id?: string;
          lecture_id?: string;
          student_id?: string;
          status?: AttendanceStatus;
          marked_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      current_user_role: {
        Args: Record<string, never>;
        Returns: UserRole;
      };
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      user_role: UserRole;
      lecture_status: LectureStatus;
      assignment_status: AssignmentStatus;
      attendance_status: AttendanceStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
export type BatchRow = Database["public"]["Tables"]["batches"]["Row"];
export type SemesterRow = Database["public"]["Tables"]["semesters"]["Row"];
export type SubjectRow = Database["public"]["Tables"]["subjects"]["Row"];
export type ClassroomRow = Database["public"]["Tables"]["classrooms"]["Row"];
export type EnrollmentRow = Database["public"]["Tables"]["enrollments"]["Row"];
export type SubjectProfessorRow =
  Database["public"]["Tables"]["subject_professors"]["Row"];
export type LectureRow = Database["public"]["Tables"]["lectures"]["Row"];
export type AssignmentRow = Database["public"]["Tables"]["assignments"]["Row"];
export type SubmissionRow = Database["public"]["Tables"]["submissions"]["Row"];
export type AttendanceRow = Database["public"]["Tables"]["attendance"]["Row"];
