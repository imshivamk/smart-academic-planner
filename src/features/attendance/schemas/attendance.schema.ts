import { z } from "zod";

export const saveAttendanceSchema = z.object({
  lecture_id: z.string().uuid("Please select a valid lecture."),
  records: z
    .array(
      z.object({
        student_id: z.string().uuid(),
        status: z.enum(["present", "absent"]),
      })
    )
    .min(1, "At least one student record is required."),
});

export type SaveAttendanceInput = z.infer<typeof saveAttendanceSchema>;
