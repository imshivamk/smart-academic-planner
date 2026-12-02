import { z } from "zod";

export const assignmentFormSchema = z.object({
  id: z.string().uuid().optional(),
  subject_id: z.string().uuid("Please select a subject."),
  title: z.string().trim().min(3, "Assignment title must be at least 3 characters."),
  description: z.string().trim().max(2000).optional().nullable(),
  due_at: z.string().min(1, "Deadline is required."),
  max_marks: z.coerce
    .number()
    .positive("Maximum marks must be greater than 0.")
    .max(1000, "Maximum marks cannot exceed 1000."),
  attachment_url: z
    .string()
    .trim()
    .url("Attachment must be a valid URL.")
    .optional()
    .or(z.literal(""))
    .nullable(),
  status: z.enum(["draft", "published"]),
});

export type AssignmentFormInput = z.infer<typeof assignmentFormSchema>;

export const submitAssignmentSchema = z.object({
  assignment_id: z.string().uuid(),
  file_url: z.string().trim().url("A valid file URL is required."),
  file_name: z.string().trim().max(255).optional().nullable(),
});

export type SubmitAssignmentInput = z.infer<typeof submitAssignmentSchema>;

export const evaluateSubmissionSchema = z.object({
  submission_id: z.string().uuid(),
  marks: z.coerce.number().min(0, "Marks cannot be negative."),
  feedback: z.string().trim().max(2000).optional().nullable(),
});

export type EvaluateSubmissionInput = z.infer<typeof evaluateSubmissionSchema>;
