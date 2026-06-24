import { startOfDayInTimeZone, endOfDayInTimeZone } from '../time/timezone';

/** Tagesmengen & -anzahl, Tagesgrenzen anhand der Zeitzone. */

export interface FeedingLike {
  occurredAt: Date;
  amountMl: number;
}

export interface DailyTotals {
  totalMl: number;
  mealCount: number;
  dayStart: Date;
  dayEnd: Date;
}

/**
 * Summiert Mengen und zählt Mahlzeiten für den lokalen Tag von `reference`.
 * Tagesgrenzen werden in der angegebenen Zeitzone berechnet.
 */
export function computeDailyTotals(
  entries: readonly FeedingLike[],
  timeZone: string,
  reference: Date = new Date(),
): DailyTotals {
  const dayStart = startOfDayInTimeZone(reference, timeZone);
  const dayEnd = endOfDayInTimeZone(reference, timeZone);

  let totalMl = 0;
  let mealCount = 0;
  for (const entry of entries) {
    const t = entry.occurredAt.getTime();
    if (t >= dayStart.getTime() && t < dayEnd.getTime()) {
      totalMl += entry.amountMl;
      mealCount += 1;
    }
  }

  return { totalMl, mealCount, dayStart, dayEnd };
}

/** Findet die zeitlich letzte Mahlzeit bis `reference` (oder undefined). */
export function findLastFeeding<T extends FeedingLike>(
  entries: readonly T[],
  reference: Date = new Date(),
): T | undefined {
  let last: T | undefined;
  for (const entry of entries) {
    if (entry.occurredAt.getTime() <= reference.getTime()) {
      if (!last || entry.occurredAt.getTime() > last.occurredAt.getTime()) {
        last = entry;
      }
    }
  }
  return last;
}
