'use client';

import { useEffect, useState } from 'react';

/** Ruhiger Countdown bis zu einem Zielzeitpunkt (keine Alarmfarben). */
export function Countdown({ targetIso }: { targetIso: string }) {
  const target = new Date(targetIso).getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const diffMs = target - now;
  const overdue = diffMs <= 0;
  const totalMinutes = Math.floor(Math.abs(diffMs) / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  const text = `${hours > 0 ? `${hours} Std. ` : ''}${minutes} Min.`;

  return (
    <span className="text-metric tabular-nums text-content">
      {overdue ? `seit ${text}` : `in ${text}`}
    </span>
  );
}
