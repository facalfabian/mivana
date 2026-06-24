/** Intervall-Planung: nächste Mahlzeit ab der letzten tatsächlichen Mahlzeit. */

export interface IntervalScheduleInput {
  /** Zeitpunkt, ab dem gerechnet wird (z. B. letzte tatsächliche Mahlzeit). */
  anchor: Date;
  /** Intervall in Minuten (> 0). */
  intervalMinutes: number;
  /** Vorlauf der Erinnerung in Minuten (>= 0). */
  reminderMinutesBefore?: number;
}

export interface NextFeedingResult {
  /** Geplanter Zeitpunkt der nächsten Mahlzeit. */
  nextFeedingAt: Date;
  /** Zeitpunkt, zu dem die Erinnerung ausgelöst werden soll. */
  reminderAt: Date;
}

/**
 * Berechnet die nächste Mahlzeit im Intervallmodus.
 * Wirft bei ungültigem Intervall (rein defensiv, keine Medizin).
 */
export function computeNextFeeding(input: IntervalScheduleInput): NextFeedingResult {
  const { anchor, intervalMinutes, reminderMinutesBefore = 0 } = input;
  if (!Number.isFinite(intervalMinutes) || intervalMinutes <= 0) {
    throw new RangeError('intervalMinutes muss grösser als 0 sein.');
  }
  if (reminderMinutesBefore < 0) {
    throw new RangeError('reminderMinutesBefore darf nicht negativ sein.');
  }
  const nextFeedingAt = new Date(anchor.getTime() + intervalMinutes * 60_000);
  const reminderAt = new Date(nextFeedingAt.getTime() - reminderMinutesBefore * 60_000);
  return { nextFeedingAt, reminderAt };
}

/**
 * Nächster Intervall-Slot ab einem festen Startzeitpunkt (ohne letzte Mahlzeit).
 * Beispiel: Start 08:00, Intervall 3 h → 08:00, 11:00, 14:00 …
 */
export function computeNextIntervalSlot(
  intervalStartAt: Date,
  intervalMinutes: number,
  now: Date,
  reminderMinutesBefore = 0,
): NextFeedingResult {
  if (!Number.isFinite(intervalMinutes) || intervalMinutes <= 0) {
    throw new RangeError('intervalMinutes muss grösser als 0 sein.');
  }
  const intervalMs = intervalMinutes * 60_000;

  let nextFeedingAt: Date;
  if (now.getTime() <= intervalStartAt.getTime()) {
    nextFeedingAt = intervalStartAt;
  } else {
    const elapsed = now.getTime() - intervalStartAt.getTime();
    const slotsPassed = Math.ceil(elapsed / intervalMs);
    nextFeedingAt = new Date(intervalStartAt.getTime() + slotsPassed * intervalMs);
  }

  const reminderAt = new Date(nextFeedingAt.getTime() - reminderMinutesBefore * 60_000);
  return { nextFeedingAt, reminderAt };
}

export interface IntervalScheduleNextInput {
  lastFeedingAt: Date | null;
  intervalStartAt: Date | null;
  intervalMinutes: number;
  now: Date;
  reminderMinutesBefore?: number;
}

/**
 * Nächste Mahlzeit im Intervallmodus:
 * – mit letzter Mahlzeit: ab dieser + Intervall
 * – ohne letzte Mahlzeit, mit Startzeit: nächster Slot ab Start
 * – sonst: ab jetzt + Intervall
 */
export function computeIntervalScheduleNext(input: IntervalScheduleNextInput): NextFeedingResult {
  const { lastFeedingAt, intervalStartAt, intervalMinutes, now, reminderMinutesBefore = 0 } =
    input;

  if (lastFeedingAt) {
    return computeNextFeeding({
      anchor: lastFeedingAt,
      intervalMinutes,
      reminderMinutesBefore,
    });
  }

  if (intervalStartAt) {
    return computeNextIntervalSlot(intervalStartAt, intervalMinutes, now, reminderMinutesBefore);
  }

  return computeNextFeeding({ anchor: now, intervalMinutes, reminderMinutesBefore });
}

/**
 * Verschiebt eine Erinnerung um `byMinutes` (Snooze).
 */
export function snoozeReminder(reminderAt: Date, byMinutes: number): Date {
  if (byMinutes <= 0) throw new RangeError('byMinutes muss grösser als 0 sein.');
  return new Date(reminderAt.getTime() + byMinutes * 60_000);
}
