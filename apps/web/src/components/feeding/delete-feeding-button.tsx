'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteFeedingAction } from '@/server/feeding-actions';
import { messages } from '@/lib/i18n';

export function DeleteFeedingButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="btn-secondary text-danger">
        {messages.common.delete}
      </button>
    );
  }

  return (
    <div className="rounded-md border border-danger/30 bg-danger/10 p-3 text-sm">
      <p className="mb-2 text-content">{messages.feeding.deleteConfirm}</p>
      <div className="flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await deleteFeedingAction(id);
              if (result.ok) router.push('/uebersicht');
            })
          }
          className="btn-primary bg-danger"
        >
          {messages.common.delete}
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="btn-secondary">
          {messages.common.cancel}
        </button>
      </div>
    </div>
  );
}
