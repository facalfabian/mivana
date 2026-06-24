'use client';

import { Suspense } from 'react';
import { DayNav } from './day-nav';

export function DayNavSuspense(props: { timeZone: string; selectedDay: string }) {
  return (
    <Suspense fallback={null}>
      <DayNav {...props} />
    </Suspense>
  );
}
