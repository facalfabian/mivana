'use client';

import { useEffect, useState } from 'react';
import { useFormState } from 'react-dom';
import { useRouter } from 'next/navigation';
import { MEASUREMENT_CONTEXTS } from '@baby-food/database-types';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { createGrowthMeasurementAction } from '@/server/growth-actions';
import { messages } from '@/lib/i18n';
import type { ActionResult } from '@/server/feeding-actions';

const initialState: ActionResult = { ok: false };

const contextLabels: Record<(typeof MEASUREMENT_CONTEXTS)[number], string> = {
  birth: messages.growth.contextBirth,
  home: messages.growth.contextHome,
  pediatrician: messages.growth.contextPediatrician,
  midwife: messages.growth.contextMidwife,
  hospital: messages.growth.contextHospital,
  other: messages.growth.contextOther,
};

function todayLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function GrowthForm({ babyId }: { babyId: string }) {
  const router = useRouter();
  const [state, formAction] = useFormState(createGrowthMeasurementAction, initialState);
  const [confirmFuture, setConfirmFuture] = useState(false);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="babyId" value={babyId} />
      {confirmFuture && <input type="hidden" name="confirmFutureDate" value="true" />}
      <FormAlert message={state.error} />

      <div>
        <label className="label" htmlFor="measuredOn">
          {messages.growth.measuredOn}
        </label>
        <input
          id="measuredOn"
          name="measuredOn"
          type="date"
          required
          defaultValue={todayLocal()}
          className="input"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="weight">
            {messages.growth.weight}
          </label>
          <div className="flex gap-2">
            <input id="weight" name="weight" type="number" step="0.01" min={0.2} className="input flex-1" />
            <select name="weightUnit" defaultValue="kg" className="input w-20">
              <option value="kg">kg</option>
              <option value="g">g</option>
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="lengthCm">
            {messages.growth.lengthCm}
          </label>
          <input id="lengthCm" name="lengthCm" type="number" step="0.1" min={30} max={120} className="input" />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="headCm">
            {messages.growth.headCm}{' '}
            <span className="text-content-muted">({messages.common.optional})</span>
          </label>
          <input id="headCm" name="headCm" type="number" step="0.1" min={25} max={65} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="measurementContext">
            {messages.growth.context}{' '}
            <span className="text-content-muted">({messages.common.optional})</span>
          </label>
          <select id="measurementContext" name="measurementContext" defaultValue="home" className="input">
            {MEASUREMENT_CONTEXTS.filter((c) => c !== 'birth').map((c) => (
              <option key={c} value={c}>
                {contextLabels[c]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="note">
          {messages.feeding.note}{' '}
          <span className="text-content-muted">({messages.common.optional})</span>
        </label>
        <input id="note" name="note" type="text" maxLength={1000} className="input" />
      </div>

      <label className="flex items-center gap-2 text-sm text-content-muted">
        <input
          type="checkbox"
          checked={confirmFuture}
          onChange={(e) => setConfirmFuture(e.target.checked)}
        />
        {messages.growth.futureDateConfirm}
      </label>

      <SubmitButton>{messages.growth.add}</SubmitButton>
    </form>
  );
}
