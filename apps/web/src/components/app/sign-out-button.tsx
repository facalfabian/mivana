'use client';

import { signOutAction } from '@/app/(auth)/actions';
import { messages } from '@/lib/i18n';

export function SignOutButton() {
  return (
    <form action={signOutAction}>
      <button type="submit" className="btn-secondary w-full">
        {messages.auth.signOut}
      </button>
    </form>
  );
}
