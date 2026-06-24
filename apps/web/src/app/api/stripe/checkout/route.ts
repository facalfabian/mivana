import { NextResponse, type NextRequest } from 'next/server';
import { canManageBilling } from '@baby-food/domain';
import { getStripe, stripePriceFor } from '@/lib/stripe';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getMyRole } from '@/server/households';
import { getOptionalUser } from '@/server/auth';

/** Erstellt eine Stripe-Checkout-Session (monatlich/jährlich, optionale Testphase). */
export async function POST(request: NextRequest) {
  const user = await getOptionalUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { householdId, plan } = (await request.json()) as {
    householdId?: string;
    plan?: 'monthly' | 'yearly';
  };
  if (!householdId || (plan !== 'monthly' && plan !== 'yearly')) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const role = await getMyRole(householdId);
  if (!canManageBilling(role)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const price = stripePriceFor(plan);
  if (!price) return NextResponse.json({ error: 'price_not_configured' }, { status: 500 });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const trialDays = process.env.STRIPE_TRIAL_DAYS ? Number(process.env.STRIPE_TRIAL_DAYS) : undefined;

  const stripe = getStripe();

  // Vorhandene Kundennummer wiederverwenden (idempotent über Haushalt)
  const supabase = createServerSupabaseClient();
  const { data: entitlement } = await supabase
    .from('billing_entitlements')
    .select('provider_customer_id')
    .eq('household_id', householdId)
    .maybeSingle();

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: [{ price, quantity: 1 }],
    customer: entitlement?.provider_customer_id ?? undefined,
    customer_email: entitlement?.provider_customer_id ? undefined : (user.email ?? undefined),
    client_reference_id: householdId,
    subscription_data: {
      metadata: { household_id: householdId },
      ...(trialDays ? { trial_period_days: trialDays } : {}),
    },
    metadata: { household_id: householdId },
    success_url: `${appUrl}/einstellungen/abo?status=erfolg`,
    cancel_url: `${appUrl}/einstellungen/abo?status=abgebrochen`,
  });

  return NextResponse.json({ url: session.url });
}
