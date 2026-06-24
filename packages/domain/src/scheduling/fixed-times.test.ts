import { describe, it, expect } from 'vitest';
import { computeNextFixedTime } from './fixed-times';

const tz = 'Europe/Berlin';

describe('computeNextFixedTime', () => {
  it('findet die nächste Uhrzeit am selben Tag', () => {
    // Mittwoch 2026-07-15, lokal 10:00 (08:00 UTC)
    const from = new Date('2026-07-15T08:00:00.000Z');
    const next = computeNextFixedTime(
      [{ localTime: '14:30', daysOfWeek: [] }],
      tz,
      from,
    );
    // lokal 14:30 = 12:30 UTC
    expect(next?.toISOString()).toBe('2026-07-15T12:30:00.000Z');
  });

  it('springt auf den nächsten passenden Wochentag', () => {
    // Mittwoch (3). Nächste feste Zeit nur sonntags (0).
    const from = new Date('2026-07-15T08:00:00.000Z');
    const next = computeNextFixedTime([{ localTime: '09:00', daysOfWeek: [0] }], tz, from);
    // Sonntag 2026-07-19, lokal 09:00 = 07:00 UTC
    expect(next?.toISOString()).toBe('2026-07-19T07:00:00.000Z');
  });

  it('wählt unter mehreren Zeiten die früheste in der Zukunft', () => {
    const from = new Date('2026-07-15T08:00:00.000Z'); // lokal 10:00
    const next = computeNextFixedTime(
      [
        { localTime: '09:00', daysOfWeek: [] }, // schon vorbei heute
        { localTime: '11:00', daysOfWeek: [] },
        { localTime: '18:00', daysOfWeek: [] },
      ],
      tz,
      from,
    );
    expect(next?.toISOString()).toBe('2026-07-15T09:00:00.000Z'); // lokal 11:00
  });

  it('gibt undefined ohne Zeiten zurück', () => {
    expect(computeNextFixedTime([], tz)).toBeUndefined();
  });
});
