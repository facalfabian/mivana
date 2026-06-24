import type { BillingStatus } from '@baby-food/database-types';

/** Reine Logik zur Bewertung eines Abo-Anspruchs (providerneutral). */

export interface EntitlementSnapshot {
  status: BillingStatus | null;
  currentPeriodEnd: Date | null;
}

/**
 * Gewährt Zugriff bei `active` oder `trialing`, sofern die Periode nicht
 * abgelaufen ist. `past_due` erhält eine kurze Kulanz bis Periodenende.
 * Niemals dem Frontend vertrauen – diese Funktion arbeitet auf serverseitig
 * geladenen Entitlement-Daten.
 */
export function hasActiveAccess(
  snapshot: EntitlementSnapshot,
  now: Date = new Date(),
): boolean {
  const { status, currentPeriodEnd } = snapshot;
  if (status === 'active' || status === 'trialing') {
    if (!currentPeriodEnd) return true;
    return currentPeriodEnd.getTime() >= now.getTime();
  }
  if (status === 'past_due') {
    return currentPeriodEnd ? currentPeriodEnd.getTime() >= now.getTime() : false;
  }
  return false;
}

/** Bildet einen Stripe-Subscription-Status auf den internen Status ab. */
export function mapStripeStatus(stripeStatus: string): BillingStatus {
  switch (stripeStatus) {
    case 'active':
      return 'active';
    case 'trialing':
      return 'trialing';
    case 'past_due':
    case 'unpaid':
      return 'past_due';
    case 'canceled':
      return 'cancelled';
    case 'incomplete_expired':
      return 'expired';
    default:
      return 'expired';
  }
}
