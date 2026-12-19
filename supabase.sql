-- Run once in Supabase SQL Editor. Use a Free project.
create table if not exists public.scenarios (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  workload jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists scenarios_recent on public.scenarios(created_at desc);
alter table public.scenarios enable row level security;
-- No browser-direct policies are granted: only the backend service-role can access this table.
revoke all on public.scenarios from anon, authenticated;
grant select, insert, delete on public.scenarios to service_role;
