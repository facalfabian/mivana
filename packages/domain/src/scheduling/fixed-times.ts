import { getZonedParts, zonedTimeToUtc } from '../time/timezone';

/** Planung über feste Uhrzeiten je Wochentag. */

export interface FixedTime {
  /** Lokale Uhrzeit als "HH:MM" oder "HH:MM:SS". */
  localTime: string;
  /** Wochentage (0=So .. 6=Sa). Leer = jeden Tag. */
  daysOfWeek: readonly number[];
}

function parseLocalTime(value: string): { hour: number; minute: number; second: number } {
  const [h, m, s] = value.split(':');
  return {
    hour: Number(h ?? 0),
    minute: Number(m ?? 0),
    second: Number(s ?? 0),
  };
}

/**
 * Ermittelt die nächste feste Uhrzeit strikt nach `from`.
 * Sucht bis zu 8 Tage in die Zukunft (deckt Wochenrhythmus ab).
 */
export function computeNextFixedTime(
  times: readonly FixedTime[],
  timeZone: string,
  from: Date = new Date(),
): Date | undefined {
  if (times.length === 0) return undefined;

  let best: Date | undefined;
  for (let offset = 0; offset <= 8; offset += 1) {
    const probe = new Date(from.getTime() + offset * 24 * 60 * 60 * 1000);
    const parts = getZonedParts(probe, timeZone);

    for (const time of times) {
      const appliesToday = time.daysOfWeek.length === 0 || time.daysOfWeek.includes(parts.weekday);
      if (!appliesToday) continue;

      const { hour, minute, second } = parseLocalTime(time.localTime);
      const candidate = zonedTimeToUtc(
        parts.year,
        parts.month,
        parts.day,
        hour,
        minute,
        second,
        timeZone,
      );
      if (candidate.getTime() > from.getTime()) {
        if (!best || candidate.getTime() < best.getTime()) best = candidate;
      }
    }

    if (best) return best;
  }

  return best;
}
