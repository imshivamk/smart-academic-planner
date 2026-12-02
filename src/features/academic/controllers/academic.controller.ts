"use server";

import { revalidatePath } from "next/cache";
import { requireActionAuth } from "@/lib/permissions/roles";
import {
  createAdminClient,
  isServiceRoleConfigured,
} from "@/lib/supabase/server";
import {
  assignProfessorSubjectsSchema,
  batchSchema,
  bulkEnrollmentSchema,
  classroomSchema,
  createUserSchema,
  enrollmentSchema,
  semesterSchema,
  subjectSchema,
  updateStudentAssignmentSchema,
  type BatchInput,
  type ClassroomInput,
  type CreateUserInput,
  type SemesterInput,
  type SubjectInput,
} from "@/features/academic/schemas/academic.schema";
import type { ActionResult } from "@/features/auth/controllers/auth.controller";

function revalidateAcademicPaths() {
  revalidatePath("/dashboard");
  revalidatePath("/batches");
  revalidatePath("/subjects");
  revalidatePath("/classrooms");
  revalidatePath("/students");
  revalidatePath("/professors");
  revalidatePath("/users");
  revalidatePath("/enrollments");
  revalidatePath("/settings");
}

export async function saveBatchAction(
  input: BatchInput
): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const parsed = batchSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid batch details.",
      };
    }

    const { id, name, program, start_year, end_year } = parsed.data;
    if (id) {
      const { error } = await supabase
        .from("batches")
        .update({ name, program, start_year, end_year })
        .eq("id", id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase
        .from("batches")
        .insert({ name, program, start_year, end_year });
      if (error) return { success: false, error: error.message };
    }

    revalidateAcademicPaths();
    return {
      success: true,
      message: id ? "Batch updated successfully." : "Batch created successfully.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save batch.",
    };
  }
}

export async function deleteBatchAction(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const { error } = await supabase.from("batches").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidateAcademicPaths();
    return { success: true, message: "Batch deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete batch.",
    };
  }
}

export async function saveSemesterAction(
  input: SemesterInput
): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const parsed = semesterSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid semester details.",
      };
    }

    const { id, batch_id, name, academic_year } = parsed.data;
    if (id) {
      const { error } = await supabase
        .from("semesters")
        .update({ batch_id, name, academic_year })
        .eq("id", id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase
        .from("semesters")
        .insert({ batch_id, name, academic_year });
      if (error) return { success: false, error: error.message };
    }

    revalidateAcademicPaths();
    return {
      success: true,
      message: id
        ? "Semester updated successfully."
        : "Semester created successfully.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save semester.",
    };
  }
}

export async function deleteSemesterAction(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const { error } = await supabase.from("semesters").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidateAcademicPaths();
    return { success: true, message: "Semester deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete semester.",
    };
  }
}

export async function saveSubjectAction(
  input: SubjectInput
): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const parsed = subjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid subject details.",
      };
    }

    const { id, semester_id, name, subject_code, description, professor_ids } =
      parsed.data;

    let subjectId = id;
    if (id) {
      const { error } = await supabase
        .from("subjects")
        .update({
          semester_id,
          name,
          subject_code: subject_code.toUpperCase(),
          description: description || null,
        })
        .eq("id", id);
      if (error) return { success: false, error: error.message };
    } else {
      const { data: inserted, error } = await supabase
        .from("subjects")
        .insert({
          semester_id,
          name,
          subject_code: subject_code.toUpperCase(),
          description: description || null,
        })
        .select("id")
        .single();
      if (error || !inserted) {
        return {
          success: false,
          error: error?.message ?? "Failed to create subject.",
        };
      }
      subjectId = inserted.id;
    }

    if (subjectId && professor_ids !== undefined) {
      const { error: delErr } = await supabase
        .from("subject_professors")
        .delete()
        .eq("subject_id", subjectId);
      if (delErr) return { success: false, error: delErr.message };

      if (professor_ids.length > 0) {
        const rows = professor_ids.map((professor_id) => ({
          subject_id: subjectId!,
          professor_id,
        }));
        const { error: insErr } = await supabase
          .from("subject_professors")
          .insert(rows);
        if (insErr) return { success: false, error: insErr.message };
      }
    }

    revalidateAcademicPaths();
    return {
      success: true,
      message: id
        ? "Subject updated successfully."
        : "Subject created successfully.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save subject.",
    };
  }
}

