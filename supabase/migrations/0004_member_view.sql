-- ============================================================================
-- Baby Food – Mitgliederliste (mit Anzeigenamen) für Haushaltsmitglieder
-- profiles ist per RLS auf das eigene Profil beschränkt; diese
-- SECURITY-DEFINER-Funktion erlaubt Mitgliedern, die Namen der anderen
-- Mitglieder ihres Haushalts zu sehen.
-- ============================================================================

create or replace function public.get_household_members(p_household_id uuid)
returns table (user_id uuid, role public.household_role, display_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select m.user_id, m.role, p.display_name
  from public.household_members m
  left join public.profiles p on p.id = m.user_id
  where m.household_id = p_household_id
    and m.invitation_status = 'accepted'
    and app.is_household_member(p_household_id)
  order by m.created_at asc;
$$;

revoke all on function public.get_household_members(uuid) from public;
grant execute on function public.get_household_members(uuid) to authenticated;
