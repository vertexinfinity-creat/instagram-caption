create table if not exists public.user_usage (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  usage_count integer not null default 0 check (usage_count >= 0)
);

alter table public.user_usage enable row level security;

revoke all on table public.user_usage from anon, authenticated;
grant select on table public.user_usage to authenticated;

drop policy if exists "Users can read their own usage" on public.user_usage;
create policy "Users can read their own usage"
  on public.user_usage
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create or replace function public.handle_new_user_usage()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_usage (user_id, email)
  values (new.id, new.email)
  on conflict (user_id) do update
    set email = excluded.email;
  return new;
end;
$$;

revoke all on function public.handle_new_user_usage() from public, anon, authenticated;

drop trigger if exists on_auth_user_updated_user_usage on auth.users;
create trigger on_auth_user_updated_user_usage
  after insert or update on auth.users
  for each row
  execute function public.handle_new_user_usage();

insert into public.user_usage (user_id, email)
select id, email
from auth.users
on conflict (user_id) do update
  set email = excluded.email;

create or replace function public.increment_caption_usage_if_available()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated_usage integer;
begin
  update public.user_usage
  set usage_count = usage_count + 1
  where user_id = (select auth.uid())
    and usage_count < 15
  returning usage_count into updated_usage;

  return updated_usage;
end;
$$;

revoke all on function public.increment_caption_usage_if_available()
  from public, anon, authenticated;
grant execute on function public.increment_caption_usage_if_available()
  to authenticated;
