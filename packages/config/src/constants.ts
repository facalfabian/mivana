/** Zentrale, fachliche Konstanten (keine Secrets). */

/** Maximale Länge einer Mahlzeiten-/Gewichtsnotiz. */
export const NOTE_MAX_LENGTH = 1000;

/** Sinnvolle Ober-/Untergrenzen für Mengen (reine Plausibilität, keine Medizin). */
export const AMOUNT_ML_MIN = 1;
export const AMOUNT_ML_MAX = 2000;

/** Gewicht in Gramm – Plausibilitätsgrenzen. */
export const WEIGHT_GRAMS_MIN = 200;
export const WEIGHT_GRAMS_MAX = 40000;

/** Länge / Kopfumfang in mm – Plausibilitätsgrenzen. */
export const LENGTH_MM_MIN = 300;
export const LENGTH_MM_MAX = 1200;
export const HEAD_MM_MIN = 250;
export const HEAD_MM_MAX = 650;

/** Intervall-Grenzen in Minuten. */
export const INTERVAL_MINUTES_MIN = 15;
export const INTERVAL_MINUTES_MAX = 24 * 60;

/** Standard-Zeitzone, falls keine gesetzt ist. */
export const DEFAULT_TIMEZONE = 'Europe/Berlin';

/** Abo-Pläne (providerneutral). */
export const PLAN_CODES = ['monthly', 'yearly'] as const;
export type PlanCode = (typeof PLAN_CODES)[number];
