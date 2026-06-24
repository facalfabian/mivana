'use client';

import { useFormState } from 'react-dom';
import { updatePasswordAction, type AuthState } from '../actions';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { messages } from '@/lib/i18n';

const initialState: AuthState = {};

export default function NewPasswordPage() {
  const [state, formAction] = useFormState(updatePasswordAction, initialState);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">Neues Passwort</h1>
        <p className="mt-1 text-sm text-content-muted">Wähle ein neues, sicheres Passwort.</p>
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        <FormAlert message={state.error} />
        <div>
          <label className="label" htmlFor="password">
            {messages.auth.password}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="input"
          />
        </div>
        <SubmitButton>{messages.common.save}</SubmitButton>
      </form>
    </div>
  );
}
