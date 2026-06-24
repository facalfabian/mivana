'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useFormState } from 'react-dom';
import { signInAction, type AuthState } from '../actions';
import { SubmitButton } from '@/components/forms/submit-button';
import { FormAlert } from '@/components/forms/form-alert';
import { messages } from '@/lib/i18n';

const initialState: AuthState = {};

function LoginForm() {
  const [state, formAction] = useFormState(signInAction, initialState);
  const weiter = useSearchParams().get('weiter') ?? '/uebersicht';

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">{messages.auth.signIn}</h1>
        <p className="mt-1 text-sm text-content-muted">Schön, dass du wieder da bist.</p>
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="weiter" value={weiter} />
        <FormAlert message={state.error} />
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
            autoComplete="current-password"
            required
            className="input"
          />
        </div>
        <SubmitButton>{messages.auth.signIn}</SubmitButton>
      </form>

      <div className="flex justify-between text-sm">
        <Link href="/passwort-vergessen" className="text-secondary hover:underline">
          {messages.auth.forgotPassword}
        </Link>
        <Link href="/registrieren" className="text-secondary hover:underline">
          {messages.auth.signUp}
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
