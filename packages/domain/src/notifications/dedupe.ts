import { getZonedParts } from '../time/timezone';

/** Deduplizierung & Quiet Hours für Benachrichtigungen. */

/**
 * Baut einen stabilen Deduplizierungs-Schlüssel. Gleiche Mahlzeit-Erinnerung
 * (Baby + Typ + geplante Minute) erzeugt denselben Key -> keine Doppeljobs.
 */
export function buildDeduplicationKey(
  babyId: string,
  notificationType: string,
  scheduledFor: Date,
): string {
  const minuteIso = new Date(Math.floor(scheduledFor.getTime() / 60000) * 60000).toISOString();
  return `${babyId}:${notificationType}:${minuteIso}`;
}

function toMinutesOfDay(value: string): number {
  const [h, m] = value.split(':');
  return Number(h ?? 0) * 60 + Number(m ?? 0);
}

/**
 * Prüft, ob eine Minute-des-Tages innerhalb der Quiet Hours liegt.
 * Unterstützt über Mitternacht laufende Zeiträume (z. B. 22:00–07:00).
 */
export function isWithinQuietHoursMinutes(
  minuteOfDay: number,
  startMinute: number,
  endMinute: number,
): boolean {
  if (startMinute === endMinute) return false; // leerer Bereich
  if (startMinute < endMinute) {
    return minuteOfDay >= startMinute && minuteOfDay < endMinute;
  }
  // Wrap über Mitternacht
  return minuteOfDay >= startMinute || minuteOfDay < endMinute;
}

/**
 * Quiet-Hours-Prüfung für einen Zeitpunkt in einer Zeitzone.
 * `start`/`end` als "HH:MM"; null = keine Quiet Hours.
 */
export function isWithinQuietHours(
  at: Date,
  timeZone: string,
  start: string | null,
  end: string | null,
): boolean {
  if (!start || !end) return false;
  const parts = getZonedParts(at, timeZone);
  const minuteOfDay = parts.hour * 60 + parts.minute;
  return isWithinQuietHoursMinutes(minuteOfDay, toMinutesOfDay(start), toMinutesOfDay(end));
}
