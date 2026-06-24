'use client';

import { useEffect } from 'react';
import { useFormState } from 'react-dom';
import { useRouter } from 'next/navigation';
import { savePreferencesAction } from '@/server/notification-actions';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { messages } from '@/lib/i18n';
import type { ActionResult } from '@/server/feeding-actions';

const initialState: ActionResult = { ok: false };

export interface PreferenceDefaults {
  remindersEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  reminderMinutesBefore: number;
}

export function PreferencesForm({ defaults }: { defaults: PreferenceDefaults }) {
  const router = useRouter();
  const [state, formAction] = useFormState(savePreferencesAction, initialState);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormAlert message={state.error} />
      {state.ok && <FormAlert message="Gespeichert." tone="success" />}

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          name="remindersEnabled"
          value="true"
          defaultChecked={defaults.remindersEnabled}
        />
        <span className="text-sm text-content">Erinnerungen an Mahlzeiten erhalten</span>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="quietStart">
            Ruhezeit von
          </label>
          <input
            id="quietStart"
            name="quietStart"
            type="time"
            defaultValue={defaults.quietStart}
            className="input"
          />
        </div>
        <div>
          <label className="label" htmlFor="quietEnd">
            Ruhezeit bis
          </label>
          <input
            id="quietEnd"
            name="quietEnd"
            type="time"
            defaultValue={defaults.quietEnd}
            className="input"
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="reminderMinutesBefore">
          Vorlauf (Minuten)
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

      <SubmitButton>{messages.common.save}</SubmitButton>
    </form>
  );
}
