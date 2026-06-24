import Link from 'next/link';
import { getActiveContext } from '@/server/active-context';
import { getLastFeedingDefaults } from '@/server/feedings';
import { createFeedingAction } from '@/server/feeding-actions';
import { FeedingForm } from '@/components/feeding/feeding-form';
import { messages } from '@/lib/i18n';

export default async function NewFeedingPage() {
  const { activeBaby } = await getActiveContext();
  if (!activeBaby) return null;

  const lastDefaults = await getLastFeedingDefaults(activeBaby.id);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{messages.feeding.logMeal}</h1>
        <Link href="/uebersicht" className="text-sm text-secondary hover:underline">
          {messages.common.cancel}
        </Link>
      </div>
      <p className="text-sm text-content-muted">Für {activeBaby.name}</p>

      <div className="card p-5">
        <FeedingForm
          action={createFeedingAction}
          submitLabel={messages.common.save}
          defaults={{
            babyId: activeBaby.id,
            amountMl: lastDefaults?.amountMl,
            feedType: lastDefaults?.feedType ?? 'formula',
          }}
        />
      </div>
    </div>
  );
}
