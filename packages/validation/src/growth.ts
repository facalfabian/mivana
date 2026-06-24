import { z } from 'zod';
import {
  HEAD_MM_MAX,
  HEAD_MM_MIN,
  LENGTH_MM_MAX,
  LENGTH_MM_MIN,
  NOTE_MAX_LENGTH,
  WEIGHT_GRAMS_MAX,
  WEIGHT_GRAMS_MIN,
} from '@baby-food/config';
import { MEASUREMENT_CONTEXTS } from '@baby-food/database-types';

const growthMeasurementBaseSchema = z.object({
  babyId: z.string().uuid(),
  measuredOn: z.coerce.date({ invalid_type_error: 'Bitte ein gültiges Datum angeben.' }),
  weightGrams: z
    .number()
    .int()
    .min(WEIGHT_GRAMS_MIN)
    .max(WEIGHT_GRAMS_MAX)
    .optional()
    .nullable(),
  lengthMillimeters: z
    .number()
    .int()
    .min(LENGTH_MM_MIN)
    .max(LENGTH_MM_MAX)
    .optional()
    .nullable(),
  headCircumferenceMillimeters: z
    .number()
    .int()
    .min(HEAD_MM_MIN)
    .max(HEAD_MM_MAX)
    .optional()
    .nullable(),
  measurementContext: z.enum(MEASUREMENT_CONTEXTS).default('home'),
  note: z.string().trim().max(NOTE_MAX_LENGTH).optional().nullable(),
  confirmFutureDate: z.boolean().optional(),
});

export const growthMeasurementSchema = growthMeasurementBaseSchema.superRefine((data, ctx) => {
    const hasWeight = data.weightGrams != null && data.weightGrams > 0;
    const hasLength = data.lengthMillimeters != null && data.lengthMillimeters > 0;
    const hasHead =
      data.headCircumferenceMillimeters != null && data.headCircumferenceMillimeters > 0;

    if (!hasWeight && !hasLength && !hasHead) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Bitte mindestens Gewicht oder Körperlänge angeben.',
        path: ['weightGrams'],
      });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const measured = new Date(data.measuredOn);
    measured.setHours(0, 0, 0, 0);
    if (measured > today && !data.confirmFutureDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Das Datum liegt in der Zukunft. Bitte bestätigen.',
        path: ['measuredOn'],
      });
    }
  });

export type GrowthMeasurementInput = z.infer<typeof growthMeasurementSchema>;

export const growthMeasurementUpdateSchema = growthMeasurementBaseSchema.partial().extend({
  id: z.string().uuid(),
});

export type GrowthMeasurementUpdateInput = z.infer<typeof growthMeasurementUpdateSchema>;

/** Gramm → Kilogramm (Darstellung). */
export function gramsToKg(grams: number): number {
  return Math.round((grams / 1000) * 1000) / 1000;
}

/** Kilogramm → Gramm. */
export function kgToGrams(kg: number): number {
  return Math.round(kg * 1000);
}

/** Zentimeter → Millimeter. */
export function cmToMm(cm: number): number {
  return Math.round(cm * 10);
}

/** Millimeter → Zentimeter (Darstellung). */
export function mmToCm(mm: number): number {
  return Math.round(mm) / 10;
}

/** Gewicht aus Formular (Gramm oder Kilogramm). */
export function parseWeightInput(value: number, unit: 'g' | 'kg'): number {
  return unit === 'kg' ? kgToGrams(value) : Math.round(value);
}
