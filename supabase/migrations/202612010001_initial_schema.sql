-- Smart Academics Planner: Initial Schema Migration
-- Compatible with Supabase PostgreSQL

create extension if not exists "pgcrypto";

-- ============================================================================
-- ENUMS
-- ============================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('admin', 'professor', 'student');
  end if;

  if not exists (select 1 from pg_type where typname = 'lecture_status') then
    create type public.lecture_status as enum ('scheduled', 'cancelled');
  end if;

  if not exists (select 1 from pg_type where typname = 'assignment_status') then
    create type public.assignment_status as enum ('draft', 'published');
  end if;

  if not exists (select 1 from pg_type where typname = 'attendance_status') then
    create type public.attendance_status as enum ('present', 'absent');
  end if;
end $$;

-- ============================================================================
-- TABLES
-- ============================================================================

-- 1. Batches
create table if not exists public.batches (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  program text not null,
  start_year integer not null check (start_year >= 2000 and start_year <= 2100),
  end_year integer not null check (end_year >= start_year and end_year <= 2110),
  created_at timestamptz not null default now()
);

-- 2. Semesters
create table if not exists public.semesters (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.batches(id) on delete cascade,
  name text not null,
  academic_year text not null,
  created_at timestamptz not null default now(),
  constraint semesters_batch_name_unique unique (batch_id, name)
);

-- 3. Profiles (1-to-1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role public.user_role not null default 'student',
  batch_id uuid references public.batches(id) on delete set null,
  semester_id uuid references public.semesters(id) on delete set null,
  created_at timestamptz not null default now()
);

-- 4. Subjects
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  semester_id uuid not null references public.semesters(id) on delete cascade,
  name text not null,
  subject_code text not null unique,
  description text,
  created_at timestamptz not null default now()
);

-- 5. Classrooms
create table if not exists public.classrooms (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  capacity integer not null check (capacity > 0 and capacity <= 1000),
  created_at timestamptz not null default now()
);

-- 6. Enrollments (student <-> subject)
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint enrollments_student_subject_unique unique (student_id, subject_id)
);

-- 7. Subject Professors (professor <-> subject)
create table if not exists public.subject_professors (
  id uuid primary key default gen_random_uuid(),
  professor_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint subject_professors_unique unique (professor_id, subject_id)
);

-- 8. Lectures
create table if not exists public.lectures (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  professor_id uuid not null references public.profiles(id) on delete cascade,
  classroom_id uuid not null references public.classrooms(id) on delete restrict,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.lecture_status not null default 'scheduled',
  attendance_finalized boolean not null default false,
  created_at timestamptz not null default now(),
  constraint lectures_time_order_check check (ends_at > starts_at)
);

-- 9. Assignments
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  professor_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text,
  due_at timestamptz not null,
  max_marks numeric(6, 2) not null check (max_marks > 0),
  attachment_url text,
  status public.assignment_status not null default 'draft',
  created_at timestamptz not null default now()
);

-- 10. Submissions
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  file_url text not null,
  file_name text,
  submitted_at timestamptz not null default now(),
  marks numeric(6, 2) check (marks is null or marks >= 0),
  feedback text,
  evaluated_at timestamptz,
  constraint submissions_assignment_student_unique unique (assignment_id, student_id)
);

-- 11. Attendance
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  lecture_id uuid not null references public.lectures(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  status public.attendance_status not null,
  marked_at timestamptz not null default now(),
  constraint attendance_lecture_student_unique unique (lecture_id, student_id)
);

-- ============================================================================
-- INDEXES
-- ============================================================================
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_profiles_batch_semester on public.profiles(batch_id, semester_id);
create index if not exists idx_semesters_batch_id on public.semesters(batch_id);
create index if not exists idx_subjects_semester_id on public.subjects(semester_id);
create index if not exists idx_enrollments_student_id on public.enrollments(student_id);
create index if not exists idx_enrollments_subject_id on public.enrollments(subject_id);
create index if not exists idx_subject_professors_professor_id on public.subject_professors(professor_id);
create index if not exists idx_subject_professors_subject_id on public.subject_professors(subject_id);
create index if not exists idx_lectures_subject_id on public.lectures(subject_id);
create index if not exists idx_lectures_professor_time on public.lectures(professor_id, starts_at, ends_at);
create index if not exists idx_lectures_classroom_time on public.lectures(classroom_id, starts_at, ends_at);
create index if not exists idx_assignments_subject_id on public.assignments(subject_id);
create index if not exists idx_assignments_professor_id on public.assignments(professor_id);
create index if not exists idx_submissions_assignment_id on public.submissions(assignment_id);
create index if not exists idx_submissions_student_id on public.submissions(student_id);
create index if not exists idx_attendance_lecture_id on public.attendance(lecture_id);
create index if not exists idx_attendance_student_id on public.attendance(student_id);

-- ============================================================================
-- INTEGRITY & CONFLICT TRIGGERS
-- ============================================================================

-- Prevent non-admin users from altering their own role or other users' roles
create or replace function public.protect_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_role public.user_role;
begin
  -- Allow service_role / postgres migrations (when auth.uid() is null)
  if auth.uid() is null then
    return new;
  end if;

  if new.role is distinct from old.role then
    select role into caller_role from public.profiles where id = auth.uid();
    if caller_role is distinct from 'admin' then
      raise exception 'PERMISSION_DENIED: Only admins may change user roles.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_role_change on public.profiles;
create trigger trg_protect_profile_role_change
before update on public.profiles
for each row
execute function public.protect_profile_role_change();

