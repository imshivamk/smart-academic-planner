-- Smart Academics Planner: Row Level Security (RLS) Policies
-- Designed with SECURITY DEFINER helpers (fixed search_path) to prevent circular RLS dependencies.

-- ============================================================================
-- SECURITY DEFINER HELPER FUNCTIONS
-- ============================================================================

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_professor_of_subject(p_subject_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.subject_professors sp
    join public.profiles p on p.id = sp.professor_id
    where sp.subject_id = p_subject_id
      and sp.professor_id = auth.uid()
      and p.role = 'professor'
  );
$$;

create or replace function public.is_student_enrolled(p_subject_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.enrollments e
    join public.profiles p on p.id = e.student_id
    where e.subject_id = p_subject_id
      and e.student_id = auth.uid()
      and p.role = 'student'
  );
$$;

create or replace function public.is_professor_of_lecture(p_lecture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.lectures l
    join public.subject_professors sp
      on sp.subject_id = l.subject_id and sp.professor_id = l.professor_id
    where l.id = p_lecture_id
      and l.professor_id = auth.uid()
  );
$$;

create or replace function public.is_professor_of_assignment(p_assignment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.assignments a
    join public.subject_professors sp
      on sp.subject_id = a.subject_id and sp.professor_id = a.professor_id
    where a.id = p_assignment_id
      and a.professor_id = auth.uid()
  );
$$;

create or replace function public.is_student_enrolled_in_assignment(p_assignment_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.assignments a
    join public.enrollments e on e.subject_id = a.subject_id
    where a.id = p_assignment_id
      and a.status = 'published'
      and e.student_id = auth.uid()
  );
$$;

