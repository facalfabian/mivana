'use client';

import { useEffect, useMemo, useState } from 'react';
import { useFormState } from 'react-dom';
import { useRouter } from 'next/navigation';
import type { ScheduleMode } from '@baby-food/database-types';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { saveScheduleAction } from '@/server/schedule-actions';
import { messages } from '@/lib/i18n';
import type { ActionResult } from '@/server/feeding-actions';

const initialState: ActionResult = { ok: false };

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

function defaultIntervalStart(iso: string | null): string {
  if (iso) return toLocalInputValue(new Date(iso));
  const d = new Date();
  d.setHours(8, 0, 0, 0);
  return toLocalInputValue(d);
}

const weekdays = [
  { value: 1, label: 'Mo' },
  { value: 2, label: 'Di' },
  { value: 3, label: 'Mi' },
  { value: 4, label: 'Do' },
  { value: 5, label: 'Fr' },
  { value: 6, label: 'Sa' },
  { value: 0, label: 'So' },
];

export interface ScheduleDefaults {
  babyId: string;
  mode: ScheduleMode;
  intervalMinutes: number | null;
  intervalStartAt: string | null;
  reminderMinutesBefore: number;
  reminderEnabled: boolean;
  times: { localTime: string; daysOfWeek: number[] }[];
}

export function ScheduleForm({ defaults }: { defaults: ScheduleDefaults }) {
  const router = useRouter();
  const [state, formAction] = useFormState(saveScheduleAction, initialState);
  const [mode, setMode] = useState<ScheduleMode>(defaults.mode);
  const [times, setTimes] = useState<string[]>(
    defaults.times.length > 0 ? defaults.times.map((t) => t.localTime.slice(0, 5)) : ['08:00'],
  );
  const [days, setDays] = useState<number[]>(
    defaults.times[0]?.daysOfWeek ?? [1, 2, 3, 4, 5, 6, 0],
  );
  const [intervalStartLocal, setIntervalStartLocal] = useState(() =>
    defaultIntervalStart(defaults.intervalStartAt),
  );
  const intervalStartIso = useMemo(() => {
    const d = new Date(intervalStartLocal);
    return Number.isNaN(d.getTime()) ? '' : d.toISOString();
  }, [intervalStartLocal]);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  function toggleDay(value: number) {
    setDays((prev) => (prev.includes(value) ? prev.filter((d) => d !== value) : [...prev, value]));
  }

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <input type="hidden" name="babyId" value={defaults.babyId} />
      <input type="hidden" name="mode" value={mode} />
      {mode === 'fixed_times' &&
        days.map((d) => <input key={d} type="hidden" name="dayOfWeek" value={d} />)}
      <FormAlert message={state.error} />
      {state.ok && <FormAlert message="Gespeichert." tone="success" />}

      <fieldset className="flex flex-col gap-2">
        <legend className="label">Planungsart</legend>
        {(
          [
            { v: 'interval', l: 'Intervall' },
            { v: 'fixed_times', l: 'Feste Uhrzeiten' },
            { v: 'manual', l: 'Manuell' },
          ] as const
        ).map((opt) => (
          <label
            key={opt.v}
            className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-4 ${
              mode === opt.v ? 'border-primary bg-primary/10' : 'border-content-muted/30'
            }`}
          >
            <input
              type="radio"
              name="modeRadio"
              checked={mode === opt.v}
              onChange={() => setMode(opt.v)}
            />
            <span className="text-sm text-content">{opt.l}</span>
          </label>
        ))}
      </fieldset>

      {mode === 'interval' && (
        <div className="flex flex-col gap-4">
          <div>
            <label className="label" htmlFor="intervalStartLocal">
              Start des Intervalls
            </label>
            <input
              id="intervalStartLocal"
              type="datetime-local"
              value={intervalStartLocal}
              onChange={(e) => setIntervalStartLocal(e.target.value)}
              className="input"
              required
            />
            <input type="hidden" name="intervalStartAt" value={intervalStartIso} />
            <p className="mt-1 text-xs text-content-muted">
              Ab dieser Uhrzeit werden die Mahlzeiten geplant (z. B. Start 08:00, Intervall 3 h →
              08:00, 11:00, 14:00 …). Nach einer erfassten Mahlzeit gilt deren Zeitpunkt.
            </p>
          </div>
          <div>
            <label className="label" htmlFor="intervalMinutes">
              Intervall (Minuten)
            </label>
            <input
              id="intervalMinutes"
              name="intervalMinutes"
              type="number"
              min={15}
              defaultValue={defaults.intervalMinutes ?? 180}
              className="input"
            />
          </div>
        </div>
      )}

      {mode === 'fixed_times' && (
        <div className="flex flex-col gap-3">
          <span className="label">Feste Uhrzeiten</span>
          {times.map((time, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="time"
                name="fixedTime"
                value={time}
                onChange={(e) =>
                  setTimes((prev) => prev.map((t, i) => (i === idx ? e.target.value : t)))
                }
                className="input"
              />
              {times.length > 1 && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setTimes((prev) => prev.filter((_, i) => i !== idx))}
                >
                  Entfernen
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="btn-secondary self-start text-sm"
            onClick={() => setTimes((prev) => [...prev, '12:00'])}
          >
            Uhrzeit hinzufügen
          </button>

          <div>
            <span className="label">Wochentage</span>
            <div className="flex flex-wrap gap-2">
              {weekdays.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => toggleDay(d.value)}
                  className={`min-h-10 rounded-md border px-3 text-sm ${
                    days.includes(d.value)
                      ? 'border-primary bg-primary/10 text-content'
                      : 'border-content-muted/30 text-content-muted'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {mode === 'manual' && (
        <p className="text-sm text-content-muted">
          Bei manueller Planung legst du die nächste Mahlzeit jeweils direkt in der Übersicht fest.
        </p>
      )}

      <div className="flex flex-col gap-3 border-t border-content-muted/15 pt-4">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="reminderEnabled"
            value="true"
            defaultChecked={defaults.reminderEnabled}
          />
          <span className="text-sm text-content">Erinnerungen aktiv</span>
        </label>
        <div>
          <label className="label" htmlFor="reminderMinutesBefore">
            Erinnerung vorher (Minuten)
          </label>
          <input
            id="reminderMinutesBefore"
            name="reminderMinutesBefore"
            type="number"
            min={0}
            max={240}
            defaultValue={defaults.reminderMinutesBefore}
            className="input"
          />
        </div>
      </div>

      <SubmitButton>{messages.common.save}</SubmitButton>
    </form>
  );
}
