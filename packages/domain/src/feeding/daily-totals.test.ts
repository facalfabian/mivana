import { describe, it, expect } from 'vitest';
import { computeDailyTotals, findLastFeeding } from './daily-totals';

const tz = 'Europe/Berlin';

describe('computeDailyTotals', () => {
  it('summiert nur Einträge des lokalen Tages', () => {
    const reference = new Date('2026-07-15T12:00:00.000Z');
    const entries = [
      { occurredAt: new Date('2026-07-15T06:00:00.000Z'), amountMl: 120 }, // heute
      { occurredAt: new Date('2026-07-15T10:00:00.000Z'), amountMl: 150 }, // heute
      { occurredAt: new Date('2026-07-14T21:30:00.000Z'), amountMl: 200 }, // gestern lokal
    ];
    const totals = computeDailyTotals(entries, tz, reference);
    expect(totals.totalMl).toBe(270);
    expect(totals.mealCount).toBe(2);
  });

  it('zählt einen Eintrag exakt am lokalen Tagesbeginn mit', () => {
    const reference = new Date('2026-07-15T12:00:00.000Z');
    const entries = [
      { occurredAt: new Date('2026-07-14T22:00:00.000Z'), amountMl: 100 }, // lokal 15.07 00:00
    ];
    const totals = computeDailyTotals(entries, tz, reference);
    expect(totals.totalMl).toBe(100);
    expect(totals.mealCount).toBe(1);
  });

  it('findLastFeeding liefert die jüngste Mahlzeit bis Referenz', () => {
    const reference = new Date('2026-07-15T12:00:00.000Z');
    const entries = [
      { occurredAt: new Date('2026-07-15T06:00:00.000Z'), amountMl: 120 },
      { occurredAt: new Date('2026-07-15T10:00:00.000Z'), amountMl: 150 },
      { occurredAt: new Date('2026-07-15T14:00:00.000Z'), amountMl: 90 }, // nach Referenz
    ];
    const last = findLastFeeding(entries, reference);
    expect(last?.amountMl).toBe(150);
  });
});
