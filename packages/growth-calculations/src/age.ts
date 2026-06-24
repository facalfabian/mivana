import type { CorrectedAgeInput, CorrectedAgeResult } from './types';

/** Durchschnittliche Tage pro Monat (gregorianisch) – WHO/CDC-Konvention. */
export const DAYS_PER_MONTH = 30.4375;

/** Reguläre Schwangerschaftsdauer in Tagen (40 Wochen). */
export const TERM_GESTATION_DAYS = 280;

/** Schwelle für Frühgeburtlichkeit in Tagen (< 37 vollendete Wochen). */
export const PRETERM_THRESHOLD_DAYS = 259;

/**
 * Normalisiert ein Datum (oder ISO-Datumsstring) auf UTC-Mitternacht.
 * Für Wachstumsmessungen wird ausschliesslich mit Datum (ohne Uhrzeit) gerechnet.
 */
function toUtcMidnight(value: string | Date): number {
  if (typeof value === 'string') {
    const parts = value.slice(0, 10).split('-');
    const y = Number(parts[0]);
    const m = Number(parts[1] ?? '1');
    const d = Number(parts[2] ?? '1');
    return Date.UTC(y, m - 1, d);
  }
  return Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate());
}

/** Ganze Kalendertage zwischen zwei Datumswerten (b − a), UTC-sicher. */
export function daysBetween(a: string | Date, b: string | Date): number {
  const ms = toUtcMidnight(b) - toUtcMidnight(a);
  return Math.round(ms / 86_400_000);
}

/** Tatsächliches (chronologisches) Alter in Tagen. */
export function calculateAgeInDays(
  dateOfBirth: string | Date,
  measurementDate: string | Date,
): number {
  return daysBetween(dateOfBirth, measurementDate);
}

/** Alter in Monaten (Tage / 30.4375), nützlich für die Tabellen-Interpolation. */
export function calculateAgeInMonths(
  dateOfBirth: string | Date,
  measurementDate: string | Date,
): number {
  return calculateAgeInDays(dateOfBirth, measurementDate) / DAYS_PER_MONTH;
}

/**
 * Berechnet das korrigierte Alter für (möglicherweise) frühgeborene Babys.
 *
 * Priorität der Datenquellen:
 *  1. Errechneter Geburtstermin (estimatedDueDate) – genauestes Verfahren.
 *  2. Schwangerschaftsalter bei Geburt (Wochen + Tage).
 *  3. Keine Korrektur möglich → korrigiertes = chronologisches Alter.
 *
 * Es wird KEINE vereinfachte Berechnung verwendet, wenn ein genaues Datum vorliegt.
 */
export function calculateCorrectedAge(input: CorrectedAgeInput): CorrectedAgeResult {
  const chronologicalAgeDays = calculateAgeInDays(input.dateOfBirth, input.measurementDate);

  let prematurityDays = 0;
  let correctionApplied = false;

  if (input.estimatedDueDate != null && String(input.estimatedDueDate).length > 0) {
    // Tage zwischen Geburt und errechnetem Termin (positiv = vor Termin geboren).
    prematurityDays = daysBetween(input.dateOfBirth, input.estimatedDueDate);
    correctionApplied = prematurityDays !== 0;
  } else if (input.gestationalAgeWeeks != null) {
    const gestationDays = input.gestationalAgeWeeks * 7 + (input.gestationalAgeDays ?? 0);
    prematurityDays = TERM_GESTATION_DAYS - gestationDays;
    correctionApplied = prematurityDays !== 0;
  }

  // Nur in der Zukunft liegende Termine korrigieren (negative Werte ignorieren wir nicht,
  // aber wir wenden nur eine echte Frühgeburts-Korrektur an, wenn prematurityDays > 0).
  const effectiveCorrection = prematurityDays > 0 ? prematurityDays : 0;
  const correctedAgeDays = chronologicalAgeDays - effectiveCorrection;

  const isPreterm = prematurityDays > TERM_GESTATION_DAYS - PRETERM_THRESHOLD_DAYS;

  return {
    chronologicalAgeDays,
    correctedAgeDays,
    correctionApplied: correctionApplied && effectiveCorrection > 0,
    isPreterm,
    prematurityDays: effectiveCorrection,
  };
}

/**
 * Schätzt den Geburtstermin aus Geburtsdatum und Schwangerschaftsalter.
 * Das Ergebnis muss in der UI manuell korrigierbar sein.
 */
export function estimateDueDate(
  dateOfBirth: string | Date,
  gestationalAgeWeeks: number,
  gestationalAgeDays = 0,
): string {
  const gestationDays = gestationalAgeWeeks * 7 + gestationalAgeDays;
  const remainingDays = TERM_GESTATION_DAYS - gestationDays;
  const due = new Date(toUtcMidnight(dateOfBirth) + remainingDays * 86_400_000);
  return due.toISOString().slice(0, 10);
}
