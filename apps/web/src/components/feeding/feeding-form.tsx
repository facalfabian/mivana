'use client';

import { useMemo, useState } from 'react';
import { useFormState } from 'react-dom';
import { useRouter } from 'next/navigation';
import { FEED_TYPES, type FeedType } from '@baby-food/database-types';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { feedTypeLabel } from '@/lib/format';
import { messages } from '@/lib/i18n';
import type { ActionResult } from '@/server/feeding-actions';

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export interface FeedingFormDefaults {
  babyId: string;
  id?: string;
  occurredAt?: string;
  amountMl?: number;
  feedType?: FeedType;
  breastMilkMl?: number | null;
  formulaMl?: number | null;
  note?: string | null;
}

const initialState: ActionResult = { ok: false };

export function FeedingForm({
  action,
  defaults,
  submitLabel,
}: {
  action: (prev: ActionResult, formData: FormData) => Promise<ActionResult>;
  defaults: FeedingFormDefaults;
  submitLabel: string;
}) {
  const router = useRouter();
  const [state, formAction] = useFormState(action, initialState);
  const [feedType, setFeedType] = useState<FeedType>(defaults.feedType ?? 'formula');
  const [confirmFuture, setConfirmFuture] = useState(false);

  const defaultLocal = useMemo(
    () => toLocalInputValue(defaults.occurredAt ? new Date(defaults.occurredAt) : new Date()),
    [defaults.occurredAt],
  );
  const [occurredAtLocal, setOccurredAtLocal] = useState(defaultLocal);

  const occurredAtIso = useMemo(() => {
    const d = new Date(occurredAtLocal);
    return Number.isNaN(d.getTime()) ? '' : d.toISOString();
  }, [occurredAtLocal]);

  if (state.ok) {
    router.push('/uebersicht');
  }

  const showFutureConfirm = state.error === messages.feeding.futureConfirm;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="babyId" value={defaults.babyId} />
      {defaults.id && <input type="hidden" name="id" value={defaults.id} />}
      <input type="hidden" name="occurredAt" value={occurredAtIso} />
      <input type="hidden" name="confirmFuture" value={confirmFuture ? 'true' : 'false'} />

      <FormAlert message={showFutureConfirm ? undefined : state.error} />

      <div>
        <label className="label" htmlFor="amountMl">
          {messages.feeding.amount} (ml)
        </label>
        <input
          id="amountMl"
          name="amountMl"
          type="number"
          inputMode="numeric"
          min={1}
          required
          defaultValue={defaults.amountMl ?? ''}
          className="input text-metric"
        />
      </div>

      <fieldset>
        <legend className="label">{messages.feeding.type}</legend>
        <div className="grid grid-cols-2 gap-2">
          {FEED_TYPES.map((type) => (
            <label
              key={type}
              className={`flex min-h-12 cursor-pointer items-center justify-center rounded-md border px-3 text-center text-sm ${
                feedType === type
                  ? 'border-primary bg-primary/10 font-medium text-content'
                  : 'border-content-muted/30 text-content-muted'
              }`}
            >
              <input
                type="radio"
                name="feedType"
                value={type}
                className="sr-only"
                checked={feedType === type}
                onChange={() => setFeedType(type)}
              />
              {feedTypeLabel(type)}
            </label>
          ))}
        </div>
      </fieldset>

      {feedType === 'mixed' && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="breastMilkMl">
              {messages.feeding.breastMilkShare} (ml)
            </label>
            <input
              id="breastMilkMl"
              name="breastMilkMl"
              type="number"
              inputMode="numeric"
              min={0}
              defaultValue={defaults.breastMilkMl ?? ''}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="formulaMl">
              {messages.feeding.formulaShare} (ml)
            </label>
            <input
              id="formulaMl"
              name="formulaMl"
              type="number"
              inputMode="numeric"
              min={0}
              defaultValue={defaults.formulaMl ?? ''}
              className="input"
            />
          </div>
        </div>
      )}

      <div>
        <label className="label" htmlFor="occurredAtLocal">
          {messages.feeding.time}
        </label>
        <input
          id="occurredAtLocal"
          type="datetime-local"
          value={occurredAtLocal}
          onChange={(e) => setOccurredAtLocal(e.target.value)}
          className="input"
        />
      </div>

      <div>
        <label className="label" htmlFor="note">
          {messages.feeding.note} <span className="text-content-muted">({messages.common.optional})</span>
        </label>
        <textarea
          id="note"
          name="note"
          rows={2}
          maxLength={1000}
          defaultValue={defaults.note ?? ''}
          className="input py-3"
        />
      </div>

      {showFutureConfirm && (
        <div className="rounded-md border border-warning/40 bg-warning/10 p-3 text-sm text-content">
          <p>{messages.feeding.futureConfirm}</p>
          <label className="mt-2 flex items-center gap-2">
            <input
              type="checkbox"
              checked={confirmFuture}
              onChange={(e) => setConfirmFuture(e.target.checked)}
            />
            Ja, diese Uhrzeit ist korrekt.
          </label>
        </div>
      )}

      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
