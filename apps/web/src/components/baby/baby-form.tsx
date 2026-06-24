'use client';

import { useEffect, useState } from 'react';
import { useFormState } from 'react-dom';
import { useRouter } from 'next/navigation';
import type { Baby, GrowthMeasurement } from '@baby-food/database-types';
import { gramsToKg, mmToCm } from '@baby-food/validation';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { createBabyAction, updateBabyAction } from '@/server/baby-actions';
import { messages } from '@/lib/i18n';
import type { ActionResult } from '@/server/feeding-actions';

const initialState: ActionResult = { ok: false };

const sexOptions = [
  { value: 'female', label: messages.growth.sexFemale },
  { value: 'male', label: messages.growth.sexMale },
  { value: 'intersex', label: messages.growth.sexIntersex },
  { value: 'unspecified', label: messages.growth.sexUnspecified },
];

export function BabyForm({
  householdId,
  baby,
  birthMeasurement,
  onDone,
}: {
  householdId: string;
  baby?: Baby;
  birthMeasurement?: GrowthMeasurement | null;
  onDone?: () => void;
}) {
  const router = useRouter();
  const action = baby ? updateBabyAction : createBabyAction;
  const [state, formAction] = useFormState(action, initialState);

  const [birthWeightUnknown, setBirthWeightUnknown] = useState(
    baby ? birthMeasurement?.weight_grams == null : false,
  );
  const [birthLengthUnknown, setBirthLengthUnknown] = useState(
    baby ? birthMeasurement?.length_millimeters == null : false,
  );

  const browserTz =
    typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'Europe/Berlin';

  useEffect(() => {
    if (state.ok) {
      router.refresh();
      onDone?.();
    }
  }, [state.ok, router, onDone]);

  const defaultWeightKg =
    birthMeasurement?.weight_grams != null ? gramsToKg(birthMeasurement.weight_grams) : '';
  const defaultLengthCm =
    birthMeasurement?.length_millimeters != null
      ? mmToCm(birthMeasurement.length_millimeters)
      : '';
  const defaultHeadCm =
    birthMeasurement?.head_circumference_millimeters != null
      ? mmToCm(birthMeasurement.head_circumference_millimeters)
      : '';

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {baby ? (
        <input type="hidden" name="id" value={baby.id} />
      ) : (
        <input type="hidden" name="householdId" value={householdId} />
      )}
      <FormAlert message={state.error} />

      <div>
        <label className="label" htmlFor="name">
          Name des Babys
        </label>
        <input id="name" name="name" required defaultValue={baby?.name ?? ''} className="input" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="dateOfBirth">
            Geburtsdatum
          </label>
          <input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            required
            defaultValue={baby?.date_of_birth ?? ''}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="sexAtBirth">
            {messages.growth.sexAtBirth}
          </label>
          <select
            id="sexAtBirth"
            name="sexAtBirth"
            required
            defaultValue={baby?.sex_at_birth ?? 'unspecified'}
            className="input"
          >
            {sexOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-content-muted">{messages.growth.sexAtBirthHint}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="birthWeight">
            {messages.growth.birthWeight}
          </label>
          <div className="flex gap-2">
            <input
              id="birthWeight"
              name="birthWeight"
              type="number"
              step="0.01"
              min={0.2}
              disabled={birthWeightUnknown}
              defaultValue={defaultWeightKg}
              className="input flex-1"
            />
            <select name="birthWeightUnit" defaultValue="kg" className="input w-20">
              <option value="kg">kg</option>
              <option value="g">g</option>
            </select>
          </div>
          <label className="mt-2 flex items-center gap-2 text-sm text-content-muted">
            <input
              type="checkbox"
              name="birthWeightUnknown"
              value="true"
              checked={birthWeightUnknown}
              onChange={(e) => setBirthWeightUnknown(e.target.checked)}
            />
            {messages.growth.unknownLater}
          </label>
        </div>
        <div>
          <label className="label" htmlFor="birthLengthCm">
            {messages.growth.birthLength}
          </label>
          <input
            id="birthLengthCm"
            name="birthLengthCm"
            type="number"
            step="0.1"
            min={30}
            max={120}
            disabled={birthLengthUnknown}
            defaultValue={defaultLengthCm}
            className="input"
          />
          <label className="mt-2 flex items-center gap-2 text-sm text-content-muted">
            <input
              type="checkbox"
              name="birthLengthUnknown"
              value="true"
              checked={birthLengthUnknown}
              onChange={(e) => setBirthLengthUnknown(e.target.checked)}
            />
            {messages.growth.unknownLater}
          </label>
        </div>
      </div>

      <div>
        <label className="label" htmlFor="birthHeadCm">
          {messages.growth.birthHead}{' '}
          <span className="text-content-muted">({messages.common.optional})</span>
        </label>
        <input
          id="birthHeadCm"
          name="birthHeadCm"
          type="number"
          step="0.1"
          min={25}
          max={65}
          defaultValue={defaultHeadCm}
          className="input"
        />
      </div>

      <details className="rounded-md border border-content-muted/20 p-4">
        <summary className="cursor-pointer text-sm font-medium text-content">
          Frühgeburtlichkeit ({messages.common.optional})
        </summary>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="gestationalAgeWeeks">
              {messages.growth.gestationalWeeks}
            </label>
            <input
              id="gestationalAgeWeeks"
              name="gestationalAgeWeeks"
              type="number"
              min={20}
              max={45}
              defaultValue={baby?.gestational_age_weeks ?? ''}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="gestationalAgeDays">
              {messages.growth.gestationalDays}
            </label>
            <input
              id="gestationalAgeDays"
              name="gestationalAgeDays"
              type="number"
              min={0}
              max={6}
              defaultValue={baby?.gestational_age_days ?? ''}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="estimatedDueDate">
              {messages.growth.estimatedDueDate}
            </label>
            <input
              id="estimatedDueDate"
              name="estimatedDueDate"
              type="date"
              defaultValue={baby?.estimated_due_date ?? ''}
              className="input"
            />
          </div>
        </div>
      </details>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="targetDailyMl">
            Tagesziel ml <span className="text-content-muted">({messages.common.optional})</span>
          </label>
          <input
            id="targetDailyMl"
            name="targetDailyMl"
            type="number"
            min={1}
            defaultValue={baby?.target_daily_ml ?? ''}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="timezone">
            Zeitzone
          </label>
          <input
            id="timezone"
            name="timezone"
            defaultValue={baby?.timezone ?? browserTz}
            className="input"
          />
        </div>
      </div>

      <SubmitButton>{messages.common.save}</SubmitButton>
    </form>
  );
}
