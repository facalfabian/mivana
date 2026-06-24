-- ============================================================================
-- Baby Food – RPC-Funktionen für sichere, atomare Operationen
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Haushalt erstellen + Ersteller als Owner eintragen + Billing-Zeile anlegen
-- ---------------------------------------------------------------------------
create or replace function public.create_household(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_household_id uuid;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Nicht authentifiziert';
  end if;

  insert into public.households (name, created_by)
  values (p_name, v_uid)
  returning id into v_household_id;

  insert into public.household_members (household_id, user_id, role, invitation_status)
  values (v_household_id, v_uid, 'owner', 'accepted');

  insert into public.billing_entitlements (household_id, provider, status)
  values (v_household_id, 'stripe', 'expired')
  on conflict (household_id) do nothing;

  return v_household_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Einladung annehmen: prüft Hash + Ablauf, legt Mitgliedschaft an
-- ---------------------------------------------------------------------------
create or replace function public.accept_invitation(p_token_hash text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_inv public.household_invitations%rowtype;
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Nicht authentifiziert';
  end if;

  select * into v_inv
  from public.household_invitations
  where token_hash = p_token_hash
  for update;

  if not found then
    raise exception 'Einladung ungültig';
  end if;

  if v_inv.accepted_at is not null then
    raise exception 'Einladung wurde bereits angenommen';
  end if;

  if v_inv.expires_at < now() then
    raise exception 'Einladung ist abgelaufen';
  end if;

  insert into public.household_members (household_id, user_id, role, invitation_status)
  values (v_inv.household_id, v_uid, v_inv.role, 'accepted')
  on conflict (household_id, user_id) do update set role = excluded.role;

  update public.household_invitations
  set accepted_at = now()
  where id = v_inv.id;

  return v_inv.household_id;
end;
$$;

revoke all on function public.create_household(text) from public;
grant execute on function public.create_household(text) to authenticated;

revoke all on function public.accept_invitation(text) from public;
grant execute on function public.accept_invitation(text) to authenticated;
