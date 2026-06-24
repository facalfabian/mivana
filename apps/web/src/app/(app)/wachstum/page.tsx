import { gramsToKg, mmToCm } from '@baby-food/validation';
import { getActiveContext } from '@/server/active-context';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { GrowthForm } from '@/components/growth/growth-form';
import { GrowthChart } from '@/components/growth/growth-chart';
import { GrowthMeasurementList } from '@/components/growth/growth-measurement-list';
import { messages } from '@/lib/i18n';

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${iso}T12:00:00Z`));
}

export default async function GrowthPage() {
  const { activeBaby } = await getActiveContext();
  if (!activeBaby) return null;

  const supabase = createServerSupabaseClient();
  const { data } = await supabase
    .from('growth_measurements')
    .select('*')
    .eq('baby_id', activeBaby.id)
    .order('measured_on', { ascending: false });

  const entries = data ?? [];
  const latest = entries[0];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-semibold">{messages.growth.title}</h1>

      {latest && (
        <section className="card p-5">
          <p className="text-sm text-content-muted">{messages.growth.lastMeasurement}</p>
          <p className="mt-1 text-lg font-medium text-content">
            {[
              latest.weight_grams != null &&
                `${gramsToKg(latest.weight_grams).toLocaleString('de-DE')} kg`,
              latest.length_millimeters != null &&
                `${mmToCm(latest.length_millimeters).toLocaleString('de-DE')} cm`,
              latest.head_circumference_millimeters != null &&
                `Kopf ${mmToCm(latest.head_circumference_millimeters).toLocaleString('de-DE')} cm`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          <p className="text-sm text-content-muted">{formatDate(latest.measured_on)}</p>
        </section>
      )}

      <section className="card p-5">
        <h2 className="mb-3 text-sm font-medium text-content-muted">{messages.growth.add}</h2>
        <GrowthForm babyId={activeBaby.id} />
      </section>

      {entries.length >= 1 && (
        <section className="card p-5">
          <GrowthChart baby={activeBaby} measurements={entries} />
        </section>
      )}

      <section>
        <h2 className="mb-2 px-1 text-sm font-medium text-content-muted">
          {messages.growth.measurements}
        </h2>
        {entries.length === 0 ? (
          <div className="card p-5 text-center text-content-muted">
            <p>{messages.growth.empty}</p>
            <p className="mt-1 text-sm">{messages.growth.emptyHint}</p>
          </div>
        ) : (
          <GrowthMeasurementList entries={entries} />
        )}
      </section>
    </div>
  );
}
