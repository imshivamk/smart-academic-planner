-- Smart Academics Planner: Demo Seed Data for Smart College
-- NOTE: Do NOT insert fake auth.users rows directly in SQL.
-- Create real Supabase Auth users via the Supabase Dashboard / Admin Bootstrap / Admin Settings Demo Seeder,
-- then associate their profiles or use the built-in "Seed Smart College Demo Data" button in Admin -> Settings.

-- 1. Batch: MCA 2025-2027
insert into public.batches (name, program, start_year, end_year)
values ('MCA 2025–2027', 'Master of Computer Applications', 2025, 2027)
on conflict (name) do nothing;

-- 2. Semesters: Semester 1 & Semester 2
with target_batch as (
  select id from public.batches where name = 'MCA 2025–2027' limit 1
)
insert into public.semesters (batch_id, name, academic_year)
select target_batch.id, s.name, s.academic_year
from target_batch
cross join (
  values
    ('Semester 1', '2025–2026'),
    ('Semester 2', '2026–2027')
) as s(name, academic_year)
on conflict (batch_id, name) do nothing;

-- 3. Subjects for Semester 1
with sem1 as (
  select sem.id
  from public.semesters sem
  join public.batches b on b.id = sem.batch_id
  where b.name = 'MCA 2025–2027' and sem.name = 'Semester 1'
  limit 1
)
insert into public.subjects (semester_id, name, subject_code, description)
select sem1.id, subj.name, subj.subject_code, subj.description
from sem1
cross join (
  values
    ('Database Management Systems', 'MCA101', 'Relational database design, SQL, indexing, transactions, and concurrency control.'),
    ('Data Structures', 'MCA102', 'Linear and non-linear data structures, trees, graphs, hashing, and algorithmic complexity.'),
    ('Operating Systems', 'MCA103', 'Process scheduling, deadlocks, virtual memory, file systems, and concurrency.'),
    ('Software Engineering', 'MCA104', 'Software lifecycle models, requirements engineering, architecture, and quality assurance.')
) as subj(name, subject_code, description)
on conflict (subject_code) do nothing;

-- 4. Classrooms
insert into public.classrooms (name, capacity)
values
  ('Lab 1', 45),
  ('Room 101', 60),
  ('Room 102', 60)
on conflict (name) do nothing;
