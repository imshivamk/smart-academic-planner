-- Restrict lecture scheduling (INSERT, schedule UPDATEs, and DELETE) to admins only.
-- Professors retain permission to finalize attendance (`attendance_finalized`) on their own lectures.

drop policy if exists "lectures_insert_authorized" on public.lectures;
create policy "lectures_insert_authorized"
on public.lectures for insert
to authenticated
with check (public.is_admin());

drop policy if exists "lectures_delete_authorized" on public.lectures;
create policy "lectures_delete_authorized"
on public.lectures for delete
to authenticated
using (public.is_admin());

create or replace function public.protect_lecture_schedule_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.role() = 'service_role' or public.is_admin() then
    return new;
  end if;

  if new.subject_id is distinct from old.subject_id
     or new.professor_id is distinct from old.professor_id
     or new.classroom_id is distinct from old.classroom_id
     or new.starts_at is distinct from old.starts_at
     or new.ends_at is distinct from old.ends_at
     or new.description is distinct from old.description
     or new.status is distinct from old.status then
    raise exception 'Only administrators can modify lecture schedules.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_lecture_schedule_fields on public.lectures;
create trigger trg_protect_lecture_schedule_fields
before update on public.lectures
for each row
execute function public.protect_lecture_schedule_fields();
