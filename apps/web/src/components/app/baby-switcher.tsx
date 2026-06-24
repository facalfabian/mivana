'use client';

import { useTransition } from 'react';
import type { Baby } from '@baby-food/database-types';
import { setActiveBabyAction } from '@/server/context-actions';

export function BabySwitcher({ babies, activeBabyId }: { babies: Baby[]; activeBabyId: string }) {
  const [pending, startTransition] = useTransition();

  if (babies.length <= 1) {
    return <span className="text-base font-semibold text-content">{babies[0]?.name ?? ''}</span>;
  }

  return (
    <label className="flex items-center gap-2">
      <span className="sr-only">Baby auswählen</span>
      <select
        className="min-h-10 rounded-md border border-content-muted/30 bg-card px-3 text-base font-semibold text-content"
        value={activeBabyId}
        disabled={pending}
        onChange={(event) => {
          const id = event.target.value;
          startTransition(() => {
            void setActiveBabyAction(id);
          });
        }}
      >
        {babies.map((baby) => (
          <option key={baby.id} value={baby.id}>
            {baby.name}
          </option>
        ))}
      </select>
    </label>
  );
}
