-- Replace the owner UUID through a trusted SQL session after provisioning Auth.
create table public.recue_owner (id uuid primary key references auth.users(id) on delete cascade);
alter table public.recue_owner enable row level security;
revoke all on public.recue_owner from anon, authenticated;
create function public.is_recue_owner() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.recue_owner where id = auth.uid());
$$;
revoke all on function public.is_recue_owner() from public;
grant execute on function public.is_recue_owner() to authenticated;
create table public.videos (
  id text primary key,
  draft jsonb not null,
  published jsonb,
  updated_at timestamptz not null default now()
);
alter table public.videos enable row level security;
revoke all on public.videos from anon, authenticated;
grant select (id, published) on public.videos to authenticated;
grant select, insert, update on public.videos to service_role;
create policy "owner reads published videos" on public.videos for select to authenticated using (public.is_recue_owner() and published is not null);
create table public.progress (
  owner_id uuid not null references auth.users(id) on delete cascade,
  video_id text not null references public.videos(id),
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (owner_id, video_id)
);
alter table public.progress enable row level security;
revoke all on public.progress from anon;
grant select, insert, update, delete on public.progress to authenticated;
create policy "owner manages own progress" on public.progress for all to authenticated
using (public.is_recue_owner() and owner_id = auth.uid())
with check (public.is_recue_owner() and owner_id = auth.uid());
