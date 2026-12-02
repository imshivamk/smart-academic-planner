import { z } from "zod";

export const lectureFormSchema = z
  .object({
    id: z.string().uuid().optional(),
    subject_id: z.string().uuid("Please select a subject."),
    professor_id: z.string().uuid("Please select a professor."),
    classroom_id: z.string().uuid("Please select a classroom."),
    lecture_date: z.string().min(1, "Lecture date is required."),
    start_time: z.string().min(1, "Start time is required."),
    end_time: z.string().min(1, "End time is required."),
    description: z.string().trim().max(500).optional().nullable(),
  })
  .refine(
    (data) => {
      const start = new Date(`${data.lecture_date}T${data.start_time}:00`);
      const end = new Date(`${data.lecture_date}T${data.end_time}:00`);
      return !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end > start;
    },
    {
      message: "End time must be later than start time.",
      path: ["end_time"],
    }
  );

export type LectureFormInput = z.infer<typeof lectureFormSchema>;
