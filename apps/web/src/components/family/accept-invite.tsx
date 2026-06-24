'use client';

import { useTransition } from 'react';
import { acceptInvitationAction } from '@/server/member-actions';

export function AcceptInvite({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className="btn-primary w-full"
      disabled={pending}
      onClick={() => startTransition(() => acceptInvitationAction(token))}
    >
      {pending ? 'Wird angenommen …' : 'Einladung annehmen'}
    </button>
  );
}
