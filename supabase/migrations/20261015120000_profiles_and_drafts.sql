-- A profile is created for each new Auth user. Configure email signup in Supabase Auth.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  display_name text not null default '',
  role text not null default 'lawyer' check (role in ('admin', 'lawyer')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(coalesce(new.email, ''), '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Drafts: the browser's draft records, owned by the signed-in user. `data` is the full Draft JSON the wizard uses.
create table public.drafts (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  id text not null,
  title text not null default '',
  case_type_id text not null default '',
  status text not null default 'draft',
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index drafts_user_updated_at on public.drafts (user_id, updated_at desc);
alter table public.drafts enable row level security;
create policy "drafts_select_own" on public.drafts for select to authenticated using ((select auth.uid()) = user_id);
create policy "drafts_insert_own" on public.drafts for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "drafts_update_own" on public.drafts for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "drafts_delete_own" on public.drafts for delete to authenticated using ((select auth.uid()) = user_id);