export async function deleteSubjectAction(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const { error } = await supabase.from("subjects").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidateAcademicPaths();
    return { success: true, message: "Subject deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete subject.",
    };
  }
}

export async function saveClassroomAction(
  input: ClassroomInput
): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const parsed = classroomSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid classroom details.",
      };
    }

    const { id, name, capacity } = parsed.data;
    if (id) {
      const { error } = await supabase
        .from("classrooms")
        .update({ name, capacity })
        .eq("id", id);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase
        .from("classrooms")
        .insert({ name, capacity });
      if (error) return { success: false, error: error.message };
    }

    revalidateAcademicPaths();
    return {
      success: true,
      message: id
        ? "Classroom updated successfully."
        : "Classroom created successfully.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to save classroom.",
    };
  }
}

export async function deleteClassroomAction(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const { error } = await supabase.from("classrooms").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidateAcademicPaths();
    return { success: true, message: "Classroom deleted." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete classroom.",
    };
  }
}

/**
 * Admin-only server-side user provisioning using SUPABASE_SERVICE_ROLE_KEY.
 */
export async function createManagedUserAction(
  input: CreateUserInput
): Promise<ActionResult> {
  try {
    await requireActionAuth(["admin"]);

    if (!isServiceRoleConfigured()) {
      return {
        success: false,
        error:
          "SUPABASE_SERVICE_ROLE_KEY is not configured in .env.local. Configure it to provision accounts directly, or create the user in Supabase Auth Dashboard and sync their profile.",
      };
    }

    const parsed = createUserSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid user details.",
      };
    }

    const {
      full_name,
      email,
      password,
      role,
      batch_id,
      semester_id,
      subject_ids,
    } = parsed.data;

    const adminClient = createAdminClient();
    const { data: created, error: createError } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
        app_metadata: { role },
      });

    if (createError || !created.user) {
      return {
        success: false,
        error: createError?.message ?? "Failed to create Auth user.",
      };
    }

    const { error: profileError } = await adminClient.from("profiles").upsert({
      id: created.user.id,
      full_name,
      email,
      role,
      batch_id: role === "student" && batch_id ? batch_id : null,
      semester_id: role === "student" && semester_id ? semester_id : null,
    });

    if (profileError) {
      return { success: false, error: profileError.message };
    }

    if (role === "professor" && subject_ids && subject_ids.length > 0) {
      const rows = subject_ids.map((subject_id) => ({
        professor_id: created.user!.id,
        subject_id,
      }));
      const { error: assignErr } = await adminClient
        .from("subject_professors")
        .insert(rows);
      if (assignErr) return { success: false, error: assignErr.message };
    }

    revalidateAcademicPaths();
    return {
      success: true,
      message: `${role === "professor" ? "Professor" : "Student"} account created for ${full_name}.`,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to provision user.",
    };
  }
}

export async function updateStudentProfileAction(input: {
  student_id: string;
  full_name: string;
  batch_id?: string;
  semester_id?: string;
}): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const parsed = updateStudentAssignmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid student update.",
      };
    }

    const { student_id, full_name, batch_id, semester_id } = parsed.data;
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name,
        batch_id: batch_id || null,
        semester_id: semester_id || null,
      })
      .eq("id", student_id)
      .eq("role", "student");

    if (error) return { success: false, error: error.message };
    revalidateAcademicPaths();
    return { success: true, message: "Student details updated." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update student.",
    };
  }
}

export async function assignProfessorSubjectsAction(input: {
  professor_id: string;
  subject_ids: string[];
}): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const parsed = assignProfessorSubjectsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ?? "Invalid subject assignment.",
      };
    }

    const { professor_id, subject_ids } = parsed.data;
    const { error: delErr } = await supabase
      .from("subject_professors")
      .delete()
      .eq("professor_id", professor_id);
    if (delErr) return { success: false, error: delErr.message };

    if (subject_ids.length > 0) {
      const rows = subject_ids.map((subject_id) => ({
        professor_id,
        subject_id,
      }));
      const { error: insErr } = await supabase
        .from("subject_professors")
        .insert(rows);
      if (insErr) return { success: false, error: insErr.message };
    }

    revalidateAcademicPaths();
    return {
      success: true,
      message: "Professor subject assignments updated.",
    };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to assign subjects.",
    };
  }
}

