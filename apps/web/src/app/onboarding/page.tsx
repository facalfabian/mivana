'use client';

import { useState } from 'react';
import { useFormState } from 'react-dom';
import { completeOnboardingAction } from '@/server/household-actions';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { ThemeToggle } from '@/components/theme-toggle';
import { messages } from '@/lib/i18n';
import type { ActionResult } from '@/server/feeding-actions';

const initialState: ActionResult = { ok: false };

const reminderModes = [
  { value: 'interval', label: 'Im Intervall (z. B. alle 3 Stunden)' },
  { value: 'fixed_times', label: 'Zu festen Uhrzeiten' },
  { value: 'manual', label: 'Manuell planen' },
  { value: '', label: 'Später entscheiden' },
];

export default function OnboardingPage() {
  const [state, formAction] = useFormState(completeOnboardingAction, initialState);
  const [reminderMode, setReminderMode] = useState('interval');

  const browserTz =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'Europe/Berlin';

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-8">
      <header className="flex items-center justify-between">
        <span className="text-lg font-semibold text-primary">{messages.common.appName}</span>
        <ThemeToggle />
      </header>

      <main className="flex flex-1 flex-col justify-center py-8">
        <h1 className="text-2xl font-semibold">Willkommen</h1>
        <p className="mt-1 text-sm text-content-muted">
          In wenigen Schritten ist alles eingerichtet. Du kannst später jederzeit Anpassungen
          vornehmen.
        </p>

        <form action={formAction} className="mt-6 flex flex-col gap-5">
          <input type="hidden" name="timezone" value={browserTz} />
          <FormAlert message={state.error} />

          <section className="card flex flex-col gap-3 p-5">
            <h2 className="text-sm font-medium text-content-muted">1. Haushalt</h2>
            <div>
              <label className="label" htmlFor="householdName">
                {messages.household.name}
              </label>
              <input
                id="householdName"
                name="householdName"
                required
                defaultValue="Unsere Familie"
                className="input"
              />
            </div>
          </section>

          <section className="card flex flex-col gap-3 p-5">
            <h2 className="text-sm font-medium text-content-muted">2. Baby</h2>
            <div>
              <label className="label" htmlFor="babyName">
                Name des Babys
              </label>
              <input id="babyName" name="babyName" required className="input" />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="dateOfBirth">
                  Geburtsdatum
                </label>
                <input id="dateOfBirth" name="dateOfBirth" type="date" required className="input" />
              </div>
              <div>
                <label className="label" htmlFor="sexAtBirth">
                  Geschlecht bei Geburt
                </label>
                <select id="sexAtBirth" name="sexAtBirth" required defaultValue="unspecified" className="input">
                  <option value="female">Weiblich</option>
                  <option value="male">Männlich</option>
                  <option value="intersex">Intergeschlechtlich</option>
                  <option value="unspecified">Keine Angabe</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="birthWeight">
                  Geburtsgewicht
                </label>
                <div className="flex gap-2">
                  <input id="birthWeight" name="birthWeight" type="number" step="0.01" className="input flex-1" />
                  <select name="birthWeightUnit" defaultValue="kg" className="input w-20">
                    <option value="kg">kg</option>
                    <option value="g">g</option>
                  </select>
                </div>
                <label className="mt-2 flex items-center gap-2 text-sm text-content-muted">
                  <input type="checkbox" name="birthWeightUnknown" value="true" />
                  Weiss ich nicht
                </label>
              </div>
              <div>
                <label className="label" htmlFor="birthLengthCm">
                  Geburtsgrösse (cm)
                </label>
                <input id="birthLengthCm" name="birthLengthCm" type="number" step="0.1" className="input" />
                <label className="mt-2 flex items-center gap-2 text-sm text-content-muted">
                  <input type="checkbox" name="birthLengthUnknown" value="true" />
                  Weiss ich nicht
                </label>
              </div>
            </div>
          </section>

          <section className="card flex flex-col gap-3 p-5">
            <h2 className="text-sm font-medium text-content-muted">3. Erinnerungsart</h2>
            <div className="flex flex-col gap-2">
              {reminderModes.map((mode) => (
                <label
                  key={mode.value || 'none'}
                  className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-4 ${
                    reminderMode === mode.value
                      ? 'border-primary bg-primary/10'
                      : 'border-content-muted/30'
                  }`}
                >
                  <input
                    type="radio"
                    name="reminderMode"
                    value={mode.value}
                    checked={reminderMode === mode.value}
                    onChange={() => setReminderMode(mode.value)}
                  />
                  <span className="text-sm text-content">{mode.label}</span>
                </label>
              ))}
            </div>

            {reminderMode === 'interval' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="intervalMinutes">
                    Intervall (Min.)
                  </label>
                  <input
                    id="intervalMinutes"
                    name="intervalMinutes"
                    type="number"
                    min={15}
                    defaultValue={180}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="reminderMinutesBefore">
                    Vorlauf (Min.)
                  </label>
                  <input
                    id="reminderMinutesBefore"
                    name="reminderMinutesBefore"
                    type="number"
                    min={0}
                    defaultValue={10}
                    className="input"
                  />
                </div>
              </div>
            )}
          </section>

          <SubmitButton>Einrichtung abschliessen</SubmitButton>
        </form>
      </main>
    </div>
  );
}
