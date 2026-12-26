create table if not exists public.risk_assessments (
  id uuid primary key default gen_random_uuid(),
  assessment_no text,
  title text,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.risk_assessments enable row level security;

-- any signed-in user can read, add, edit and delete
create policy "signed in users manage risk assessments"
  on public.risk_assessments for all to authenticated
  using (true) with check (true);
