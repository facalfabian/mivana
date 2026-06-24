import 'server-only';

import { cookies } from 'next/headers';
import type { Baby } from '@baby-food/database-types';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getMyMemberships } from './households';

const ACTIVE_BABY_COOKIE = 'bf_active_baby';

export interface ActiveContext {
  babies: Baby[];
  activeBaby: Baby | null;
}

/**
 * Lädt alle (aktiven) Babys aller Haushalte des Benutzers und bestimmt das
 * aktuell ausgewählte Baby (Cookie, sonst erstes).
 */
export async function getActiveContext(includeArchived = false): Promise<ActiveContext> {
  const memberships = await getMyMemberships();
  if (memberships.length === 0) return { babies: [], activeBaby: null };

  const supabase = createServerSupabaseClient();
  let query = supabase
    .from('babies')
    .select('*')
    .in(
      'household_id',
      memberships.map((m) => m.householdId),
    )
    .order('created_at', { ascending: true });

  if (!includeArchived) query = query.eq('is_active', true);

  const { data: babies } = await query;
  const list = babies ?? [];

  const selectedId = cookies().get(ACTIVE_BABY_COOKIE)?.value;
  const activeBaby = list.find((b) => b.id === selectedId) ?? list[0] ?? null;

  return { babies: list, activeBaby };
}

export function getActiveBabyCookieName(): string {
  return ACTIVE_BABY_COOKIE;
}