-- Validate lecture scheduling rules & overlapping professor/classroom conflicts
create or replace function public.validate_lecture_scheduling()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  conflict_lecture record;
begin
  if new.ends_at <= new.starts_at then
    raise exception 'INVALID_TIME_RANGE: Lecture end time must be later than start time.';
  end if;

  -- Ensure professor is assigned to the subject
  if not exists (
    select 1
    from public.subject_professors sp
    where sp.professor_id = new.professor_id
      and sp.subject_id = new.subject_id
  ) then
    raise exception 'UNASSIGNED_SUBJECT: Professor is not assigned to the selected subject.';
  end if;

  -- Only check time overlaps when the lecture is scheduled
  if new.status = 'scheduled' then
    -- Serialize concurrent checks for the same professor and classroom
    perform pg_advisory_xact_lock(hashtext('prof:' || new.professor_id::text));
    perform pg_advisory_xact_lock(hashtext('room:' || new.classroom_id::text));

    select l.id, s.name as subject_name, l.starts_at, l.ends_at
    into conflict_lecture
    from public.lectures l
    join public.subjects s on s.id = l.subject_id
    where l.id is distinct from new.id
      and l.status = 'scheduled'
      and l.professor_id = new.professor_id
      and l.starts_at < new.ends_at
      and l.ends_at > new.starts_at
    limit 1;

    if found then
      raise exception 'PROFESSOR_CONFLICT: Professor already has a scheduled lecture (%) during this time window.', conflict_lecture.subject_name;
    end if;

    select l.id, c.name as classroom_name, s.name as subject_name, l.starts_at, l.ends_at
    into conflict_lecture
    from public.lectures l
    join public.classrooms c on c.id = l.classroom_id
    join public.subjects s on s.id = l.subject_id
    where l.id is distinct from new.id
      and l.status = 'scheduled'
      and l.classroom_id = new.classroom_id
      and l.starts_at < new.ends_at
      and l.ends_at > new.starts_at
    limit 1;

    if found then
      raise exception 'CLASSROOM_CONFLICT: Classroom % is already booked for % during this time window.', conflict_lecture.classroom_name, conflict_lecture.subject_name;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_lecture_scheduling on public.lectures;
create trigger trg_validate_lecture_scheduling
before insert or update on public.lectures
for each row
execute function public.validate_lecture_scheduling();

-- Validate submission marks against assignment max_marks
create or replace function public.validate_submission_marks()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  assignment_max numeric(6, 2);
begin
  if new.marks is not null then
    select max_marks into assignment_max
    from public.assignments
    where id = new.assignment_id;

    if assignment_max is null then
      raise exception 'ASSIGNMENT_NOT_FOUND: Referenced assignment does not exist.';
    end if;

    if new.marks < 0 or new.marks > assignment_max then
      raise exception 'INVALID_MARKS: Marks must be between 0 and %.', assignment_max;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_validate_submission_marks on public.submissions;
create trigger trg_validate_submission_marks
before insert or update on public.submissions
for each row
execute function public.validate_submission_marks();

-- Validate role compatibility for enrollments & subject_professors
create or replace function public.validate_enrollment_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles where id = new.student_id and role = 'student'
  ) then
    raise exception 'INVALID_STUDENT: Enrolled user must have student role.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validate_enrollment_role on public.enrollments;
create trigger trg_validate_enrollment_role
before insert or update on public.enrollments
for each row
execute function public.validate_enrollment_role();

create or replace function public.validate_subject_professor_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.profiles where id = new.professor_id and role = 'professor'
  ) then
    raise exception 'INVALID_PROFESSOR: Assigned user must have professor role.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_validate_subject_professor_role on public.subject_professors;
create trigger trg_validate_subject_professor_role
before insert or update on public.subject_professors
for each row
execute function public.validate_subject_professor_role();

-- Auto-create profile when a user is created in auth.users.
-- Never trust client-supplied raw_user_meta_data for role assignment;
-- only read raw_app_meta_data (which requires service_role) and otherwise default to 'student'.
create or replace function public.handle_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
  safe_role public.user_role;
  meta_name text;
begin
  requested_role := coalesce(new.raw_app_meta_data ->> 'role', 'student');
  if requested_role in ('admin', 'professor', 'student') then
    safe_role := requested_role::public.user_role;
  else
    safe_role := 'student';
  end if;

  meta_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'user@smartcollege.edu'), '@', 1)
  );

  insert into public.profiles (id, full_name, email, role)
  values (new.id, meta_name, coalesce(new.email, ''), safe_role)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_auth_user_created();

-- Prevent students from modifying marks/feedback/evaluated_at on their own submissions
create or replace function public.protect_submission_evaluation_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  caller_role public.user_role;
begin
  if auth.uid() is null then
    return new;
  end if;

  select role into caller_role from public.profiles where id = auth.uid();

  if caller_role = 'student' then
    if tg_op = 'INSERT' then
      new.marks := null;
      new.feedback := null;
      new.evaluated_at := null;
    elsif tg_op = 'UPDATE' then
      if old.evaluated_at is not null or old.marks is not null then
        raise exception 'SUBMISSION_LOCKED: Evaluated submissions cannot be replaced.';
      end if;
      new.marks := old.marks;
      new.feedback := old.feedback;
      new.evaluated_at := old.evaluated_at;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_submission_evaluation_fields on public.submissions;
create trigger trg_protect_submission_evaluation_fields
before insert or update on public.submissions
for each row
execute function public.protect_submission_evaluation_fields();
