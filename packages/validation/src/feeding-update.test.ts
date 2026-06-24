import { describe, it, expect } from 'vitest';
import { feedingEntryUpdateSchema } from './feeding';

const base = {
  id: '11111111-1111-1111-1111-111111111111',
  babyId: '22222222-2222-2222-2222-222222222222',
  occurredAt: new Date('2026-06-24T08:00:00Z'),
  amountMl: 120,
  feedType: 'formula' as const,
};

describe('feedingEntryUpdateSchema', () => {
  it('accepts a valid edited entry with an id', () => {
    const result = feedingEntryUpdateSchema.safeParse(base);
    expect(result.success).toBe(true);
  });

  it('requires a valid uuid id', () => {
    const result = feedingEntryUpdateSchema.safeParse({ ...base, id: 'not-a-uuid' });
    expect(result.success).toBe(false);
  });

  it('rejects a zero amount when editing', () => {
    const result = feedingEntryUpdateSchema.safeParse({ ...base, amountMl: 0 });
    expect(result.success).toBe(false);
  });

  it('validates mixed parts on edit', () => {
    const result = feedingEntryUpdateSchema.safeParse({
      ...base,
      feedType: 'mixed',
      amountMl: 100,
      breastMilkMl: 60,
      formulaMl: 30,
    });
    expect(result.success).toBe(false);
  });

  it('accepts mixed parts that sum to the total on edit', () => {
    const result = feedingEntryUpdateSchema.safeParse({
      ...base,
      feedType: 'mixed',
      amountMl: 100,
      breastMilkMl: 60,
      formulaMl: 40,
    });
    expect(result.success).toBe(true);
  });
});
