-- For the Supabase SQL editor. Supports the original UUID sessions schema.
begin;
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null check (length(btrim(title)) between 1 and 120),
  category text not null check (length(btrim(category)) between 1 and 60),
  duration integer not null check (duration between 1 and 1440),
  status text not null default 'planned' check (status in ('planned','in_progress','completed')),
  description text not null default '',
  tags text[] not null default '{}',
  goals text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.sessions
  add column if not exists notes text not null default '',
  add column if not exists checked_goals text[] not null default '{}',
  add column if not exists remaining_seconds integer check (remaining_seconds >= 0),
  add column if not exists ends_at timestamptz,
  add column if not exists completed_at timestamptz;
create index if not exists sessions_by_owner on public.sessions(user_id, created_at desc, id);
create or replace function public.study_revision() returns trigger language plpgsql
set search_path = '' as $$
begin
  new.updated_at := greatest(clock_timestamp(), old.updated_at + interval '1 microsecond');
  return new;
end $$;
drop trigger if exists study_updated on public.sessions;
create trigger study_updated before update on public.sessions for each row execute function public.study_revision();
alter table public.sessions enable row level security;
revoke all on public.sessions from public, anon, authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
-- The restrictive policy also bounds any older permissive policies in the original project.
drop policy if exists study_owner_limit on public.sessions;
drop policy if exists study_owner_access on public.sessions;
create policy study_owner_limit on public.sessions as restrictive for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy study_owner_access on public.sessions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
commit;
