import 'server-only';

import Stripe from 'stripe';

let cached: Stripe | null = null;

/** Server-seitiger Stripe-Client (lazy). Niemals im Browser verwenden. */
export function getStripe(): Stripe {
  if (cached) return cached;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY ist nicht gesetzt.');
  cached = new Stripe(key, { apiVersion: '2024-06-20' });
  return cached;
}

export function stripePriceFor(plan: 'monthly' | 'yearly'): string | undefined {
  return plan === 'monthly' ? process.env.STRIPE_PRICE_MONTHLY : process.env.STRIPE_PRICE_YEARLY;
}
