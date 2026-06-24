'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import type { GrowthMeasurement } from '@baby-food/database-types';
import { gramsToKg, mmToCm } from '@baby-food/validation';
import { deleteGrowthMeasurementAction } from '@/server/growth-actions';
import { messages } from '@/lib/i18n';

const contextLabels: Record<string, string> = {
  birth: messages.growth.contextBirth,
  home: messages.growth.contextHome,
  pediatrician: messages.growth.contextPediatrician,
  midwife: messages.growth.contextMidwife,
  hospital: messages.growth.contextHospital,
  other: messages.growth.contextOther,
};

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(`${iso}T12:00:00Z`));
}

export function GrowthMeasurementList({ entries }: { entries: GrowthMeasurement[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function onDelete(id: string) {
    if (!confirm('Diese Messung wirklich löschen?')) return;
    startTransition(async () => {
      await deleteGrowthMeasurementAction(id);
      router.refresh();
    });
  }

  return (
    <ul className="flex flex-col gap-2">
      {entries.map((entry) => (
        <li key={entry.id} className="card p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-medium text-content">{formatDate(entry.measured_on)}</p>
              <p className="mt-1 text-sm text-content-muted">
                {entry.weight_grams != null && `${gramsToKg(entry.weight_grams).toLocaleString('de-DE')} kg`}
                {entry.weight_grams != null && entry.length_millimeters != null && ' · '}
                {entry.length_millimeters != null &&
                  `${mmToCm(entry.length_millimeters).toLocaleString('de-DE')} cm`}
                {entry.head_circumference_millimeters != null &&
                  ` · Kopf ${mmToCm(entry.head_circumference_millimeters).toLocaleString('de-DE')} cm`}
              </p>
              <p className="text-xs text-content-muted">
                {contextLabels[entry.measurement_context] ?? entry.measurement_context}
              </p>
            </div>
            {entry.measurement_context !== 'birth' && (
              <button
                type="button"
                disabled={pending}
                onClick={() => onDelete(entry.id)}
                className="text-sm text-content-muted hover:text-error"
              >
                {messages.common.delete}
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
