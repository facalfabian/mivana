/** Geschlecht bei Geburt (siehe babies.sex_at_birth). */
export type SexAtBirth = 'female' | 'male' | 'intersex' | 'unspecified';

/** Unterstützte Wachstumsindikatoren. */
export type GrowthIndicator =
  | 'weight_for_age'
  | 'length_for_age'
  | 'head_circumference_for_age'
  | 'weight_for_length';

/** Eingaben für die Altersberechnung (alle Datumswerte als ISO-Datum oder Date). */
export interface CorrectedAgeInput {
  dateOfBirth: string | Date;
  measurementDate: string | Date;
  /** Schwangerschaftswochen bei Geburt (z. B. 35). */
  gestationalAgeWeeks?: number | null;
  /** Zusätzliche Schwangerschaftstage bei Geburt (0–6). */
  gestationalAgeDays?: number | null;
  /** Errechneter Geburtstermin – wenn vorhanden, wird er bevorzugt verwendet. */
  estimatedDueDate?: string | Date | null;
}

export interface CorrectedAgeResult {
  /** Tatsächliches (chronologisches) Alter in Tagen. */
  chronologicalAgeDays: number;
  /** Korrigiertes Alter in Tagen (kann vor dem Termin negativ sein). */
  correctedAgeDays: number;
  /** Wurde überhaupt eine Korrektur angewendet? */
  correctionApplied: boolean;
  /** Frühgeboren (< 37 vollendete Wochen), sofern bestimmbar. */
  isPreterm: boolean;
  /** Tage vor dem regulären Termin (40 Wochen). 0 wenn unbekannt/termingerecht. */
  prematurityDays: number;
}

/** Ergebnis einer Perzentilenberechnung. */
export type PercentileResult =
  | {
      available: true;
      /** Z-Score nach LMS. */
      zScore: number;
      /** Ungefährer Perzentilenwert (0–100). */
      percentile: number;
      /** Verwendete Altersart bei altersbasierten Indikatoren. */
      ageBasis?: 'chronological' | 'corrected';
    }
  | {
      available: false;
      /** Warum keine Perzentile berechnet werden konnte. */
      reason: 'no_reference' | 'out_of_range' | 'invalid_input';
    };

/** Ein Punkt einer Perzentilen-Referenzlinie (für Diagramme). */
export interface ReferenceCurvePoint {
  /** x-Achse: Alter in Monaten bzw. Länge in cm. */
  x: number;
  /** Wert auf der Perzentilenlinie (kg oder cm). */
  value: number;
}

/** Eine komplette Referenzlinie. */
export interface ReferenceCurve {
  percentile: number;
  points: ReferenceCurvePoint[];
}
