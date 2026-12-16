-- Metro Meet reports. Anonymous clients can only insert.
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  reporter_vid text not null,
  reported_vid text,
  room_code text,
  reason text not null
);

create index if not exists reports_reported_vid_idx on public.reports (reported_vid);

alter table public.reports enable row level security;

drop policy if exists "anon can insert reports" on public.reports;
create policy "anon can insert reports"
  on public.reports
  for insert
  to anon
  with check (true);

-- No select/update/delete policies: the table cannot be read from the client.

-- True when a visitor has reports from at least 2 distinct reporters.
create or replace function public.is_blocked(vid text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select count(distinct reporter_vid) >= 2
  from public.reports
  where reported_vid = vid;
$$;

revoke all on function public.is_blocked(text) from public;
grant execute on function public.is_blocked(text) to anon, authenticated;
