-- Teaching Feedback & Testimonials
-- Run in the Supabase SQL editor, or with the Supabase CLI, before setting
-- SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on Vercel.

create extension if not exists pgcrypto;

create table if not exists public.teaching_courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  institution text not null default '',
  term text not null default '',
  intro text not null default '',
  status text not null default 'active' check (status in ('active', 'archived')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teaching_feedback (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.teaching_courses(id) on delete set null,
  course_slug text not null,
  course_name text not null,
  name text not null,
  email text not null,
  phone text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  linkedin_url text not null default '',
  website_permission boolean not null default false,
  picture_path text not null default '',
  picture_mime text not null default '',
  picture_name text not null default '',
  video_path text not null default '',
  video_mime text not null default '',
  video_name text not null default '',
  approval_status text not null default 'pending' check (approval_status in ('pending', 'approved', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists teaching_feedback_course_idx on public.teaching_feedback (course_slug, approval_status, created_at desc);
create index if not exists teaching_courses_status_idx on public.teaching_courses (status, is_default);

insert into public.teaching_courses (slug, name, institution, term, intro, status, is_default)
values (
  'nift-delhi-evening-class',
  'NIFT Delhi — Evening Class',
  'NIFT Delhi',
  'Evening Class',
  'Thank you for spending this evening class with me. Your notes help me teach the next session more clearly.',
  'active',
  true
)
on conflict (slug) do nothing;

alter table public.teaching_courses enable row level security;
alter table public.teaching_feedback enable row level security;

-- No anon/authenticated policies. The portfolio talks to these tables only
-- through Vercel serverless functions using the service role key.

insert into storage.buckets (id, name, public)
values ('teaching-feedback', 'teaching-feedback', false)
on conflict (id) do nothing;
