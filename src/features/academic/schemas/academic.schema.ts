import { z } from "zod";

export const batchSchema = z
  .object({
    id: z.string().uuid().optional(),
    name: z.string().trim().min(2, "Batch name is required (e.g. MCA 2025–2027)."),
    program: z.string().trim().min(2, "Program name is required."),
    start_year: z.coerce
      .number()
      .int()
      .min(2000, "Start year must be 2000 or later.")
      .max(2100, "Start year must be 2100 or earlier."),
    end_year: z.coerce
      .number()
      .int()
      .min(2000, "End year must be 2000 or later.")
      .max(2110, "End year must be 2110 or earlier."),
  })
  .refine((data) => data.end_year >= data.start_year, {
    message: "End year must be greater than or equal to start year.",
    path: ["end_year"],
  });

export type BatchInput = z.infer<typeof batchSchema>;

export const semesterSchema = z.object({
  id: z.string().uuid().optional(),
  batch_id: z.string().uuid("Please select a batch."),
  name: z.string().trim().min(2, "Semester name is required (e.g. Semester 1)."),
  academic_year: z
    .string()
    .trim()
    .min(4, "Academic year is required (e.g. 2025–2026)."),
});

export type SemesterInput = z.infer<typeof semesterSchema>;

export const subjectSchema = z.object({
  id: z.string().uuid().optional(),
  semester_id: z.string().uuid("Please select a semester."),
  name: z.string().trim().min(2, "Subject name is required."),
  subject_code: z
    .string()
    .trim()
    .min(2, "Subject code is required (e.g. MCA101).")
    .max(24, "Subject code must be 24 characters or fewer."),
  description: z.string().trim().optional().nullable(),
  professor_ids: z.array(z.string().uuid()).optional(),
});

export type SubjectInput = z.infer<typeof subjectSchema>;

export const classroomSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Classroom name or room number is required."),
  capacity: z.coerce
    .number()
    .int()
    .min(1, "Capacity must be at least 1.")
    .max(1000, "Capacity cannot exceed 1000."),
});

export type ClassroomInput = z.infer<typeof classroomSchema>;

export const createUserSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required."),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(8, "Initial password must be at least 8 characters."),
  role: z.enum(["student", "professor"]),
  batch_id: z.string().uuid().optional().or(z.literal("")),
  semester_id: z.string().uuid().optional().or(z.literal("")),
  subject_ids: z.array(z.string().uuid()).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateStudentAssignmentSchema = z.object({
  student_id: z.string().uuid(),
  full_name: z.string().trim().min(2, "Full name is required."),
  batch_id: z.string().uuid().optional().or(z.literal("")),
  semester_id: z.string().uuid().optional().or(z.literal("")),
});

export const assignProfessorSubjectsSchema = z.object({
  professor_id: z.string().uuid(),
  subject_ids: z.array(z.string().uuid()),
});

export const enrollmentSchema = z.object({
  student_id: z.string().uuid("Please select a student."),
  subject_id: z.string().uuid("Please select a subject."),
});

export const bulkEnrollmentSchema = z.object({
  subject_id: z.string().uuid("Please select a subject."),
  student_ids: z
    .array(z.string().uuid())
    .min(1, "Select at least one student to enroll."),
});
