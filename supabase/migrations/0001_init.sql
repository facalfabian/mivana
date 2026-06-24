-- ============================================================================
-- Baby Food – Initiales Schema
-- Enums, Tabellen, Indizes, Trigger. RLS folgt in 0002_rls.sql.
-- ============================================================================

create schema if not exists app;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.household_role as enum ('owner', 'caregiver', 'viewer');
create type public.invitation_status as enum ('pending', 'accepted', 'revoked', 'expired');
create type public.feed_type as enum ('breast_milk', 'formula', 'mixed', 'other');
create type public.schedule_mode as enum ('interval', 'fixed_times', 'manual');
create type public.schedule_anchor as enum ('last_feeding', 'planned_time');
create type public.manual_plan_status as enum ('planned', 'completed', 'skipped', 'cancelled');
create type public.device_platform as enum ('web', 'ios', 'android');
create type public.notification_job_status as enum ('pending', 'processing', 'sent', 'cancelled', 'failed');
create type public.billing_provider as enum ('stripe', 'apple', 'google', 'revenuecat');
create type public.billing_status as enum ('active', 'trialing', 'past_due', 'cancelled', 'expired');

-- ---------------------------------------------------------------------------
-- Hilfsfunktion: updated_at-Trigger
-- ---------------------------------------------------------------------------
create or replace function app.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles (1:1 zu auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  locale text not null default 'de',
  onboarding_completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function app.set_updated_at();

-- Profil automatisch bei neuem Auth-User anlegen
create or replace function app.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, new.raw_user_meta_data ->> 'display_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger trg_on_auth_user_created
  after insert on auth.users
  for each row execute function app.handle_new_user();

-- ---------------------------------------------------------------------------
-- households
-- ---------------------------------------------------------------------------
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_households_updated_at
  before update on public.households
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------------
-- household_members
-- ---------------------------------------------------------------------------
create table public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.household_role not null default 'caregiver',
  invitation_status public.invitation_status not null default 'accepted',
  created_at timestamptz not null default now(),
  unique (household_id, user_id)
);

create index idx_household_members_user on public.household_members (user_id);
create index idx_household_members_household on public.household_members (household_id);

-- ---------------------------------------------------------------------------
-- household_invitations (Token nur als Hash)
-- ---------------------------------------------------------------------------
create table public.household_invitations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  email text not null,
  role public.household_role not null default 'caregiver',
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  invited_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index idx_invitations_household on public.household_invitations (household_id);
create index idx_invitations_email on public.household_invitations (lower(email));

