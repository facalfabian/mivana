import 'server-only';

import type { HouseholdRole } from '@baby-food/database-types';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export interface MembershipSummary {
  householdId: string;
  householdName: string;
  role: HouseholdRole;
}

/** Alle Haushalte (mit Rolle) des angemeldeten Benutzers. */
export async function getMyMemberships(): Promise<MembershipSummary[]> {
  const supabase = createServerSupabaseClient();
  const { data: members, error } = await supabase
    .from('household_members')
    .select('household_id, role')
    .eq('invitation_status', 'accepted');

  if (error || !members || members.length === 0) return [];

  const householdIds = members.map((m) => m.household_id);
  const { data: households } = await supabase
    .from('households')
    .select('id, name')
    .in('id', householdIds);

  const nameById = new Map((households ?? []).map((h) => [h.id, h.name]));

  return members.map((m) => ({
    householdId: m.household_id,
    householdName: nameById.get(m.household_id) ?? '',
    role: m.role,
  }));
}

/** Rolle des Benutzers in einem Haushalt (oder null). */
export async function getMyRole(householdId: string): Promise<HouseholdRole | null> {
  const memberships = await getMyMemberships();
  return memberships.find((m) => m.householdId === householdId)?.role ?? null;
}