export async function createEnrollmentAction(input: {
  student_id: string;
  subject_id: string;
}): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const parsed = enrollmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid enrollment input.",
      };
    }

    const { error } = await supabase.from("enrollments").insert({
      student_id: parsed.data.student_id,
      subject_id: parsed.data.subject_id,
    });

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          error: "Student is already enrolled in this subject.",
        };
      }
      return { success: false, error: error.message };
    }

    revalidateAcademicPaths();
    return { success: true, message: "Student enrolled successfully." };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to enroll student.",
    };
  }
}

export async function bulkEnrollStudentsAction(input: {
  subject_id: string;
  student_ids: string[];
}): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const parsed = bulkEnrollmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid bulk enrollment.",
      };
    }

    const rows = parsed.data.student_ids.map((student_id) => ({
      student_id,
      subject_id: parsed.data.subject_id,
    }));

    const { error } = await supabase
      .from("enrollments")
      .upsert(rows, { onConflict: "student_id,subject_id", ignoreDuplicates: true });

    if (error) return { success: false, error: error.message };
    revalidateAcademicPaths();
    return {
      success: true,
      message: `Enrolled ${rows.length} student(s) into the selected subject.`,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Bulk enrollment failed.",
    };
  }
}

export async function deleteEnrollmentAction(
  id: string
): Promise<ActionResult> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);
    const { error } = await supabase.from("enrollments").delete().eq("id", id);
    if (error) return { success: false, error: error.message };
    revalidateAcademicPaths();
    return { success: true, message: "Enrollment removed." };
  } catch (err) {
    return {
      success: false,
      error:
        err instanceof Error ? err.message : "Failed to remove enrollment.",
    };
  }
}

/**
 * Admin-only demo setup helper: populates Smart College academic master data
 * (MCA 2025-2027, Semester 1 & 2, 4 core subjects, 3 classrooms) and optionally
 * creates demo professor/student accounts via Supabase Auth Admin API.
 */
