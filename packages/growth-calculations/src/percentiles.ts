import { interpolateLms } from './lms';
import { lmsValueForZ, lmsZScore } from './lms';
import { selectReference } from './references';
import { percentileToZScore, zScoreToPercentile } from './statistics';
import type {
  GrowthIndicator,
  PercentileResult,
  ReferenceCurve,
  SexAtBirth,
} from './types';

/** Standard-Perzentilenlinien für die Diagramme (nicht alarmistisch gewählt). */
export const DEFAULT_PERCENTILE_LINES = [3, 15, 50, 85, 97] as const;

export interface ComputePercentileInput {
  indicator: GrowthIndicator;
  sex: SexAtBirth;
  /** Alter in Monaten (altersbasiert) oder Länge in cm (Gewicht-nach-Länge). */
  x: number;
  /** Messwert in WHO-Einheiten: Gewicht in kg, Länge/Kopfumfang in cm. */
  value: number;
  ageBasis?: 'chronological' | 'corrected';
}

/**
 * Berechnet Z-Score und ungefähren Perzentilenwert für eine Messung.
 * Liefert bewusst keine Diagnose – nur eine statistische Einordnung.
 */
export function computePercentile(input: ComputePercentileInput): PercentileResult {
  if (!Number.isFinite(input.x) || !Number.isFinite(input.value) || input.value <= 0) {
    return { available: false, reason: 'invalid_input' };
  }

  const table = selectReference(input.indicator, input.sex);
  if (!table) return { available: false, reason: 'no_reference' };

  const lms = interpolateLms(input.x, table);
  if (!lms) return { available: false, reason: 'out_of_range' };

  const zScore = lmsZScore(input.value, lms);
  return {
    available: true,
    zScore,
    percentile: zScoreToPercentile(zScore),
    ageBasis: input.ageBasis,
  };
}

/**
 * Erzeugt Perzentilen-Referenzlinien für ein Diagramm über den gesamten
 * Definitionsbereich der Tabelle (an den nativen x-Stützstellen).
 */
export function buildReferenceCurves(
  indicator: GrowthIndicator,
  sex: SexAtBirth,
  percentiles: readonly number[] = DEFAULT_PERCENTILE_LINES,
): ReferenceCurve[] {
  const table = selectReference(indicator, sex);
  if (!table) return [];

  return percentiles.map((percentile) => {
    const z = percentileToZScore(percentile);
    return {
      percentile,
      points: table.map((point) => ({
        x: point.x,
        value: lmsValueForZ(z, point),
      })),
    };
  });
}
