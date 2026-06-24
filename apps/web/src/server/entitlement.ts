import 'server-only';

import { hasActiveAccess, type EntitlementSnapshot } from '@baby-food/domain';
import type { BillingEntitlement } from '@baby-food/database-types';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export interface HouseholdEntitlement {
  snapshot: EntitlementSnapshot;
  active: boolean;
  raw: BillingEntitlement | null;
}

/**
 * Zentrale Wahrheitsquelle für den Abo-Zugriff eines Haushalts.
 * Wird IMMER serverseitig geprüft – Frontend-Status wird nie vertraut.
 */
export async function getHouseholdEntitlement(householdId: string): Promise<HouseholdEntitlement> {
  const supabase = createServerSupabaseClient();
  const { data } = await supabase
    .from('billing_entitlements')
    .select('*')
    .eq('household_id', householdId)
    .maybeSingle();

  const snapshot: EntitlementSnapshot = {
    status: data?.status ?? null,
    currentPeriodEnd: data?.current_period_end ? new Date(data.current_period_end) : null,
  };

  return {
    snapshot,
    active: hasActiveAccess(snapshot),
    raw: data ?? null,
  };
}
