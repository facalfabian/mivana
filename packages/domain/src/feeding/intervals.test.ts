import { describe, it, expect } from 'vitest';
import {
  computeIntervalScheduleNext,
  computeNextFeeding,
  computeNextIntervalSlot,
  snoozeReminder,
} from './intervals';

describe('computeNextFeeding', () => {
  it('berechnet die nächste Mahlzeit ab dem Anker', () => {
    const anchor = new Date('2026-01-01T08:00:00.000Z');
    const result = computeNextFeeding({ anchor, intervalMinutes: 180 });
    expect(result.nextFeedingAt.toISOString()).toBe('2026-01-01T11:00:00.000Z');
    expect(result.reminderAt.toISOString()).toBe('2026-01-01T11:00:00.000Z');
  });

  it('berücksichtigt den Erinnerungsvorlauf', () => {
    const anchor = new Date('2026-01-01T08:00:00.000Z');
    const result = computeNextFeeding({
      anchor,
      intervalMinutes: 180,
      reminderMinutesBefore: 15,
    });
    expect(result.nextFeedingAt.toISOString()).toBe('2026-01-01T11:00:00.000Z');
    expect(result.reminderAt.toISOString()).toBe('2026-01-01T10:45:00.000Z');
  });

  it('lehnt ungültige Intervalle ab', () => {
    const anchor = new Date('2026-01-01T08:00:00.000Z');
    expect(() => computeNextFeeding({ anchor, intervalMinutes: 0 })).toThrow(RangeError);
    expect(() => computeNextFeeding({ anchor, intervalMinutes: -5 })).toThrow(RangeError);
  });

  it('snoozeReminder verschiebt korrekt', () => {
    const reminder = new Date('2026-01-01T11:00:00.000Z');
    expect(snoozeReminder(reminder, 10).toISOString()).toBe('2026-01-01T11:10:00.000Z');
    expect(() => snoozeReminder(reminder, 0)).toThrow(RangeError);
  });
});

describe('computeNextIntervalSlot', () => {
  const start = new Date('2026-01-01T08:00:00.000Z');

  it('liefert den Start, wenn jetzt davor liegt', () => {
    const now = new Date('2026-01-01T07:00:00.000Z');
    const result = computeNextIntervalSlot(start, 180, now);
    expect(result.nextFeedingAt.toISOString()).toBe('2026-01-01T08:00:00.000Z');
  });

  it('findet den nächsten Slot nach dem Start', () => {
    const now = new Date('2026-01-01T09:30:00.000Z');
    const result = computeNextIntervalSlot(start, 180, now);
    expect(result.nextFeedingAt.toISOString()).toBe('2026-01-01T11:00:00.000Z');
  });

  it('findet den aktuellen Slot exakt auf der Grenze', () => {
    const now = new Date('2026-01-01T11:00:00.000Z');
    const result = computeNextIntervalSlot(start, 180, now);
    expect(result.nextFeedingAt.toISOString()).toBe('2026-01-01T11:00:00.000Z');
  });
});

describe('computeIntervalScheduleNext', () => {
  const intervalStartAt = new Date('2026-01-01T08:00:00.000Z');
  const lastFeedingAt = new Date('2026-01-01T09:00:00.000Z');
  const now = new Date('2026-01-01T10:00:00.000Z');

  it('bevorzugt die letzte Mahlzeit', () => {
    const result = computeIntervalScheduleNext({
      lastFeedingAt,
      intervalStartAt,
      intervalMinutes: 180,
      now,
    });
    expect(result.nextFeedingAt.toISOString()).toBe('2026-01-01T12:00:00.000Z');
  });

  it('nutzt die Startzeit ohne letzte Mahlzeit', () => {
    const result = computeIntervalScheduleNext({
      lastFeedingAt: null,
      intervalStartAt,
      intervalMinutes: 180,
      now,
    });
    expect(result.nextFeedingAt.toISOString()).toBe('2026-01-01T11:00:00.000Z');
  });

  it('fällt auf jetzt zurück ohne Start und letzte Mahlzeit', () => {
    const result = computeIntervalScheduleNext({
      lastFeedingAt: null,
      intervalStartAt: null,
      intervalMinutes: 180,
      now,
    });
    expect(result.nextFeedingAt.toISOString()).toBe('2026-01-01T13:00:00.000Z');
  });
});
