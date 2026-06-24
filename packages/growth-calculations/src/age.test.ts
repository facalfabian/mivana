import { describe, it, expect } from 'vitest';
import {
  calculateAgeInDays,
  calculateAgeInMonths,
  calculateCorrectedAge,
  daysBetween,
  estimateDueDate,
} from './age';

describe('daysBetween / calculateAgeInDays', () => {
  it('berechnet einfache Differenzen', () => {
    expect(calculateAgeInDays('2026-01-01', '2026-01-31')).toBe(30);
  });

  it('behandelt Monatsgrenzen korrekt', () => {
    expect(daysBetween('2026-01-31', '2026-02-01')).toBe(1);
    expect(daysBetween('2026-02-28', '2026-03-01')).toBe(1); // 2026 kein Schaltjahr
  });

  it('berücksichtigt Schaltjahre', () => {
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2); // 2024 Schaltjahr
    expect(daysBetween('2024-02-28', '2024-02-29')).toBe(1);
  });

  it('akzeptiert Date-Objekte und Strings gemischt', () => {
    expect(calculateAgeInDays(new Date(Date.UTC(2026, 0, 1)), '2026-01-11')).toBe(10);
  });
});

describe('calculateAgeInMonths', () => {
  it('rechnet Tage in Monate um (30.4375)', () => {
    expect(calculateAgeInMonths('2026-01-01', '2026-01-01')).toBe(0);
    expect(calculateAgeInMonths('2026-01-01', '2026-12-31')).toBeCloseTo(364 / 30.4375, 6);
  });
});

describe('calculateCorrectedAge', () => {
  it('ohne Frühgeburtsangaben bleibt korrigiert = chronologisch', () => {
    const r = calculateCorrectedAge({
      dateOfBirth: '2026-01-01',
      measurementDate: '2026-04-02',
    });
    expect(r.chronologicalAgeDays).toBe(91);
    expect(r.correctedAgeDays).toBe(91);
    expect(r.correctionApplied).toBe(false);
    expect(r.isPreterm).toBe(false);
  });

  it('Geburt bei 35 Wochen und 1 Tag korrigiert um 34 Tage', () => {
    const r = calculateCorrectedAge({
      dateOfBirth: '2026-01-01',
      measurementDate: '2026-04-02',
      gestationalAgeWeeks: 35,
      gestationalAgeDays: 1,
    });
    expect(r.prematurityDays).toBe(34); // 280 - (35*7+1)
    expect(r.chronologicalAgeDays).toBe(91);
    expect(r.correctedAgeDays).toBe(57);
    expect(r.correctionApplied).toBe(true);
    expect(r.isPreterm).toBe(true);
  });

  it('bevorzugt den errechneten Geburtstermin, wenn vorhanden', () => {
    const r = calculateCorrectedAge({
      dateOfBirth: '2026-01-01',
      measurementDate: '2026-04-02',
      gestationalAgeWeeks: 30, // würde stärker korrigieren, wird aber ignoriert
      estimatedDueDate: '2026-02-04', // 34 Tage nach Geburt
    });
    expect(r.prematurityDays).toBe(34);
    expect(r.correctedAgeDays).toBe(57);
  });

  it('termingerechte Geburt (40 Wochen) wird nicht korrigiert', () => {
    const r = calculateCorrectedAge({
      dateOfBirth: '2026-01-01',
      measurementDate: '2026-04-02',
      gestationalAgeWeeks: 40,
      gestationalAgeDays: 0,
    });
    expect(r.prematurityDays).toBe(0);
    expect(r.correctedAgeDays).toBe(91);
    expect(r.isPreterm).toBe(false);
  });
});

describe('estimateDueDate', () => {
  it('berechnet den Termin aus Geburtsdatum und Schwangerschaftsalter', () => {
    expect(estimateDueDate('2026-01-01', 35, 1)).toBe('2026-02-04');
  });

  it('liefert das Geburtsdatum bei 40 Wochen', () => {
    expect(estimateDueDate('2026-01-01', 40, 0)).toBe('2026-01-01');
  });
});