export async function seedDemoDataAction(options: {
  includeDemoAccounts: boolean;
}): Promise<ActionResult<{ accountsCreated?: string[] }>> {
  try {
    const { supabase } = await requireActionAuth(["admin"]);

    // 1. Batch
    const { data: batch, error: batchErr } = await supabase
      .from("batches")
      .upsert(
        {
          name: "MCA 2025–2027",
          program: "Master of Computer Applications",
          start_year: 2025,
          end_year: 2027,
        },
        { onConflict: "name" }
      )
      .select("*")
      .single();

    if (batchErr || !batch) {
      return {
        success: false,
        error: batchErr?.message ?? "Failed to create demo batch.",
      };
    }

    // 2. Semesters
    const { data: semesters, error: semErr } = await supabase
      .from("semesters")
      .upsert(
        [
          {
            batch_id: batch.id,
            name: "Semester 1",
            academic_year: "2025–2026",
          },
          {
            batch_id: batch.id,
            name: "Semester 2",
            academic_year: "2026–2027",
          },
        ],
        { onConflict: "batch_id,name" }
      )
      .select("*");

    if (semErr || !semesters?.length) {
      return {
        success: false,
        error: semErr?.message ?? "Failed to create demo semesters.",
      };
    }

    const sem1 =
      semesters.find((s) => s.name === "Semester 1") ?? semesters[0];

    // 3. Subjects
    const { data: subjects, error: subjErr } = await supabase
      .from("subjects")
      .upsert(
        [
          {
            semester_id: sem1.id,
            name: "Database Management Systems",
            subject_code: "MCA101",
            description:
              "Relational database design, SQL, indexing, transactions, and concurrency control.",
          },
          {
            semester_id: sem1.id,
            name: "Data Structures",
            subject_code: "MCA102",
            description:
              "Linear and non-linear data structures, trees, graphs, hashing, and complexity.",
          },
          {
            semester_id: sem1.id,
            name: "Operating Systems",
            subject_code: "MCA103",
            description:
              "Process scheduling, deadlocks, virtual memory, and file systems.",
          },
          {
            semester_id: sem1.id,
            name: "Software Engineering",
            subject_code: "MCA104",
            description:
              "Software lifecycle models, requirements engineering, architecture, and QA.",
          },
        ],
        { onConflict: "subject_code" }
      )
      .select("*");

    if (subjErr) {
      return { success: false, error: subjErr.message };
    }

    // 4. Classrooms
    const { error: roomErr } = await supabase.from("classrooms").upsert(
      [
        { name: "Lab 1", capacity: 45 },
        { name: "Room 101", capacity: 60 },
        { name: "Room 102", capacity: 60 },
      ],
      { onConflict: "name" }
    );

    if (roomErr) {
      return { success: false, error: roomErr.message };
    }

    const accountsCreated: string[] = [];

    if (options.includeDemoAccounts && isServiceRoleConfigured()) {
      const adminClient = createAdminClient();
      const demoUsers = [
        {
          email: "prof.sharma@smartcollege.edu",
          password: "Password@123",
          full_name: "Dr. Ananya Sharma",
          role: "professor" as const,
        },
        {
          email: "prof.patel@smartcollege.edu",
          password: "Password@123",
          full_name: "Prof. Vikram Patel",
          role: "professor" as const,
        },
        {
          email: "aarav.student@smartcollege.edu",
          password: "Password@123",
          full_name: "Aarav Mehta",
          role: "student" as const,
        },
        {
          email: "priya.student@smartcollege.edu",
          password: "Password@123",
          full_name: "Priya Nair",
          role: "student" as const,
        },
      ];

      const userIdsByEmail = new Map<string, string>();
      const { data: existingList } = await adminClient.auth.admin.listUsers();
      for (const u of existingList?.users ?? []) {
        if (u.email) userIdsByEmail.set(u.email.toLowerCase(), u.id);
      }

      for (const demo of demoUsers) {
        let userId = userIdsByEmail.get(demo.email.toLowerCase());
        if (!userId) {
          const { data: created } = await adminClient.auth.admin.createUser({
            email: demo.email,
            password: demo.password,
            email_confirm: true,
            user_metadata: { full_name: demo.full_name },
            app_metadata: { role: demo.role },
          });
          if (created.user) {
            userId = created.user.id;
            accountsCreated.push(`${demo.email} (${demo.role})`);
          }
        }

        if (userId) {
          await adminClient.from("profiles").upsert({
            id: userId,
            full_name: demo.full_name,
            email: demo.email,
            role: demo.role,
            batch_id: demo.role === "student" ? batch.id : null,
            semester_id: demo.role === "student" ? sem1.id : null,
          });
          userIdsByEmail.set(demo.email.toLowerCase(), userId);
        }
      }

      // Assign professors to subjects & enroll students
      const prof1 = userIdsByEmail.get("prof.sharma@smartcollege.edu");
      const prof2 = userIdsByEmail.get("prof.patel@smartcollege.edu");
      const stu1 = userIdsByEmail.get("aarav.student@smartcollege.edu");
      const stu2 = userIdsByEmail.get("priya.student@smartcollege.edu");

      if (subjects && subjects.length > 0) {
        const spInserts: Array<{ professor_id: string; subject_id: string }> =
          [];
        for (const subj of subjects) {
          if (
            prof1 &&
            (subj.subject_code === "MCA101" || subj.subject_code === "MCA102")
          ) {
            spInserts.push({ professor_id: prof1, subject_id: subj.id });
          }
          if (
            prof2 &&
            (subj.subject_code === "MCA103" || subj.subject_code === "MCA104")
          ) {
            spInserts.push({ professor_id: prof2, subject_id: subj.id });
          }
        }
        if (spInserts.length > 0) {
          await adminClient
            .from("subject_professors")
            .upsert(spInserts, {
              onConflict: "professor_id,subject_id",
              ignoreDuplicates: true,
            });
        }

        const enrInserts: Array<{ student_id: string; subject_id: string }> =
          [];
        for (const studentId of [stu1, stu2]) {
          if (!studentId) continue;
          for (const subj of subjects) {
            enrInserts.push({ student_id: studentId, subject_id: subj.id });
          }
        }
        if (enrInserts.length > 0) {
          await adminClient
            .from("enrollments")
            .upsert(enrInserts, {
              onConflict: "student_id,subject_id",
              ignoreDuplicates: true,
            });
        }
      }
    }

    revalidateAcademicPaths();
    return {
      success: true,
      data: { accountsCreated },
      message:
        accountsCreated.length > 0
          ? `Demo data seeded and ${accountsCreated.length} demo user account(s) provisioned.`
          : "Smart College demo academic master data seeded successfully.",
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to seed demo data.",
    };
  }
}
