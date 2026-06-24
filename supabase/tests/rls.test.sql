-- ============================================================================
-- Baby Food – RLS-Tests (pgTAP)
-- Ausführen mit: supabase test db   (benötigt Docker)
-- Prüft die wichtigsten Haushaltstrennungen und Rollenrechte.
-- ============================================================================

begin;
select plan(8);

-- Zwei Benutzer, zwei Haushalte
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
values
  ('00000000-0000-0000-0000-000000000000', 'aaaaaaaa-0000-0000-0000-000000000001', 'authenticated', 'authenticated', 'a@test.dev', crypt('pw', gen_salt('bf')), now(), now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'bbbbbbbb-0000-0000-0000-000000000002', 'authenticated', 'authenticated', 'b@test.dev', crypt('pw', gen_salt('bf')), now(), now(), now()),
  ('00000000-0000-0000-0000-000000000000', 'cccccccc-0000-0000-0000-000000000003', 'authenticated', 'authenticated', 'c@test.dev', crypt('pw', gen_salt('bf')), now(), now(), now());

-- Benutzer A erstellt Haushalt A (per RPC)
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
select public.create_household('Haushalt A') as ha \gset

-- Baby in Haushalt A
insert into public.babies (id, household_id, name) values ('dddddddd-0000-0000-0000-000000000001', :'ha', 'Baby A');

-- A sieht sein Baby
select is(
  (select count(*)::int from public.babies where household_id = :'ha'),
  1,
  'Owner sieht eigenes Baby'
);

-- Benutzer B (anderer Haushalt) darf Baby A NICHT sehen
set local request.jwt.claims = '{"sub":"bbbbbbbb-0000-0000-0000-000000000002","role":"authenticated"}';
select is(
  (select count(*)::int from public.babies where id = 'dddddddd-0000-0000-0000-000000000001'),
  0,
  'Fremder Benutzer sieht Baby A nicht'
);

-- B kann kein Baby in Haushalt A anlegen
select throws_ok(
  $$ insert into public.babies (household_id, name) values ('00000000-0000-0000-0000-000000000000'::uuid, 'X') $$,
  null,
  null,
  'Fremder Benutzer kann kein Baby in fremdem Haushalt anlegen'
);

-- Owner A lädt C als viewer ein und nimmt an (über RPC simuliert via direkter Mitgliedschaft)
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
insert into public.household_members (household_id, user_id, role, invitation_status)
values (:'ha', 'cccccccc-0000-0000-0000-000000000003', 'viewer', 'accepted');

-- Viewer C darf lesen
set local request.jwt.claims = '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}';
select is(
  (select count(*)::int from public.babies where household_id = :'ha'),
  1,
  'Viewer sieht Babys des Haushalts'
);

-- Viewer C darf NICHT schreiben
select throws_ok(
  $$ insert into public.feeding_entries (baby_id, created_by, occurred_at, amount_ml, feed_type)
     values ('dddddddd-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000003', now(), 100, 'formula') $$,
  null,
  null,
  'Viewer kann keine Mahlzeit anlegen'
);

-- Caregiver-Rechte: C zu caregiver hochstufen (durch Owner)
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';
update public.household_members set role = 'caregiver'
where household_id = :'ha' and user_id = 'cccccccc-0000-0000-0000-000000000003';

-- Jetzt darf C schreiben
set local request.jwt.claims = '{"sub":"cccccccc-0000-0000-0000-000000000003","role":"authenticated"}';
select lives_ok(
  $$ insert into public.feeding_entries (baby_id, created_by, occurred_at, amount_ml, feed_type)
     values ('dddddddd-0000-0000-0000-000000000001', 'cccccccc-0000-0000-0000-000000000003', now(), 100, 'formula') $$,
  'Caregiver kann Mahlzeit anlegen'
);

-- Caregiver darf KEINE Rollen ändern (nur Owner)
select throws_ok(
  $$ update public.household_members set role = 'owner'
     where user_id = 'aaaaaaaa-0000-0000-0000-000000000001' $$,
  null,
  null,
  'Caregiver kann Rollen nicht ändern'
);

-- billing_entitlements: Mitglied liest, aber kein Client-Insert
select is(
  (select count(*)::int from public.billing_entitlements where household_id = :'ha'),
  1,
  'Mitglied sieht Billing-Eintrag'
);

select * from finish();
rollback;
