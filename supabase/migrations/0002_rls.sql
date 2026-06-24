-- ============================================================================
-- Baby Food – Row Level Security
-- Hilfsfunktionen (SECURITY DEFINER) verhindern Rekursion in Policies.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Hilfsfunktionen
-- ---------------------------------------------------------------------------
create or replace function app.is_household_member(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.household_members m
    where m.household_id = hid
      and m.user_id = auth.uid()
      and m.invitation_status = 'accepted'
  );
$$;

create or replace function app.household_role(hid uuid)
returns public.household_role
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.household_members m
  where m.household_id = hid
    and m.user_id = auth.uid()
    and m.invitation_status = 'accepted'
  limit 1;
$$;

create or replace function app.can_write_household(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.household_role(hid) in ('owner', 'caregiver');
$$;

create or replace function app.is_household_owner(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select app.household_role(hid) = 'owner';
$$;

create or replace function app.baby_household(bid uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select b.household_id from public.babies b where b.id = bid;
$$;

-- ---------------------------------------------------------------------------
-- RLS aktivieren
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.household_invitations enable row level security;
alter table public.babies enable row level security;
alter table public.feeding_entries enable row level security;
alter table public.feeding_schedules enable row level security;
alter table public.feeding_schedule_times enable row level security;
alter table public.manual_feeding_plans enable row level security;
alter table public.weight_entries enable row level security;
alter table public.device_subscriptions enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notification_jobs enable row level security;
alter table public.billing_entitlements enable row level security;
alter table public.stripe_events enable row level security;

-- ---------------------------------------------------------------------------
-- profiles: nur eigenes Profil
-- ---------------------------------------------------------------------------
create policy profiles_select_own on public.profiles
  for select using (id = auth.uid());
create policy profiles_update_own on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_insert_own on public.profiles
  for insert with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- households: Mitglieder lesen; Owner aktualisiert/löscht; jeder erstellt
-- ---------------------------------------------------------------------------
create policy households_select_member on public.households
  for select using (app.is_household_member(id));
create policy households_insert_self on public.households
  for insert with check (created_by = auth.uid());
create policy households_update_owner on public.households
  for update using (app.is_household_owner(id)) with check (app.is_household_owner(id));
create policy households_delete_owner on public.households
  for delete using (app.is_household_owner(id));

-- ---------------------------------------------------------------------------
-- household_members: Mitglieder lesen; Owner verwaltet; Self-Insert beim Erstellen
-- ---------------------------------------------------------------------------
create policy members_select_member on public.household_members
  for select using (app.is_household_member(household_id));
-- Mitglieder werden über SECURITY-DEFINER-Funktionen angelegt
-- (app.create_household / app.accept_invitation). Direktes Self-Insert ist
-- bewusst NICHT erlaubt, sonst könnte man sich fremden Haushalten hinzufügen.
create policy members_insert_owner on public.household_members
  for insert with check (app.is_household_owner(household_id));
create policy members_update_owner on public.household_members
  for update using (app.is_household_owner(household_id))
  with check (app.is_household_owner(household_id));
-- Owner darf entfernen; Mitglied darf sich selbst entfernen (Haushalt verlassen)
create policy members_delete_owner_or_self on public.household_members
  for delete using (app.is_household_owner(household_id) or user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- household_invitations: Mitglieder lesen; nur Owner verwaltet
-- ---------------------------------------------------------------------------
create policy invitations_select_member on public.household_invitations
  for select using (app.is_household_member(household_id));
create policy invitations_insert_owner on public.household_invitations
  for insert with check (app.is_household_owner(household_id) and invited_by = auth.uid());
create policy invitations_update_owner on public.household_invitations
  for update using (app.is_household_owner(household_id))
  with check (app.is_household_owner(household_id));
create policy invitations_delete_owner on public.household_invitations
  for delete using (app.is_household_owner(household_id));

-- ---------------------------------------------------------------------------
-- babies: Mitglieder lesen; Owner/Caregiver schreiben
-- ---------------------------------------------------------------------------
create policy babies_select_member on public.babies
  for select using (app.is_household_member(household_id));
create policy babies_insert_writer on public.babies
  for insert with check (app.can_write_household(household_id));
create policy babies_update_writer on public.babies
  for update using (app.can_write_household(household_id))
  with check (app.can_write_household(household_id));
create policy babies_delete_writer on public.babies
  for delete using (app.can_write_household(household_id));

-- ---------------------------------------------------------------------------
-- feeding_entries: über baby -> household
-- ---------------------------------------------------------------------------
create policy feeding_select_member on public.feeding_entries
  for select using (app.is_household_member(app.baby_household(baby_id)));
create policy feeding_insert_writer on public.feeding_entries
  for insert with check (
    app.can_write_household(app.baby_household(baby_id)) and created_by = auth.uid()
  );
create policy feeding_update_writer on public.feeding_entries
  for update using (app.can_write_household(app.baby_household(baby_id)))
  with check (app.can_write_household(app.baby_household(baby_id)));
create policy feeding_delete_writer on public.feeding_entries
  for delete using (app.can_write_household(app.baby_household(baby_id)));

-- ---------------------------------------------------------------------------
-- feeding_schedules
-- ---------------------------------------------------------------------------
create policy schedules_select_member on public.feeding_schedules
  for select using (app.is_household_member(app.baby_household(baby_id)));
create policy schedules_write_writer on public.feeding_schedules
  for all using (app.can_write_household(app.baby_household(baby_id)))
  with check (app.can_write_household(app.baby_household(baby_id)));

-- feeding_schedule_times: über schedule -> baby -> household
create policy schedule_times_select_member on public.feeding_schedule_times
  for select using (
    app.is_household_member(
      app.baby_household((select s.baby_id from public.feeding_schedules s where s.id = feeding_schedule_id))
    )
  );
create policy schedule_times_write_writer on public.feeding_schedule_times
  for all using (
    app.can_write_household(
      app.baby_household((select s.baby_id from public.feeding_schedules s where s.id = feeding_schedule_id))
    )
  )
  with check (
    app.can_write_household(
      app.baby_household((select s.baby_id from public.feeding_schedules s where s.id = feeding_schedule_id))
    )
  );

-- ---------------------------------------------------------------------------
-- manual_feeding_plans
-- ---------------------------------------------------------------------------
create policy manual_plans_select_member on public.manual_feeding_plans
  for select using (app.is_household_member(app.baby_household(baby_id)));
create policy manual_plans_insert_writer on public.manual_feeding_plans
  for insert with check (
    app.can_write_household(app.baby_household(baby_id)) and created_by = auth.uid()
  );
create policy manual_plans_update_writer on public.manual_feeding_plans
  for update using (app.can_write_household(app.baby_household(baby_id)))
  with check (app.can_write_household(app.baby_household(baby_id)));
create policy manual_plans_delete_writer on public.manual_feeding_plans
  for delete using (app.can_write_household(app.baby_household(baby_id)));

-- ---------------------------------------------------------------------------
-- weight_entries
-- ---------------------------------------------------------------------------
create policy weight_select_member on public.weight_entries
  for select using (app.is_household_member(app.baby_household(baby_id)));
create policy weight_insert_writer on public.weight_entries
  for insert with check (
    app.can_write_household(app.baby_household(baby_id)) and created_by = auth.uid()
  );
create policy weight_update_writer on public.weight_entries
  for update using (app.can_write_household(app.baby_household(baby_id)))
  with check (app.can_write_household(app.baby_household(baby_id)));
create policy weight_delete_writer on public.weight_entries
  for delete using (app.can_write_household(app.baby_household(baby_id)));

-- ---------------------------------------------------------------------------
-- device_subscriptions & notification_preferences: nur eigene
-- ---------------------------------------------------------------------------
create policy device_subs_own on public.device_subscriptions
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy notif_prefs_own on public.notification_preferences
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- billing_entitlements: Mitglieder lesen; verändern nur Service Role
-- (keine Insert/Update/Delete-Policies => RLS blockt Clients)
-- ---------------------------------------------------------------------------
create policy billing_select_member on public.billing_entitlements
  for select using (app.is_household_member(household_id));

-- ---------------------------------------------------------------------------
-- notification_jobs & stripe_events: KEINE Client-Policies
-- => nur über Service Role (Edge Functions / Cron) zugreifbar.
-- ---------------------------------------------------------------------------
