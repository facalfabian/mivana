'use client';

import { useState } from 'react';

async function postJson(url: string, body: unknown): Promise<string | null> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { url?: string };
  return data.url ?? null;
}

export function BillingActions({
  householdId,
  hasCustomer,
  canManage,
}: {
  householdId: string;
  hasCustomer: boolean;
  canManage: boolean;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!canManage) {
    return (
      <p className="text-sm text-content-muted">
        Nur Besitzer:innen des Haushalts können das Abonnement verwalten.
      </p>
    );
  }

  async function start(plan: 'monthly' | 'yearly') {
    setPending(plan);
    setError(null);
    const url = await postJson('/api/stripe/checkout', { householdId, plan });
    setPending(null);
    if (url) window.location.href = url;
    else setError('Checkout konnte nicht gestartet werden. Bitte später erneut versuchen.');
  }

  async function openPortal() {
    setPending('portal');
    setError(null);
    const url = await postJson('/api/stripe/portal', { householdId });
    setPending(null);
    if (url) window.location.href = url;
    else setError('Das Kundenportal konnte nicht geöffnet werden.');
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="text-sm text-danger">{error}</p>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          className="btn-primary"
          disabled={pending !== null}
          onClick={() => start('monthly')}
        >
          {pending === 'monthly' ? 'Weiter zu Stripe …' : 'Monatlich abonnieren'}
        </button>
        <button
          type="button"
          className="btn-secondary"
          disabled={pending !== null}
          onClick={() => start('yearly')}
        >
          {pending === 'yearly' ? 'Weiter zu Stripe …' : 'Jährlich abonnieren'}
        </button>
      </div>
      {hasCustomer && (
        <button
          type="button"
          className="btn-secondary"
          disabled={pending !== null}
          onClick={openPortal}
        >
          {pending === 'portal' ? 'Portal wird geöffnet …' : 'Abonnement verwalten (Portal)'}
        </button>
      )}
    </div>
  );
}
