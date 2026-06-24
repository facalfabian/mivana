import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getActiveContext } from '@/server/active-context';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { updateFeedingAction } from '@/server/feeding-actions';
import { FeedingForm } from '@/components/feeding/feeding-form';
import { DeleteFeedingButton } from '@/components/feeding/delete-feeding-button';
import { messages } from '@/lib/i18n';

export default async function EditFeedingPage({ params }: { params: { id: string } }) {
  const { activeBaby } = await getActiveContext();
  if (!activeBaby) return null;

  const supabase = createServerSupabaseClient();
  const { data: entry } = await supabase
    .from('feeding_entries')
    .select('*')
    .eq('id', params.id)
    .maybeSingle();

  if (!entry) notFound();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Mahlzeit bearbeiten</h1>
        <Link href="/uebersicht" className="text-sm text-secondary hover:underline">
          {messages.common.cancel}
        </Link>
      </div>

      <div className="card p-5">
        <FeedingForm
          action={updateFeedingAction}
          submitLabel={messages.common.save}
          defaults={{
            babyId: entry.baby_id,
            id: entry.id,
            occurredAt: entry.occurred_at,
            amountMl: entry.amount_ml,
            feedType: entry.feed_type,
            breastMilkMl: entry.breast_milk_ml,
            formulaMl: entry.formula_ml,
            note: entry.note,
          }}
        />
      </div>

      <div className="card p-5">
        <DeleteFeedingButton id={entry.id} />
      </div>
    </div>
  );
}