-- ---------------------------------------------------------------------------
-- babies
-- ---------------------------------------------------------------------------
create table public.babies (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  date_of_birth date,
  profile_image_url text,
  target_daily_ml integer check (target_daily_ml is null or target_daily_ml > 0),
  timezone text not null default 'Europe/Berlin',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_babies_household on public.babies (household_id);

create trigger trg_babies_updated_at
  before update on public.babies
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------------
-- feeding_entries
-- ---------------------------------------------------------------------------
create table public.feeding_entries (
  id uuid primary key default gen_random_uuid(),
  baby_id uuid not null references public.babies (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete restrict,
  occurred_at timestamptz not null,
  amount_ml integer not null check (amount_ml > 0),
  feed_type public.feed_type not null,
  breast_milk_ml integer check (breast_milk_ml is null or breast_milk_ml >= 0),
  formula_ml integer check (formula_ml is null or formula_ml >= 0),
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Bei Mischmahlzeiten müssen die Teilmengen die Gesamtmenge ergeben.
  constraint feeding_mixed_sum check (
    feed_type <> 'mixed'
    or (
      breast_milk_ml is not null
      and formula_ml is not null
      and breast_milk_ml + formula_ml = amount_ml
    )
  )
);

create index idx_feeding_baby_time on public.feeding_entries (baby_id, occurred_at desc);

create trigger trg_feeding_updated_at
  before update on public.feeding_entries
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------------
-- feeding_schedules
-- ---------------------------------------------------------------------------
create table public.feeding_schedules (
  id uuid primary key default gen_random_uuid(),
  baby_id uuid not null references public.babies (id) on delete cascade,
  mode public.schedule_mode not null,
  interval_minutes integer check (interval_minutes is null or interval_minutes > 0),
  schedule_anchor public.schedule_anchor not null default 'last_feeding',
  reminder_minutes_before integer not null default 0 check (reminder_minutes_before >= 0),
  reminder_enabled boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_schedules_baby on public.feeding_schedules (baby_id);

create trigger trg_schedules_updated_at
  before update on public.feeding_schedules
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------------
-- feeding_schedule_times
-- ---------------------------------------------------------------------------
create table public.feeding_schedule_times (
  id uuid primary key default gen_random_uuid(),
  feeding_schedule_id uuid not null references public.feeding_schedules (id) on delete cascade,
  local_time time not null,
  days_of_week integer[] not null default '{}'
);

create index idx_schedule_times_schedule on public.feeding_schedule_times (feeding_schedule_id);

-- ---------------------------------------------------------------------------
-- manual_feeding_plans
-- ---------------------------------------------------------------------------
create table public.manual_feeding_plans (
  id uuid primary key default gen_random_uuid(),
  baby_id uuid not null references public.babies (id) on delete cascade,
  planned_for timestamptz not null,
  note text check (note is null or char_length(note) <= 1000),
  status public.manual_plan_status not null default 'planned',
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now()
);

create index idx_manual_plans_baby on public.manual_feeding_plans (baby_id, planned_for);

-- ---------------------------------------------------------------------------
-- weight_entries
-- ---------------------------------------------------------------------------
create table public.weight_entries (
  id uuid primary key default gen_random_uuid(),
  baby_id uuid not null references public.babies (id) on delete cascade,
  measured_at timestamptz not null,
  weight_grams integer not null check (weight_grams > 0),
  note text check (note is null or char_length(note) <= 1000),
  created_by uuid not null references auth.users (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_weight_baby_time on public.weight_entries (baby_id, measured_at desc);

create trigger trg_weight_updated_at
  before update on public.weight_entries
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------------
-- device_subscriptions
-- ---------------------------------------------------------------------------
create table public.device_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  platform public.device_platform not null,
  provider text not null,
  push_token text not null,
  notifications_enabled boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, push_token)
);

create index idx_device_subscriptions_user on public.device_subscriptions (user_id);

-- ---------------------------------------------------------------------------
-- notification_preferences
-- ---------------------------------------------------------------------------
create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  baby_id uuid references public.babies (id) on delete cascade,
  feeding_reminders_enabled boolean not null default true,
  quiet_hours_start time,
  quiet_hours_end time,
  reminder_minutes_before integer not null default 0 check (reminder_minutes_before >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, baby_id)
);

create trigger trg_notification_prefs_updated_at
  before update on public.notification_preferences
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------------
-- notification_jobs (nur Service Role)
-- ---------------------------------------------------------------------------
create table public.notification_jobs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  baby_id uuid not null references public.babies (id) on delete cascade,
  scheduled_for timestamptz not null,
  notification_type text not null,
  status public.notification_job_status not null default 'pending',
  deduplication_key text not null unique,
  attempt_count integer not null default 0,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_notification_jobs_due on public.notification_jobs (status, scheduled_for);
create index idx_notification_jobs_baby on public.notification_jobs (baby_id);

-- ---------------------------------------------------------------------------
-- billing_entitlements (eine Zeile pro Haushalt)
-- ---------------------------------------------------------------------------
create table public.billing_entitlements (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null unique references public.households (id) on delete cascade,
  provider public.billing_provider not null default 'stripe',
  provider_customer_id text,
  provider_subscription_id text,
  plan text,
  status public.billing_status not null default 'expired',
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_billing_household on public.billing_entitlements (household_id);

create trigger trg_billing_updated_at
  before update on public.billing_entitlements
  for each row execute function app.set_updated_at();

-- ---------------------------------------------------------------------------
-- stripe_events (Idempotenz für Webhooks, nur Service Role)
-- ---------------------------------------------------------------------------
create table public.stripe_events (
  id text primary key,
  type text not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);
