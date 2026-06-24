import { describe, it, expect } from 'vitest';
import { feedingEntrySchema } from './feeding';

const baby = '11111111-1111-1111-1111-111111111111';

describe('feedingEntrySchema', () => {
  it('akzeptiert eine gültige Formula-Mahlzeit', () => {
    const result = feedingEntrySchema.safeParse({
      babyId: baby,
      occurredAt: '2026-01-01T10:00:00Z',
      amountMl: 120,
      feedType: 'formula',
    });
    expect(result.success).toBe(true);
  });

  it('lehnt Menge 0 ab', () => {
    const result = feedingEntrySchema.safeParse({
      babyId: baby,
      occurredAt: '2026-01-01T10:00:00Z',
      amountMl: 0,
      feedType: 'formula',
    });
    expect(result.success).toBe(false);
  });

  it('lehnt inkonsistente Mischmahlzeit ab', () => {
    const result = feedingEntrySchema.safeParse({
      babyId: baby,
      occurredAt: '2026-01-01T10:00:00Z',
      amountMl: 150,
      feedType: 'mixed',
      breastMilkMl: 90,
      formulaMl: 40,
    });
    expect(result.success).toBe(false);
  });

  it('akzeptiert konsistente Mischmahlzeit', () => {
    const result = feedingEntrySchema.safeParse({
      babyId: baby,
      occurredAt: '2026-01-01T10:00:00Z',
      amountMl: 150,
      feedType: 'mixed',
      breastMilkMl: 90,
      formulaMl: 60,
    });
    expect(result.success).toBe(true);
  });
});
