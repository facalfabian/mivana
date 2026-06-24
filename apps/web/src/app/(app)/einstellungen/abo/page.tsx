import Link from 'next/link';
import { canManageBilling } from '@baby-food/domain';
import type { BillingStatus } from '@baby-food/database-types';
import { getMyMemberships } from '@/server/households';
import { getHouseholdEntitlement } from '@/server/entitlement';
import { BillingActions } from '@/components/billing/billing-actions';
import { messages } from '@/lib/i18n';

const statusLabels: Record<BillingStatus, string> = {
  active: 'Aktiv',
  trialing: 'Testphase',
  past_due: 'Zahlung ausstehend',
  cancelled: 'Gekündigt',
  expired: 'Abgelaufen',
};

export default async function BillingPage() {
  const memberships = await getMyMemberships();
  const household = memberships[0];

  if (!household) {
    return <p className="text-content-muted">Kein Haushalt gefunden.</p>;
  }

  const entitlement = await getHouseholdEntitlement(household.householdId);
  const canManage = canManageBilling(household.role);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Abonnement</h1>
        <Link href="/einstellungen" className="text-sm text-secondary hover:underline">
          {messages.common.back}
        </Link>
      </div>

      <div className="card p-5">
        <p className="text-sm text-content-muted">Status für {household.householdName}</p>
        <p className="mt-1 text-lg font-medium text-content">
          {entitlement.raw ? statusLabels[entitlement.raw.status] : 'Kein Abonnement'}
        </p>
        {entitlement.raw?.current_period_end && (
          <p className="text-sm text-content-muted">
            Laufzeit bis{' '}
            {new Date(entitlement.raw.current_period_end).toLocaleDateString('de-DE')}
          </p>
        )}
        <p className="mt-2 text-sm">
          {entitlement.active ? (
            <span className="text-primary">Alle Funktionen sind freigeschaltet.</span>
          ) : (
            <span className="text-content-muted">
              Mit einem Abonnement schaltest du alle Funktionen frei.
            </span>
          )}
        </p>
      </div>

      <div className="card p-5">
        <BillingActions
          householdId={household.householdId}
          hasCustomer={Boolean(entitlement.raw?.provider_customer_id)}
          canManage={canManage}
        />
      </div>
    </div>
  );
}
