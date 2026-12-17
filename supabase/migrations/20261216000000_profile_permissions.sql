-- Apply after profiles_and_drafts. Enable email registration for the course instance in Auth settings.
-- Allow changes to display names through Auth metadata only. Never trust role fields from user metadata.
begin;
revoke all on public.profiles, public.drafts from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.drafts to authenticated;
drop policy if exists profiles_update_own on public.profiles;

create or replace function public.sync_profile_identity()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, ''), '@', 1)))
  on conflict (id) do update set email = excluded.email, display_name = excluded.display_name;
  return new;
end $$;
revoke execute on function public.sync_profile_identity() from public, anon, authenticated;
drop trigger if exists on_profile_identity_changed on auth.users;
create trigger on_profile_identity_changed after update of raw_user_meta_data, email on auth.users
  for each row execute function public.sync_profile_identity();
commit;
