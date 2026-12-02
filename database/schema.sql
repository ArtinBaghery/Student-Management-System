-- CampusDesk / CMPE214: execute in Supabase SQL Editor.
-- Run on a NEW Supabase project. No real student data is provided.
-- User identities are managed by Supabase Auth; students are not provisioned with passwords in SQL.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default 'Student',
  department text not null default 'Unassigned',
  academic_year integer not null default 1 check (academic_year between 1 and 8),
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title text not null,
  instructor text not null,
  credits integer not null check (credits between 1 and 15),
  day text not null check (day in ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
  time time not null,
  room text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  grade integer check (grade between 0 and 100),
  created_at timestamptz not null default now(),
  unique (student_id,course_id)
);

create index if not exists enrollments_student_idx on public.enrollments(student_id);
create index if not exists enrollments_course_idx on public.enrollments(course_id);

-- Set search_path explicitly. Function owner (postgres) bypasses RLS to avoid recursive policy evaluation.
create or replace function public.is_campus_admin()
returns boolean language sql stable security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.profiles where id=auth.uid() and role='admin')
$$;
revoke all on function public.is_campus_admin() from public;
grant execute on function public.is_campus_admin() to authenticated;

-- Every new Auth account receives a STUDENT profile. Signup metadata cannot choose admin role.
create or replace function public.create_campus_profile()
returns trigger language plpgsql security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles(id,email,full_name,department,academic_year,role)
  values (
    new.id,
    coalesce(new.email,''),
    left(coalesce(nullif(new.raw_user_meta_data->>'full_name',''),'Student'),120),
    'Unassigned',
    1,
    'student'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists campus_auth_user_created on auth.users;
create trigger campus_auth_user_created after insert on auth.users
for each row execute function public.create_campus_profile();

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;

drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_campus_admin()));

drop policy if exists "profiles_admin_update" on public.profiles;
create policy "profiles_admin_update" on public.profiles for update to authenticated
using ((select public.is_campus_admin()))
with check ((select public.is_campus_admin()));

-- Profile INSERT is handled only by trusted Auth trigger. Role promotion requires SQL editor/backend admin.
drop policy if exists "courses_read" on public.courses;
create policy "courses_read" on public.courses for select to authenticated
using (true);
drop policy if exists "courses_admin_insert" on public.courses;
create policy "courses_admin_insert" on public.courses for insert to authenticated
with check ((select public.is_campus_admin()));
drop policy if exists "courses_admin_update" on public.courses;
create policy "courses_admin_update" on public.courses for update to authenticated
using ((select public.is_campus_admin())) with check ((select public.is_campus_admin()));
drop policy if exists "courses_admin_delete" on public.courses;
create policy "courses_admin_delete" on public.courses for delete to authenticated
using ((select public.is_campus_admin()));

drop policy if exists "enrollments_read" on public.enrollments;
create policy "enrollments_read" on public.enrollments for select to authenticated
using (student_id = (select auth.uid()) or (select public.is_campus_admin()));
drop policy if exists "enrollments_admin_insert" on public.enrollments;
create policy "enrollments_admin_insert" on public.enrollments for insert to authenticated
with check ((select public.is_campus_admin()));
drop policy if exists "enrollments_admin_update" on public.enrollments;
create policy "enrollments_admin_update" on public.enrollments for update to authenticated
using ((select public.is_campus_admin())) with check ((select public.is_campus_admin()));
drop policy if exists "enrollments_admin_delete" on public.enrollments;
create policy "enrollments_admin_delete" on public.enrollments for delete to authenticated
using ((select public.is_campus_admin()));

-- OPTIONAL after first legitimate student signup and manual identity verification:
-- update public.profiles set role='admin' where id='AUTH_USER_UUID_HERE';
-- NEVER publish actual student identifiers, passwords, production personal records or service_role keys.
