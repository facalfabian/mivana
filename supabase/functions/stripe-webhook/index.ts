// Supabase Edge Function: Stripe Webhook (Deno)
// Signiert geprüft + idempotent (stripe_events). Synchronisiert billing_entitlements.
// Deploy: supabase functions deploy stripe-webhook --no-verify-jwt

import Stripe from 'https://esm.sh/stripe@16.12.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  apiVersion: '2024-06-20',
  httpClient: Stripe.createFetchHttpClient(),
});

const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET') ?? '';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false } },
);

function mapStatus(stripeStatus: string): string {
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
    default:
      return 'expired';
  }
}

async function syncSubscription(householdId: string, sub: Stripe.Subscription): Promise<void> {
  const plan = sub.items.data[0]?.price.id ?? null;
  await supabase
    .from('billing_entitlements')
    .upsert(
      {
        household_id: householdId,
        provider: 'stripe',
        provider_customer_id: typeof sub.customer === 'string' ? sub.customer : sub.customer.id,
        provider_subscription_id: sub.id,
        plan,
        status: mapStatus(sub.status),
        current_period_end: new Date(sub.current_period_end * 1000).toISOString(),
      },
      { onConflict: 'household_id' },
    );
}

Deno.serve(async (req: Request) => {
  const signature = req.headers.get('stripe-signature');
  if (!signature) return new Response('missing signature', { status: 400 });

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
  } catch (err) {
    return new Response(`invalid signature: ${(err as Error).message}`, { status: 400 });
  }

  // Idempotenz: bereits verarbeitete Events überspringen.
  const { error: insertError } = await supabase
    .from('stripe_events')
    .insert({ id: event.id, type: event.type });
  if (insertError) {
    // Duplicate-Key => bereits verarbeitet.
    return new Response(JSON.stringify({ received: true, duplicate: true }), { status: 200 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const householdId = session.metadata?.household_id ?? session.client_reference_id;
        if (householdId && session.subscription) {
          const sub = await stripe.subscriptions.retrieve(session.subscription as string);
          await syncSubscription(householdId, sub);
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription;
        const householdId = sub.metadata?.household_id;
        if (householdId) await syncSubscription(householdId, sub);
        break;
      }
      default:
        break;
    }

    await supabase
      .from('stripe_events')
      .update({ processed_at: new Date().toISOString() })
      .eq('id', event.id);

    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (err) {
    // Verarbeitung fehlgeschlagen -> Event-Marke entfernen, damit Stripe erneut zustellt.
    await supabase.from('stripe_events').delete().eq('id', event.id);
    return new Response(`processing error: ${(err as Error).message}`, { status: 500 });
  }
});
