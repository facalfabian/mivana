import { describe, it, expect } from 'vitest';
import { validateFeedingAmounts, normalizeFeedingAmounts } from './mixed';

describe('validateFeedingAmounts', () => {
  it('akzeptiert eine einfache Formula-Mahlzeit', () => {
    expect(validateFeedingAmounts({ feedType: 'formula', amountMl: 120 }).valid).toBe(true);
  });

  it('lehnt Menge <= 0 ab', () => {
    const result = validateFeedingAmounts({ feedType: 'formula', amountMl: 0 });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('amount_not_positive');
  });

  it('akzeptiert konsistente Mischmahlzeit', () => {
    const result = validateFeedingAmounts({
      feedType: 'mixed',
      amountMl: 150,
      breastMilkMl: 90,
      formulaMl: 60,
    });
    expect(result.valid).toBe(true);
  });

  it('erkennt nicht passende Summen bei Mischmahlzeit', () => {
    const result = validateFeedingAmounts({
      feedType: 'mixed',
      amountMl: 150,
      breastMilkMl: 90,
      formulaMl: 50,
    });
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('mixed_sum_mismatch');
  });

  it('verlangt Teilmengen bei Mischmahlzeit', () => {
    const result = validateFeedingAmounts({ feedType: 'mixed', amountMl: 150 });
    expect(result.errors).toContain('mixed_parts_missing');
  });

  it('normalizeFeedingAmounts entfernt Anteile bei nicht-mixed', () => {
    const normalized = normalizeFeedingAmounts({
      feedType: 'breast_milk',
      amountMl: 100,
      breastMilkMl: 50,
      formulaMl: 50,
    });
    expect(normalized.breastMilkMl).toBeNull();
    expect(normalized.formulaMl).toBeNull();
  });
});
