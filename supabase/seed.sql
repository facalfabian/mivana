-- ============================================================================
-- Baby Food – Seed-Daten (NUR lokale Entwicklung)
-- Erstellt einen Demo-Benutzer, einen Haushalt und ein Baby mit Mahlzeiten.
-- Login: demo@example.com / Passwort: demo12345
-- ============================================================================

-- Demo-Benutzer in auth.users (Seed läuft als Superuser, RLS wird umgangen).
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, created_at, updated_at,
  raw_app_meta_data, raw_user_meta_data
)
values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated', 'demo@example.com',
  crypt('demo12345', gen_salt('bf')),
  now(), now(), now(),
  '{"provider":"email","providers":["email"]}',
  '{"display_name":"Demo Elternteil"}'
)
on conflict (id) do nothing;

-- Profil (Trigger legt es ggf. schon an – on conflict absichern)
insert into public.profiles (id, display_name, locale)
values ('11111111-1111-1111-1111-111111111111', 'Demo Elternteil', 'de')
on conflict (id) do nothing;

-- Haushalt
insert into public.households (id, name, created_by)
values (
  '22222222-2222-2222-2222-222222222222',
  'Familie Demo',
  '11111111-1111-1111-1111-111111111111'
)
on conflict (id) do nothing;

-- Owner-Mitgliedschaft
insert into public.household_members (household_id, user_id, role, invitation_status)
values (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'owner', 'accepted'
)
on conflict (household_id, user_id) do nothing;

-- Billing (lokal: aktives Abo, damit alle Funktionen testbar sind)
insert into public.billing_entitlements (household_id, provider, status, plan, current_period_end)
values (
  '22222222-2222-2222-2222-222222222222',
  'stripe', 'active', 'monthly', now() + interval '30 days'
)
on conflict (household_id) do nothing;

-- Baby
insert into public.babies (id, household_id, name, timezone, target_daily_ml)
values (
  '33333333-3333-3333-3333-333333333333',
  '22222222-2222-2222-2222-222222222222',
  'Mara', 'Europe/Berlin', 600
)
on conflict (id) do nothing;

-- Ein paar Mahlzeiten am heutigen Tag
insert into public.feeding_entries (baby_id, created_by, occurred_at, amount_ml, feed_type)
values
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', now() - interval '6 hours', 120, 'formula'),
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', now() - interval '3 hours', 150, 'breast_milk'),
  ('33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', now() - interval '30 minutes', 150, 'mixed')
on conflict do nothing;

-- Mischmahlzeit braucht konsistente Teilmengen -> separat mit Anteilen
update public.feeding_entries
set breast_milk_ml = 90, formula_ml = 60
where baby_id = '33333333-3333-3333-3333-333333333333' and feed_type = 'mixed';

-- Intervall-Zeitplan (alle 3 Stunden, 10 Min vorher erinnern)
insert into public.feeding_schedules (baby_id, mode, interval_minutes, reminder_minutes_before)
values ('33333333-3333-3333-3333-333333333333', 'interval', 180, 10)
on conflict do nothing;

-- Eine Wachstumsmessung
insert into public.growth_measurements (
  baby_id, measured_on, weight_grams, measurement_context, created_by
)
values (
  '33333333-3333-3333-3333-333333333333',
  (current_date - interval '2 days')::date,
  5200,
  'home',
  '11111111-1111-1111-1111-111111111111'
)
on conflict do nothing;