create or replace function public.can_view_profile(p_target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    auth.uid() = p_target_id
    or public.is_admin()
    or (
      -- Professor can view students enrolled in their subjects
      public.current_user_role() = 'professor'
      and exists (
        select 1
        from public.subject_professors sp
        join public.enrollments e on e.subject_id = sp.subject_id
        where sp.professor_id = auth.uid()
          and e.student_id = p_target_id
      )
    )
    or (
      -- Student can view professors assigned to their enrolled subjects
      public.current_user_role() = 'student'
      and exists (
        select 1
        from public.enrollments e
        join public.subject_professors sp on sp.subject_id = e.subject_id
        where e.student_id = auth.uid()
          and sp.professor_id = p_target_id
      )
    );
$$;

-- Restrict helper execution strictly to authenticated/service roles
revoke all on function public.current_user_role() from public;
revoke all on function public.is_admin() from public;
revoke all on function public.is_professor_of_subject(uuid) from public;
revoke all on function public.is_student_enrolled(uuid) from public;
revoke all on function public.is_professor_of_lecture(uuid) from public;
revoke all on function public.is_professor_of_assignment(uuid) from public;
revoke all on function public.is_student_enrolled_in_assignment(uuid) from public;
revoke all on function public.can_view_profile(uuid) from public;

grant execute on function public.current_user_role() to authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;
grant execute on function public.is_professor_of_subject(uuid) to authenticated, service_role;
grant execute on function public.is_student_enrolled(uuid) to authenticated, service_role;
grant execute on function public.is_professor_of_lecture(uuid) to authenticated, service_role;
grant execute on function public.is_professor_of_assignment(uuid) to authenticated, service_role;
grant execute on function public.is_student_enrolled_in_assignment(uuid) to authenticated, service_role;
grant execute on function public.can_view_profile(uuid) to authenticated, service_role;

-- ============================================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.batches enable row level security;
alter table public.semesters enable row level security;
alter table public.subjects enable row level security;
alter table public.classrooms enable row level security;
alter table public.enrollments enable row level security;
alter table public.subject_professors enable row level security;
alter table public.lectures enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.attendance enable row level security;

-- ============================================================================
-- POLICIES: PROFILES
-- ============================================================================
drop policy if exists "profiles_select_authorized" on public.profiles;
create policy "profiles_select_authorized"
on public.profiles for select
to authenticated
using (public.can_view_profile(id));

drop policy if exists "profiles_insert_admin" on public.profiles;
create policy "profiles_insert_admin"
on public.profiles for insert
to authenticated
with check (public.is_admin());

drop policy if exists "profiles_update_self_or_admin" on public.profiles;
create policy "profiles_update_self_or_admin"
on public.profiles for update
to authenticated
using (auth.uid() = id or public.is_admin())
with check (
  public.is_admin()
  or (auth.uid() = id and role = public.current_user_role())
);

drop policy if exists "profiles_delete_admin" on public.profiles;
create policy "profiles_delete_admin"
on public.profiles for delete
to authenticated
using (public.is_admin());

-- ============================================================================
-- POLICIES: BATCHES
-- ============================================================================
drop policy if exists "batches_select_authenticated" on public.batches;
create policy "batches_select_authenticated"
on public.batches for select
to authenticated
using (true);

drop policy if exists "batches_insert_admin" on public.batches;
create policy "batches_insert_admin"
on public.batches for insert
to authenticated
with check (public.is_admin());

drop policy if exists "batches_update_admin" on public.batches;
create policy "batches_update_admin"
on public.batches for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "batches_delete_admin" on public.batches;
create policy "batches_delete_admin"
on public.batches for delete
to authenticated
using (public.is_admin());

-- ============================================================================
-- POLICIES: SEMESTERS
-- ============================================================================
drop policy if exists "semesters_select_authenticated" on public.semesters;
create policy "semesters_select_authenticated"
on public.semesters for select
to authenticated
using (true);

drop policy if exists "semesters_insert_admin" on public.semesters;
create policy "semesters_insert_admin"
on public.semesters for insert
to authenticated
with check (public.is_admin());

drop policy if exists "semesters_update_admin" on public.semesters;
create policy "semesters_update_admin"
on public.semesters for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "semesters_delete_admin" on public.semesters;
create policy "semesters_delete_admin"
on public.semesters for delete
to authenticated
using (public.is_admin());

-- ============================================================================
-- POLICIES: SUBJECTS
-- ============================================================================
drop policy if exists "subjects_select_authorized" on public.subjects;
create policy "subjects_select_authorized"
on public.subjects for select
to authenticated
using (
  public.is_admin()
  or public.is_professor_of_subject(id)
  or public.is_student_enrolled(id)
);

drop policy if exists "subjects_insert_admin" on public.subjects;
create policy "subjects_insert_admin"
on public.subjects for insert
to authenticated
with check (public.is_admin());

drop policy if exists "subjects_update_admin" on public.subjects;
create policy "subjects_update_admin"
on public.subjects for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "subjects_delete_admin" on public.subjects;
create policy "subjects_delete_admin"
on public.subjects for delete
to authenticated
using (public.is_admin());

-- ============================================================================
-- POLICIES: CLASSROOMS
-- ============================================================================
drop policy if exists "classrooms_select_authenticated" on public.classrooms;
create policy "classrooms_select_authenticated"
on public.classrooms for select
to authenticated
using (true);

drop policy if exists "classrooms_insert_admin" on public.classrooms;
create policy "classrooms_insert_admin"
on public.classrooms for insert
to authenticated
with check (public.is_admin());

drop policy if exists "classrooms_update_admin" on public.classrooms;
create policy "classrooms_update_admin"
on public.classrooms for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "classrooms_delete_admin" on public.classrooms;
create policy "classrooms_delete_admin"
on public.classrooms for delete
to authenticated
using (public.is_admin());

-- ============================================================================
-- POLICIES: ENROLLMENTS
-- ============================================================================
drop policy if exists "enrollments_select_authorized" on public.enrollments;
create policy "enrollments_select_authorized"
on public.enrollments for select
to authenticated
using (
  public.is_admin()
  or student_id = auth.uid()
  or public.is_professor_of_subject(subject_id)
);

drop policy if exists "enrollments_insert_admin" on public.enrollments;
create policy "enrollments_insert_admin"
on public.enrollments for insert
to authenticated
with check (public.is_admin());

drop policy if exists "enrollments_update_admin" on public.enrollments;
create policy "enrollments_update_admin"
on public.enrollments for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "enrollments_delete_admin" on public.enrollments;
create policy "enrollments_delete_admin"
on public.enrollments for delete
to authenticated
using (public.is_admin());

-- ============================================================================
-- POLICIES: SUBJECT PROFESSORS
-- ============================================================================
drop policy if exists "subject_professors_select_authorized" on public.subject_professors;
create policy "subject_professors_select_authorized"
on public.subject_professors for select
to authenticated
using (
  public.is_admin()
  or professor_id = auth.uid()
  or public.is_student_enrolled(subject_id)
);

drop policy if exists "subject_professors_insert_admin" on public.subject_professors;
create policy "subject_professors_insert_admin"
on public.subject_professors for insert
to authenticated
with check (public.is_admin());

drop policy if exists "subject_professors_update_admin" on public.subject_professors;
create policy "subject_professors_update_admin"
on public.subject_professors for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "subject_professors_delete_admin" on public.subject_professors;
create policy "subject_professors_delete_admin"
on public.subject_professors for delete
to authenticated
using (public.is_admin());

-- ============================================================================
-- POLICIES: LECTURES
-- ============================================================================
drop policy if exists "lectures_select_authorized" on public.lectures;
create policy "lectures_select_authorized"
on public.lectures for select
to authenticated
using (
  public.is_admin()
  or (professor_id = auth.uid() and public.is_professor_of_subject(subject_id))
  or public.is_student_enrolled(subject_id)
);

drop policy if exists "lectures_insert_authorized" on public.lectures;
create policy "lectures_insert_authorized"
on public.lectures for insert
to authenticated
with check (
  public.is_admin()
  or (
    public.current_user_role() = 'professor'
    and professor_id = auth.uid()
    and public.is_professor_of_subject(subject_id)
  )
);

drop policy if exists "lectures_update_authorized" on public.lectures;
create policy "lectures_update_authorized"
on public.lectures for update
to authenticated
using (
  public.is_admin()
  or (
    public.current_user_role() = 'professor'
    and professor_id = auth.uid()
    and public.is_professor_of_subject(subject_id)
  )
)
with check (
  public.is_admin()
  or (
    public.current_user_role() = 'professor'
    and professor_id = auth.uid()
    and public.is_professor_of_subject(subject_id)
  )
);

drop policy if exists "lectures_delete_authorized" on public.lectures;
create policy "lectures_delete_authorized"
on public.lectures for delete
to authenticated
using (
  public.is_admin()
  or (public.current_user_role() = 'professor' and professor_id = auth.uid())
);

-- ============================================================================
-- POLICIES: ASSIGNMENTS
-- ============================================================================
drop policy if exists "assignments_select_authorized" on public.assignments;
create policy "assignments_select_authorized"
on public.assignments for select
to authenticated
using (
  public.is_admin()
  or (professor_id = auth.uid() and public.is_professor_of_subject(subject_id))
  or (status = 'published' and public.is_student_enrolled(subject_id))
);

drop policy if exists "assignments_insert_authorized" on public.assignments;
create policy "assignments_insert_authorized"
on public.assignments for insert
to authenticated
with check (
  public.is_admin()
  or (
    public.current_user_role() = 'professor'
    and professor_id = auth.uid()
    and public.is_professor_of_subject(subject_id)
  )
);

drop policy if exists "assignments_update_authorized" on public.assignments;
create policy "assignments_update_authorized"
on public.assignments for update
to authenticated
using (
  public.is_admin()
  or (
    public.current_user_role() = 'professor'
    and professor_id = auth.uid()
    and public.is_professor_of_subject(subject_id)
  )
)
with check (
  public.is_admin()
  or (
    public.current_user_role() = 'professor'
    and professor_id = auth.uid()
    and public.is_professor_of_subject(subject_id)
  )
);

drop policy if exists "assignments_delete_authorized" on public.assignments;
create policy "assignments_delete_authorized"
on public.assignments for delete
to authenticated
using (
  public.is_admin()
  or (public.current_user_role() = 'professor' and professor_id = auth.uid())
);

-- ============================================================================
-- POLICIES: SUBMISSIONS
-- ============================================================================
drop policy if exists "submissions_select_authorized" on public.submissions;
create policy "submissions_select_authorized"
on public.submissions for select
to authenticated
using (
  public.is_admin()
  or student_id = auth.uid()
  or public.is_professor_of_assignment(assignment_id)
);

drop policy if exists "submissions_insert_student" on public.submissions;
create policy "submissions_insert_student"
on public.submissions for insert
to authenticated
with check (
  student_id = auth.uid()
  and public.current_user_role() = 'student'
  and public.is_student_enrolled_in_assignment(assignment_id)
  and exists (
    select 1 from public.assignments a
    where a.id = assignment_id
      and a.status = 'published'
      and a.due_at >= now()
  )
);

drop policy if exists "submissions_update_authorized" on public.submissions;
create policy "submissions_update_authorized"
on public.submissions for update
to authenticated
using (
  public.is_admin()
  or public.is_professor_of_assignment(assignment_id)
  or (
    student_id = auth.uid()
    and public.current_user_role() = 'student'
    and public.is_student_enrolled_in_assignment(assignment_id)
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id
        and a.status = 'published'
        and a.due_at >= now()
    )
  )
)
with check (
  public.is_admin()
  or public.is_professor_of_assignment(assignment_id)
  or (
    student_id = auth.uid()
    and public.current_user_role() = 'student'
    and public.is_student_enrolled_in_assignment(assignment_id)
    and exists (
      select 1 from public.assignments a
      where a.id = assignment_id
        and a.status = 'published'
        and a.due_at >= now()
    )
  )
);

