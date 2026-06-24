'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { messages } from '@/lib/i18n';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseDay(day: string | null, timeZone: string): Date {
  if (day && /^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return new Date(`${day}T12:00:00`);
  }
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return new Date(`${fmt.format(new Date())}T12:00:00`);
}

export function DayNav({ timeZone, selectedDay }: { timeZone: string; selectedDay: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = parseDay(selectedDay, timeZone);

  const label = new Intl.DateTimeFormat('de-DE', {
    timeZone,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(current);

  const todayIso = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  function navigate(offsetDays: number) {
    const next = new Date(current);
    next.setDate(next.getDate() + offsetDays);
    const params = new URLSearchParams(searchParams.toString());
    params.set('tag', toIsoDate(next));
    router.push(`/uebersicht?${params.toString()}`);
  }

  function goToday() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete('tag');
    router.push(`/uebersicht?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => navigate(-1)} className="btn-secondary min-h-10 px-3">
          ‹
        </button>
        <span className="text-sm font-medium text-content">{label}</span>
        <button type="button" onClick={() => navigate(1)} className="btn-secondary min-h-10 px-3">
          ›
        </button>
      </div>
      {selectedDay !== todayIso && (
        <button type="button" onClick={goToday} className="text-sm text-secondary hover:underline">
          {messages.feeding.today}
        </button>
      )}
    </div>
  );
}
