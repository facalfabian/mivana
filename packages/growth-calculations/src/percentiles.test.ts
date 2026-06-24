import { describe, it, expect } from 'vitest';
import { buildReferenceCurves, computePercentile } from './percentiles';
import { selectReference, referenceGroupForSex } from './references';

describe('selectReference', () => {
  it('liefert Tabellen für male/female', () => {
    expect(selectReference('weight_for_age', 'male')).not.toBeNull();
    expect(selectReference('length_for_age', 'female')).not.toBeNull();
  });

  it('liefert keinen Referenzdatensatz für intersex/unspecified', () => {
    expect(selectReference('weight_for_age', 'intersex')).toBeNull();
    expect(selectReference('weight_for_age', 'unspecified')).toBeNull();
    expect(referenceGroupForSex('unspecified')).toBeNull();
  });
});

describe('computePercentile', () => {
  it('der WHO-Median (Geburtsgewicht Jungen) liegt auf der 50. Perzentile', () => {
    // WHO weight-for-age, Monat 0, Jungen: M = 3.3464 kg
    const r = computePercentile({ indicator: 'weight_for_age', sex: 'male', x: 0, value: 3.3464 });
    expect(r.available).toBe(true);
    if (r.available) {
      expect(r.zScore).toBeCloseTo(0, 3);
      expect(r.percentile).toBeCloseTo(50, 1);
    }
  });

  it('meldet out_of_range für ein Alter ausserhalb 0–24 Monate', () => {
    const r = computePercentile({ indicator: 'weight_for_age', sex: 'male', x: 30, value: 13 });
    expect(r).toEqual({ available: false, reason: 'out_of_range' });
  });

  it('meldet no_reference für unspecified', () => {
    const r = computePercentile({ indicator: 'weight_for_age', sex: 'unspecified', x: 3, value: 6 });
    expect(r).toEqual({ available: false, reason: 'no_reference' });
  });

  it('meldet invalid_input für nicht-positive Werte', () => {
    const r = computePercentile({ indicator: 'weight_for_age', sex: 'male', x: 3, value: 0 });
    expect(r).toEqual({ available: false, reason: 'invalid_input' });
  });

  it('liefert plausible Perzentile für ein reales Beispiel', () => {
    // Mädchen, 2 Monate, 5.1 kg -> im mittleren Bereich.
    const r = computePercentile({ indicator: 'weight_for_age', sex: 'female', x: 2, value: 5.1 });
    expect(r.available).toBe(true);
    if (r.available) {
      expect(r.percentile).toBeGreaterThan(40);
      expect(r.percentile).toBeLessThan(70);
    }
  });
});

describe('buildReferenceCurves', () => {
  it('liefert eine Linie pro Perzentile mit aufsteigenden Werten', () => {
    const curves = buildReferenceCurves('weight_for_age', 'male', [3, 50, 97]);
    expect(curves).toHaveLength(3);
    // Bei gleichem x muss 3. < 50. < 97. Perzentile gelten.
    const x0 = curves.map((c) => c.points[0]!.value);
    expect(x0[0]!).toBeLessThan(x0[1]!);
    expect(x0[1]!).toBeLessThan(x0[2]!);
  });

  it('liefert leere Liste ohne Referenzdatensatz', () => {
    expect(buildReferenceCurves('weight_for_age', 'unspecified')).toEqual([]);
  });

  it('die 50. Perzentile entspricht dem Median M', () => {
    const curves = buildReferenceCurves('weight_for_age', 'male', [50]);
    expect(curves[0]!.points[0]!.value).toBeCloseTo(3.3464, 3);
  });
});