drop policy if exists "submissions_delete_admin" on public.submissions;
create policy "submissions_delete_admin"
on public.submissions for delete
to authenticated
using (public.is_admin());

-- ============================================================================
-- POLICIES: ATTENDANCE
-- ============================================================================
drop policy if exists "attendance_select_authorized" on public.attendance;
create policy "attendance_select_authorized"
on public.attendance for select
to authenticated
using (
  public.is_admin()
  or student_id = auth.uid()
  or public.is_professor_of_lecture(lecture_id)
);

drop policy if exists "attendance_insert_authorized" on public.attendance;
create policy "attendance_insert_authorized"
on public.attendance for insert
to authenticated
with check (
  public.is_admin()
  or public.is_professor_of_lecture(lecture_id)
);

drop policy if exists "attendance_update_authorized" on public.attendance;
create policy "attendance_update_authorized"
on public.attendance for update
to authenticated
using (
  public.is_admin()
  or public.is_professor_of_lecture(lecture_id)
)
with check (
  public.is_admin()
  or public.is_professor_of_lecture(lecture_id)
);

drop policy if exists "attendance_delete_authorized" on public.attendance;
create policy "attendance_delete_authorized"
on public.attendance for delete
to authenticated
using (
  public.is_admin()
  or public.is_professor_of_lecture(lecture_id)
);
