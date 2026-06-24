import { whoLms, type LmsTable } from './data/who-lms';
import type { GrowthIndicator, SexAtBirth } from './types';

/** Metadaten zum verwendeten Referenzdatensatz (für die UI/Dokumentation). */
export const REFERENCE_SOURCE = {
  name: 'WHO Child Growth Standards',
  via: 'CDC WHO Growth Charts data files',
  url: 'https://ftp.cdc.gov/pub/Health_Statistics/NCHS/growthcharts/',
  retrievedOn: '2026-06-24',
  license: 'WHO Child Growth Standards (öffentlich)',
  method: 'LMS (Box-Cox)',
  ageRangeMonths: { min: 0, max: 24 },
  lengthRangeCm: { min: 45, max: 110 },
} as const;

/** Bildet das Geschlecht bei Geburt auf eine WHO-Referenzgruppe ab. */
export function referenceGroupForSex(sex: SexAtBirth): 'boys' | 'girls' | null {
  if (sex === 'male') return 'boys';
  if (sex === 'female') return 'girls';
  // Für intersex/unspecified gibt es keinen passenden Referenzdatensatz.
  return null;
}

/**
 * Wählt die passende LMS-Tabelle für Indikator + Geschlecht.
 * Gibt null zurück, wenn kein geeigneter Referenzdatensatz existiert.
 */
export function selectReference(
  indicator: GrowthIndicator,
  sex: SexAtBirth,
): LmsTable[keyof LmsTable] | null {
  const group = referenceGroupForSex(sex);
  if (!group) return null;

  switch (indicator) {
    case 'weight_for_age':
      return whoLms.weightForAge[group];
    case 'length_for_age':
      return whoLms.lengthForAge[group];
    case 'head_circumference_for_age':
      return whoLms.headCircumferenceForAge[group];
    case 'weight_for_length':
      return whoLms.weightForLength[group];
    default:
      return null;
  }
}

/** Gibt an, ob ein Indikator altersbasiert ist (x-Achse = Alter). */
export function isAgeBasedIndicator(indicator: GrowthIndicator): boolean {
  return indicator !== 'weight_for_length';
}
