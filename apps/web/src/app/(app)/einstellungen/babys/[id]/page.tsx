import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { BabyForm } from '@/components/baby/baby-form';
import { messages } from '@/lib/i18n';

export default async function EditBabyPage({ params }: { params: { id: string } }) {
  const supabase = createServerSupabaseClient();
  const { data: baby } = await supabase.from('babies').select('*').eq('id', params.id).maybeSingle();
  if (!baby) notFound();

  const { data: birthMeasurement } = await supabase
    .from('growth_measurements')
    .select('*')
    .eq('baby_id', baby.id)
    .eq('measurement_context', 'birth')
    .maybeSingle();

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{baby.name} bearbeiten</h1>
        <Link href="/einstellungen/babys" className="text-sm text-secondary hover:underline">
          {messages.common.back}
        </Link>
      </div>
      <div className="card p-5">
        <BabyForm householdId={baby.household_id} baby={baby} birthMeasurement={birthMeasurement} />
      </div>
    </div>
  );
}
