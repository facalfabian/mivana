import { NextResponse, type NextRequest } from 'next/server';
import { canManageBilling } from '@baby-food/domain';
import { getStripe } from '@/lib/stripe';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getMyRole } from '@/server/households';
import { getOptionalUser } from '@/server/auth';

/** Öffnet das Stripe Customer Portal für einen Haushalt. */
export async function POST(request: NextRequest) {
  const user = await getOptionalUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const { householdId } = (await request.json()) as { householdId?: string };
  if (!householdId) return NextResponse.json({ error: 'invalid_request' }, { status: 400 });

  const role = await getMyRole(householdId);
  if (!canManageBilling(role)) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  const supabase = createServerSupabaseClient();
  const { data: entitlement } = await supabase
    .from('billing_entitlements')
    .select('provider_customer_id')
    .eq('household_id', householdId)
    .maybeSingle();

  if (!entitlement?.provider_customer_id) {
    return NextResponse.json({ error: 'no_customer' }, { status: 400 });
  }

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';
  const stripe = getStripe();
  const portal = await stripe.billingPortal.sessions.create({
    customer: entitlement.provider_customer_id,
    return_url: `${appUrl}/einstellungen/abo`,
  });

  return NextResponse.json({ url: portal.url });
}
