import type { LmsPoint } from './data/who-lms';

/**
 * Z-Score nach der LMS-Methode (Box-Cox).
 *   L ≠ 0:  Z = ((X/M)^L − 1) / (L·S)
 *   L = 0:  Z = ln(X/M) / S
 */
export function lmsZScore(value: number, lms: Pick<LmsPoint, 'l' | 'm' | 's'>): number {
  const { l, m, s } = lms;
  if (l === 0) {
    return Math.log(value / m) / s;
  }
  return (Math.pow(value / m, l) - 1) / (l * s);
}

/**
 * Messwert für einen gegebenen Z-Score (Umkehrung von lmsZScore).
 *   L ≠ 0:  X = M·(1 + L·S·Z)^(1/L)
 *   L = 0:  X = M·exp(S·Z)
 */
export function lmsValueForZ(z: number, lms: Pick<LmsPoint, 'l' | 'm' | 's'>): number {
  const { l, m, s } = lms;
  if (l === 0) {
    return m * Math.exp(s * z);
  }
  return m * Math.pow(1 + l * s * z, 1 / l);
}

/**
 * Lineare Interpolation der L/M/S-Parameter an einer Stelle x
 * (Alter in Monaten oder Länge in cm). Gibt null zurück, wenn x ausserhalb
 * des Referenzbereichs liegt – dann dürfen keine Perzentilen berechnet werden.
 */
export function interpolateLms(x: number, table: LmsPoint[]): LmsPoint | null {
  const first = table[0];
  const last = table[table.length - 1];
  if (!first || !last) return null;
  if (x < first.x || x > last.x) return null;

  // Exakter Treffer oder Randpunkt.
  for (const point of table) {
    if (point.x === x) return point;
  }

  // Bracketing-Punkte finden.
  for (let i = 0; i < table.length - 1; i += 1) {
    const lo = table[i];
    const hi = table[i + 1];
    if (lo && hi && x > lo.x && x < hi.x) {
      const t = (x - lo.x) / (hi.x - lo.x);
      return {
        x,
        l: lo.l + (hi.l - lo.l) * t,
        m: lo.m + (hi.m - lo.m) * t,
        s: lo.s + (hi.s - lo.s) * t,
      };
    }
  }

  return null;
}

/** Definitionsbereich (min/max x) einer LMS-Tabelle. */
export function tableDomain(table: LmsPoint[]): { min: number; max: number } | null {
  const first = table[0];
  const last = table[table.length - 1];
  if (!first || !last) return null;
  return { min: first.x, max: last.x };
}
