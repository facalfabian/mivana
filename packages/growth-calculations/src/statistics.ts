/**
 * Statistische Hilfsfunktionen für die Normalverteilung.
 * Bewusst ohne externe Abhängigkeiten, damit das Paket überall (Web, später
 * Mobile, Edge Functions) eingesetzt werden kann.
 */

/**
 * Kumulative Verteilungsfunktion der Standardnormalverteilung Φ(z).
 * Nutzt eine erf-Approximation nach Abramowitz & Stegun 7.1.26
 * (maximaler absoluter Fehler ~1.5e-7).
 */
export function normalCdf(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;

  const t = 1 / (1 + 0.3275911 * x);
  const y =
    1 -
    ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
      t *
      Math.exp(-x * x);

  return 0.5 * (1 + sign * y);
}

/**
 * Inverse der Standardnormal-CDF (Quantilfunktion) nach Peter Acklam.
 * Genauigkeit ~1e-9 im offenen Intervall (0, 1).
 */
export function normalInverseCdf(p: number): number {
  if (p <= 0 || p >= 1) {
    throw new RangeError('normalInverseCdf erwartet p im offenen Intervall (0, 1).');
  }

  const [a0, a1, a2, a3, a4, a5] = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const [b0, b1, b2, b3, b4] = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const [c0, c1, c2, c3, c4, c5] = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const [d0, d1, d2, d3] = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;
  let q: number;
  let r: number;

  if (p < pLow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c0 * q + c1) * q + c2) * q + c3) * q + c4) * q + c5) /
      ((((d0 * q + d1) * q + d2) * q + d3) * q + 1)
    );
  }

  if (p <= pHigh) {
    q = p - 0.5;
    r = q * q;
    return (
      ((((((a0 * r + a1) * r + a2) * r + a3) * r + a4) * r + a5) * q) /
      (((((b0 * r + b1) * r + b2) * r + b3) * r + b4) * r + 1)
    );
  }

  q = Math.sqrt(-2 * Math.log(1 - p));
  return (
    -(((((c0 * q + c1) * q + c2) * q + c3) * q + c4) * q + c5) /
    ((((d0 * q + d1) * q + d2) * q + d3) * q + 1)
  );
}

/** Wandelt einen Z-Score in einen Perzentilenwert (0–100) um. */
export function zScoreToPercentile(z: number): number {
  return normalCdf(z) * 100;
}

/** Wandelt einen Perzentilenwert (0–100, exklusiv) in einen Z-Score um. */
export function percentileToZScore(percentile: number): number {
  return normalInverseCdf(percentile / 100);
}
