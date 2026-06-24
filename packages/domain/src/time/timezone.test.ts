import { describe, it, expect } from 'vitest';
import {
  startOfDayInTimeZone,
  endOfDayInTimeZone,
  isSameZonedDay,
  zonedTimeToUtc,
  getZonedParts,
} from './timezone';

describe('timezone', () => {
  it('startOfDay für Europe/Berlin (Winter = UTC+1)', () => {
    // 2026-01-15 00:30 UTC -> lokal 01:30 Berlin, Tagesbeginn = 2026-01-14 23:00 UTC
    const ref = new Date('2026-01-15T00:30:00.000Z');
    const start = startOfDayInTimeZone(ref, 'Europe/Berlin');
    expect(start.toISOString()).toBe('2026-01-14T23:00:00.000Z');
  });

  it('startOfDay für Europe/Berlin (Sommer = UTC+2)', () => {
    const ref = new Date('2026-07-15T10:00:00.000Z');
    const start = startOfDayInTimeZone(ref, 'Europe/Berlin');
    expect(start.toISOString()).toBe('2026-07-14T22:00:00.000Z');
  });

  it('endOfDay ist Tagesbeginn + 24h', () => {
    const ref = new Date('2026-07-15T10:00:00.000Z');
    const start = startOfDayInTimeZone(ref, 'Europe/Berlin');
    const end = endOfDayInTimeZone(ref, 'Europe/Berlin');
    expect(end.getTime() - start.getTime()).toBe(24 * 60 * 60 * 1000);
  });

  it('isSameZonedDay erkennt Tagesgrenze korrekt', () => {
    const a = new Date('2026-01-14T23:30:00.000Z'); // lokal 15.01 00:30
    const b = new Date('2026-01-15T20:00:00.000Z'); // lokal 15.01 21:00
    expect(isSameZonedDay(a, b, 'Europe/Berlin')).toBe(true);
  });

  it('zonedTimeToUtc invertiert getZonedParts', () => {
    const utc = zonedTimeToUtc(2026, 7, 15, 14, 30, 0, 'Europe/Berlin');
    const parts = getZonedParts(utc, 'Europe/Berlin');
    expect(parts.hour).toBe(14);
    expect(parts.minute).toBe(30);
    expect(parts.day).toBe(15);
  });
});
