'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setBabyActiveAction } from '@/server/baby-actions';

export function ArchiveBabyButton({ id, isActive }: { id: string; isActive: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setBabyActiveAction(id, !isActive);
          router.refresh();
        })
      }
      className="btn-secondary text-sm"
    >
      {isActive ? 'Archivieren' : 'Reaktivieren'}
    </button>
  );
}
