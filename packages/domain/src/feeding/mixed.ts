import type { FeedType } from '@baby-food/database-types';

/** Validierung & Konsistenz von Mischmahlzeiten. */

export interface FeedingAmounts {
  feedType: FeedType;
  amountMl: number;
  breastMilkMl?: number | null;
  formulaMl?: number | null;
}

export type FeedingValidationError =
  | 'amount_not_positive'
  | 'mixed_parts_missing'
  | 'mixed_parts_negative'
  | 'mixed_sum_mismatch';

export interface FeedingValidationResult {
  valid: boolean;
  errors: FeedingValidationError[];
}

/**
 * Prüft die Mengen einer Mahlzeit.
 * - amount_ml muss > 0 sein
 * - bei `mixed` müssen Teilmengen vorhanden, >= 0 und in Summe = amount_ml sein
 */
export function validateFeedingAmounts(input: FeedingAmounts): FeedingValidationResult {
  const errors: FeedingValidationError[] = [];

  if (!Number.isFinite(input.amountMl) || input.amountMl <= 0) {
    errors.push('amount_not_positive');
  }

  if (input.feedType === 'mixed') {
    const breast = input.breastMilkMl;
    const formula = input.formulaMl;
    if (breast == null || formula == null) {
      errors.push('mixed_parts_missing');
    } else if (breast < 0 || formula < 0) {
      errors.push('mixed_parts_negative');
    } else if (breast + formula !== input.amountMl) {
      errors.push('mixed_sum_mismatch');
    }
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Normalisiert Teilmengen je nach Nahrungsart: bei nicht-`mixed` werden die
 * Anteile auf null gesetzt, um inkonsistente Daten zu vermeiden.
 */
export function normalizeFeedingAmounts(input: FeedingAmounts): FeedingAmounts {
  if (input.feedType === 'mixed') return input;
  return { ...input, breastMilkMl: null, formulaMl: null };
}
