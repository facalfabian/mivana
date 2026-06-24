import { describe, it, expect } from 'vitest';
import { babySchema, birthMeasurementValues } from './baby';
import { cmToMm, growthMeasurementSchema, kgToGrams, parseWeightInput } from './growth';

describe('babySchema', () => {
  const base = {
    name: 'Mila',
    dateOfBirth: new Date('2026-01-15'),
    sexAtBirth: 'female' as const,
    timezone: 'Europe/Berlin',
    isActive: true,
    birthWeightUnknown: false,
    birthLengthUnknown: false,
    birthWeightGrams: 3200,
    birthLengthMillimeters: 500,
    birthHeadMillimeters: null,
  };

  it('akzeptiert vollständige Geburtsdaten', () => {
    expect(babySchema.safeParse(base).success).toBe(true);
  });

  it('erlaubt unbekanntes Geburtsgewicht', () => {
    const r = babySchema.safeParse({
      ...base,
      birthWeightUnknown: true,
      birthWeightGrams: null,
    });
    expect(r.success).toBe(true);
  });

  it('birthMeasurementValues liefert null wenn nichts bekannt', () => {
    expect(
      birthMeasurementValues({
        birthWeightUnknown: true,
        birthLengthUnknown: true,
        birthWeightGrams: null,
        birthLengthMillimeters: null,
        birthHeadMillimeters: null,
      }),
    ).toBeNull();
  });
});

describe('growthMeasurementSchema', () => {
  it('speichert nur Datum ohne Uhrzeit', () => {
    const r = growthMeasurementSchema.safeParse({
      babyId: '00000000-0000-0000-0000-000000000001',
      measuredOn: new Date('2026-06-01'),
      weightGrams: 4500,
      lengthMillimeters: null,
      headCircumferenceMillimeters: null,
      measurementContext: 'home',
    });
    expect(r.success).toBe(true);
  });

  it('verlangt mindestens Gewicht oder Länge', () => {
    const r = growthMeasurementSchema.safeParse({
      babyId: '00000000-0000-0000-0000-000000000001',
      measuredOn: new Date('2026-06-01'),
      weightGrams: null,
      lengthMillimeters: null,
      measurementContext: 'home',
    });
    expect(r.success).toBe(false);
  });

  it('rechnet cm in mm um', () => {
    expect(cmToMm(55.2)).toBe(552);
  });

  it('rechnet kg in g um', () => {
    expect(parseWeightInput(4.58, 'kg')).toBe(4580);
    expect(kgToGrams(4.58)).toBe(4580);
  });
});
