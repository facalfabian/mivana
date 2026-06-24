'use client';

import { useState, useTransition } from 'react';
import { deleteAccountAction } from '@/server/account-actions';

export function DeleteAccountButton() {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button type="button" className="btn-secondary text-danger" onClick={() => setConfirming(true)}>
        Konto löschen
      </button>
    );
  }

  return (
    <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm">
      <p className="mb-2 text-content">
        Dein Konto wird endgültig gelöscht. Dies kann nicht rückgängig gemacht werden.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          className="btn-primary bg-danger"
          onClick={() => startTransition(() => deleteAccountAction())}
        >
          Endgültig löschen
        </button>
        <button type="button" className="btn-secondary" onClick={() => setConfirming(false)}>
          Abbrechen
        </button>
      </div>
    </div>
  );
}
