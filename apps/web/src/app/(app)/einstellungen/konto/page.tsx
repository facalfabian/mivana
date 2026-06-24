import Link from 'next/link';
import { canDeleteHousehold } from '@baby-food/domain';
import { getMyMemberships } from '@/server/households';
import { DeleteAccountButton } from '@/components/account/delete-account-button';
import { DeleteHouseholdButton } from '@/components/account/delete-household-button';
import { messages } from '@/lib/i18n';

export default async function AccountPage() {
  const memberships = await getMyMemberships();
  const ownedHousehold = memberships.find((m) => canDeleteHousehold(m.role));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Konto & Datenschutz</h1>
        <Link href="/einstellungen" className="text-sm text-secondary hover:underline">
          {messages.common.back}
        </Link>
      </div>

      <section className="card flex flex-col gap-3 p-5">
        <h2 className="text-base font-medium text-content">Datenschutz</h2>
        <p className="text-sm text-content-muted">{messages.legal.privacyNote}</p>
      </section>

      <section className="card flex flex-col gap-3 p-5">
        <h2 className="text-base font-medium text-content">Datenexport</h2>
        <p className="text-sm text-content-muted">
          Lade alle für dich zugänglichen Daten als JSON-Datei herunter.
        </p>
        <a href="/api/account/export" className="btn-secondary self-start" download>
          Daten exportieren
        </a>
      </section>

      {ownedHousehold && (
        <section className="card flex flex-col gap-3 p-5">
          <h2 className="text-base font-medium text-content">Haushalt löschen</h2>
          <p className="text-sm text-content-muted">
            Entfernt „{ownedHousehold.householdName}“ mit allen Babys und Einträgen.
          </p>
          <DeleteHouseholdButton householdId={ownedHousehold.householdId} />
        </section>
      )}

      <section className="card flex flex-col gap-3 p-5">
        <h2 className="text-base font-medium text-content">Konto löschen</h2>
        <p className="text-sm text-content-muted">
          Löscht dein Benutzerkonto endgültig.
        </p>
        <DeleteAccountButton />
      </section>
    </div>
  );
}
