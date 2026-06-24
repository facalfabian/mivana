/** Reine Dauer-/Formatierungshelfer (Tonalität: ruhig, nicht wertend). */

export interface HoursMinutes {
  hours: number;
  minutes: number;
}

/** Zerlegt eine Differenz (ms) in volle Stunden und Minuten (>= 0). */
export function splitDuration(ms: number): HoursMinutes {
  const safe = Math.max(0, ms);
  const totalMinutes = Math.floor(safe / 60000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

/** Differenz zwischen zwei Zeitpunkten als Stunden/Minuten. */
export function durationBetween(from: Date, to: Date): HoursMinutes {
  return splitDuration(to.getTime() - from.getTime());
}

/** Formatiert eine lokale Uhrzeit (HH:MM) für eine Zeitzone. */
export function formatClock(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('de-DE', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}
