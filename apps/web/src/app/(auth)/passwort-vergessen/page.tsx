'use client';

import Link from 'next/link';
import { useFormState } from 'react-dom';
import { resetPasswordAction, type AuthState } from '../actions';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { messages } from '@/lib/i18n';

const initialState: AuthState = {};

export default function ForgotPasswordPage() {
  const [state, formAction] = useFormState(resetPasswordAction, initialState);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">{messages.auth.resetPassword}</h1>
        <p className="mt-1 text-sm text-content-muted">
          Wir senden dir einen Link zum Zurücksetzen.
        </p>
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        <FormAlert message={state.error} />
        <FormAlert message={state.success} tone="success" />
        <div>
          <label className="label" htmlFor="email">
            {messages.auth.email}
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </div>
        <SubmitButton>{messages.auth.resetPassword}</SubmitButton>
      </form>

      <Link href="/login" className="text-sm text-secondary hover:underline">
        {messages.common.back}
      </Link>
    </div>
  );
}
