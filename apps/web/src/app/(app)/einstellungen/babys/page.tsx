import Link from 'next/link';
import { getMyMemberships } from '@/server/households';
import { getActiveContext } from '@/server/active-context';
import { BabyForm } from '@/components/baby/baby-form';
import { ArchiveBabyButton } from '@/components/baby/archive-baby-button';
import { canWrite } from '@baby-food/domain';
import { messages } from '@/lib/i18n';

export default async function BabiesSettingsPage() {
  const memberships = await getMyMemberships();
  const { babies } = await getActiveContext(true);

  // Primärer Haushalt für neue Babys: erster, in dem geschrieben werden darf.
  const writableHousehold = memberships.find((m) => canWrite(m.role));

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Babys</h1>
        <Link href="/einstellungen" className="text-sm text-secondary hover:underline">
          {messages.common.back}
        </Link>
      </div>

      <ul className="flex flex-col gap-2">
        {babies.map((baby) => (
          <li key={baby.id} className="card flex items-center justify-between p-4">
            <div>
              <p className="text-base font-medium text-content">{baby.name}</p>
              <p className="text-sm text-content-muted">
                {baby.is_active ? 'Aktiv' : 'Archiviert'} · {baby.timezone}
              </p>
            </div>
            <div className="flex gap-2">
              <Link href={`/einstellungen/babys/${baby.id}`} className="btn-secondary text-sm">
                {messages.common.edit}
              </Link>
              <ArchiveBabyButton id={baby.id} isActive={baby.is_active} />
            </div>
          </li>
        ))}
      </ul>

      {writableHousehold ? (
        <section className="card p-5">
          <h2 className="mb-3 text-base font-medium text-content">Neues Baby hinzufügen</h2>
          <BabyForm householdId={writableHousehold.householdId} />
        </section>
      ) : (
        <p className="text-sm text-content-muted">
          Du hast in keinem Haushalt Schreibrechte, um ein Baby anzulegen.
        </p>
      )}
    </div>
  );
}
