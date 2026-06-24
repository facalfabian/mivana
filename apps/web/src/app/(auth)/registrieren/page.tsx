'use client';

import Link from 'next/link';
import { useFormState } from 'react-dom';
import { signUpAction, type AuthState } from '../actions';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { messages } from '@/lib/i18n';

const initialState: AuthState = {};

export default function RegisterPage() {
  const [state, formAction] = useFormState(signUpAction, initialState);

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">{messages.auth.signUp}</h1>
        <p className="mt-1 text-sm text-content-muted">In wenigen Schritten startklar.</p>
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        <FormAlert message={state.error} />
        <div>
          <label className="label" htmlFor="displayName">
            Name <span className="text-content-muted">({messages.common.optional})</span>
          </label>
          <input id="displayName" name="displayName" type="text" autoComplete="name" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="email">
            {messages.auth.email}
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required className="input" />
        </div>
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
          <p className="mt-1 text-xs text-content-muted">Mindestens 8 Zeichen.</p>
        </div>
        <SubmitButton>{messages.auth.signUp}</SubmitButton>
      </form>

      <p className="text-sm text-content-muted">
        Bereits ein Konto?{' '}
        <Link href="/login" className="text-secondary hover:underline">
          {messages.auth.signIn}
        </Link>
      </p>
    </div>
  );
}
