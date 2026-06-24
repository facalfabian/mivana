-- ============================================================================
-- v2: Wachstumsmessungen, erweiterte Baby-Stammdaten, Migration weight_entries
-- ============================================================================

-- Neue Enums
create type public.sex_at_birth as enum ('female', 'male', 'intersex', 'unspecified');
create type public.measurement_context as enum (
  'birth', 'home', 'pediatrician', 'midwife', 'hospital', 'other'
);

-- babies erweitern
alter table public.babies
  add column if not exists sex_at_birth public.sex_at_birth not null default 'unspecified',
  add column if not exists gestational_age_weeks integer
    check (gestational_age_weeks is null or gestational_age_weeks between 20 and 45),
  add column if not exists gestational_age_days integer
    check (gestational_age_days is null or gestational_age_days between 0 and 6),
  add column if not exists estimated_due_date date;

-- growth_measurements (ersetzt weight_entries)
create table public.growth_measurements (
  id uuid primary key default gen_random_uuid(),
  baby_id uuid not null references public.babies (id) on delete cascade,
  measured_on date not null,
  weight_grams integer check (weight_grams is null or weight_grams > 0),
  length_millimeters integer check (length_millimeters is null or length_millimeters > 0),
  head_circumference_millimeters integer
    check (head_circumference_millimeters is null or head_circumference_millimeters > 0),
  measurement_context public.measurement_context not null default 'home',
  note text check (note is null or char_length(note) <= 1000),
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint growth_at_least_one_value check (
    weight_grams is not null
    or length_millimeters is not null
    or head_circumference_millimeters is not null
  )
);

create index idx_growth_baby_date on public.growth_measurements (baby_id, measured_on desc);

-- Pro Baby höchstens ein Geburtseintrag
create unique index idx_growth_birth_unique on public.growth_measurements (baby_id)
  where measurement_context = 'birth';

create trigger trg_growth_updated_at
  before update on public.growth_measurements
  for each row execute function app.set_updated_at();

-- Bestehende Gewichtsdaten übernehmen (Datum aus UTC, ohne Uhrzeit)
insert into public.growth_measurements (
  baby_id,
  measured_on,
  weight_grams,
  measurement_context,
  note,
  created_by,
  created_at,
  updated_at
)
select
  baby_id,
  (measured_at at time zone 'UTC')::date,
  weight_grams,
  'home'::public.measurement_context,
  note,
  created_by,
  created_at,
  updated_at
from public.weight_entries
on conflict do nothing;

-- Alte Tabelle entfernen
drop policy if exists weight_select_member on public.weight_entries;
drop policy if exists weight_insert_writer on public.weight_entries;
drop policy if exists weight_update_writer on public.weight_entries;
drop policy if exists weight_delete_writer on public.weight_entries;
drop table if exists public.weight_entries;

-- RLS für growth_measurements
alter table public.growth_measurements enable row level security;

create policy growth_select_member on public.growth_measurements
  for select using (app.is_household_member(app.baby_household(baby_id)));

create policy growth_insert_writer on public.growth_measurements
  for insert with check (
    app.can_write_household(app.baby_household(baby_id)) and created_by = auth.uid()
  );

create policy growth_update_writer on public.growth_measurements
  for update using (app.can_write_household(app.baby_household(baby_id)))
  with check (app.can_write_household(app.baby_household(baby_id)));

create policy growth_delete_writer on public.growth_measurements
  for delete using (app.can_write_household(app.baby_household(baby_id)));
