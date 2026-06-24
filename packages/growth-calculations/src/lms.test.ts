import { describe, it, expect } from 'vitest';
import { interpolateLms, lmsValueForZ, lmsZScore, tableDomain } from './lms';
import { zScoreToPercentile } from './statistics';

// Offizielles CDC-Rechenbeispiel (WHO weight-for-age, 9 Monate, männlich):
// L=-0.1600954, M=9.476500305, S=0.11218624
const cdcExample = { l: -0.1600954, m: 9.476500305, s: 0.11218624 };

describe('lmsZScore (CDC-Beispiel)', () => {
  it('9.7 kg ergibt z ≈ 0.207 (≈ 58. Perzentile)', () => {
    const z = lmsZScore(9.7, cdcExample);
    expect(z).toBeCloseTo(0.207, 3);
    expect(Math.round(zScoreToPercentile(z))).toBe(58);
  });
});

describe('lmsValueForZ (CDC-Beispiel)', () => {
  it('5. Perzentile (z=-1.645) ergibt ≈ 7.90 kg', () => {
    expect(lmsValueForZ(-1.645, cdcExample)).toBeCloseTo(7.9, 2);
  });

  it('ist die Umkehrung von lmsZScore', () => {
    const value = 8.5;
    const z = lmsZScore(value, cdcExample);
    expect(lmsValueForZ(z, cdcExample)).toBeCloseTo(value, 6);
  });
});

describe('lms mit L = 0', () => {
  it('verwendet die logarithmische Formel', () => {
    const lms = { l: 0, m: 10, s: 0.1 };
    const z = lmsZScore(11, lms);
    expect(z).toBeCloseTo(Math.log(1.1) / 0.1, 6);
    expect(lmsValueForZ(z, lms)).toBeCloseTo(11, 6);
  });
});

describe('interpolateLms', () => {
  const table = [
    { x: 0, l: 1, m: 3, s: 0.1 },
    { x: 2, l: 3, m: 5, s: 0.3 },
  ];

  it('interpoliert linear zwischen Stützstellen', () => {
    const r = interpolateLms(1, table);
    expect(r).not.toBeNull();
    expect(r!.l).toBeCloseTo(2, 6);
    expect(r!.m).toBeCloseTo(4, 6);
    expect(r!.s).toBeCloseTo(0.2, 6);
  });

  it('liefert exakte Randwerte', () => {
    expect(interpolateLms(0, table)!.m).toBe(3);
    expect(interpolateLms(2, table)!.m).toBe(5);
  });

  it('gibt null ausserhalb des Bereichs zurück', () => {
    expect(interpolateLms(-1, table)).toBeNull();
    expect(interpolateLms(3, table)).toBeNull();
  });
});

describe('tableDomain', () => {
  it('liefert min und max', () => {
    expect(tableDomain([{ x: 0, l: 0, m: 1, s: 1 }, { x: 24, l: 0, m: 1, s: 1 }])).toEqual({
      min: 0,
      max: 24,
    });
  });
});
