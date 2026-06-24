'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteHouseholdAction } from '@/server/account-actions';

export function DeleteHouseholdButton({ householdId }: { householdId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  if (!confirming) {
    return (
      <button type="button" className="btn-secondary text-danger" onClick={() => setConfirming(true)}>
        Haushalt löschen
      </button>
    );
  }

  return (
    <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm">
      <p className="mb-2 text-content">
        Der Haushalt und alle zugehörigen Daten werden endgültig gelöscht.
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          className="btn-primary bg-danger"
          onClick={() =>
            startTransition(async () => {
              await deleteHouseholdAction(householdId);
              router.push('/onboarding');
            })
          }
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
