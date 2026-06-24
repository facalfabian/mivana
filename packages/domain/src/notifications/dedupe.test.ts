import { describe, it, expect } from 'vitest';
import {
  buildDeduplicationKey,
  isWithinQuietHours,
  isWithinQuietHoursMinutes,
} from './dedupe';

describe('buildDeduplicationKey', () => {
  it('erzeugt denselben Key für dieselbe Minute', () => {
    const a = buildDeduplicationKey('baby-1', 'feeding_reminder', new Date('2026-01-01T10:00:10Z'));
    const b = buildDeduplicationKey('baby-1', 'feeding_reminder', new Date('2026-01-01T10:00:50Z'));
    expect(a).toBe(b);
  });

  it('unterscheidet verschiedene Babys', () => {
    const a = buildDeduplicationKey('baby-1', 'feeding_reminder', new Date('2026-01-01T10:00:00Z'));
    const b = buildDeduplicationKey('baby-2', 'feeding_reminder', new Date('2026-01-01T10:00:00Z'));
    expect(a).not.toBe(b);
  });
});

describe('quiet hours', () => {
  it('erkennt Bereich über Mitternacht', () => {
    // 22:00 - 07:00
    expect(isWithinQuietHoursMinutes(23 * 60, 22 * 60, 7 * 60)).toBe(true);
    expect(isWithinQuietHoursMinutes(3 * 60, 22 * 60, 7 * 60)).toBe(true);
    expect(isWithinQuietHoursMinutes(12 * 60, 22 * 60, 7 * 60)).toBe(false);
  });

  it('erkennt normalen Tagesbereich', () => {
    expect(isWithinQuietHoursMinutes(13 * 60, 12 * 60, 14 * 60)).toBe(true);
    expect(isWithinQuietHoursMinutes(15 * 60, 12 * 60, 14 * 60)).toBe(false);
  });

  it('isWithinQuietHours mit Zeitzone', () => {
    // 2026-01-01 02:00 UTC = 03:00 Berlin -> innerhalb 22:00-07:00
    const at = new Date('2026-01-01T02:00:00.000Z');
    expect(isWithinQuietHours(at, 'Europe/Berlin', '22:00', '07:00')).toBe(true);
  });

  it('ohne Quiet Hours immer false', () => {
    const at = new Date('2026-01-01T02:00:00.000Z');
    expect(isWithinQuietHours(at, 'Europe/Berlin', null, null)).toBe(false);
  });
});
