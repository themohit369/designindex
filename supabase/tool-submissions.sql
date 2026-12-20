-- DesignIndex tool submissions.
-- Run this once in Supabase: project hobhysdsganczkktseyy -> SQL Editor -> paste -> Run.
-- Safe to re-run: table/index use "if not exists", policies are dropped first.
--
-- Flow: the public Submit form posts to /api/submissions, which inserts
-- here as the anon role with status 'pending'. Only the admin email can
-- read, approve/reject (update) or delete rows, from the dashboard
-- Submissions tab. Nobody else can read submissions.

create extension if not exists pgcrypto;

create table if not exists public.tool_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  url text not null check (char_length(url) between 4 and 500),
  category text not null check (char_length(category) between 1 and 80),
  pricing text not null check (pricing in ('Free', 'Freemium', 'Paid', 'Open Source')),
  tagline text not null check (char_length(tagline) between 10 and 140),
  description text check (description is null or char_length(description) <= 1000),
  submitter_email text check (submitter_email is null or char_length(submitter_email) <= 200),
  tags text check (tags is null or char_length(tags) <= 200),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists tool_submissions_status_created_idx
  on public.tool_submissions (status, created_at desc);

alter table public.tool_submissions enable row level security;

-- Grants: RLS still decides row by row; these just open the door.
revoke all on public.tool_submissions from anon, authenticated;
grant insert on public.tool_submissions to anon;
grant select, update, delete on public.tool_submissions to authenticated;

-- Public form: insert only, and only ever as pending.
drop policy if exists "anon can submit pending tools" on public.tool_submissions;
create policy "anon can submit pending tools"
  on public.tool_submissions
  for insert
  to anon
  with check (status = 'pending' and reviewed_at is null);

-- Admin only: read the queue.
drop policy if exists "admin can read submissions" on public.tool_submissions;
create policy "admin can read submissions"
  on public.tool_submissions
  for select
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'mohitp846@gmail.com');

-- Admin only: approve / reject.
drop policy if exists "admin can review submissions" on public.tool_submissions;
create policy "admin can review submissions"
  on public.tool_submissions
  for update
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'mohitp846@gmail.com')
  with check (lower(coalesce(auth.jwt() ->> 'email', '')) = 'mohitp846@gmail.com');

-- Admin only: delete spam.
drop policy if exists "admin can delete submissions" on public.tool_submissions;
create policy "admin can delete submissions"
  on public.tool_submissions
  for delete
  to authenticated
  using (lower(coalesce(auth.jwt() ->> 'email', '')) = 'mohitp846@gmail.com');
