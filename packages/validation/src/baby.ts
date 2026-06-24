import { z } from 'zod';
import {
  HEAD_MM_MAX,
  HEAD_MM_MIN,
  LENGTH_MM_MAX,
  LENGTH_MM_MIN,
  WEIGHT_GRAMS_MAX,
  WEIGHT_GRAMS_MIN,
} from '@baby-food/config';
import { SEX_AT_BIRTH_VALUES } from '@baby-food/database-types';

const sexAtBirthSchema = z.enum(SEX_AT_BIRTH_VALUES);

/** Gemeinsame Felder für Baby-Stammdaten (ohne Geburtsmessungen). */
const babyCoreSchema = z.object({
  name: z.string().trim().min(1, 'Bitte einen Namen angeben.').max(80),
  dateOfBirth: z.coerce.date({ invalid_type_error: 'Bitte ein gültiges Geburtsdatum angeben.' }),
  sexAtBirth: sexAtBirthSchema,
  gestationalAgeWeeks: z
    .number()
    .int()
    .min(20, 'Bitte eine plausible Schwangerschaftswoche angeben.')
    .max(45)
    .optional()
    .nullable(),
  gestationalAgeDays: z
    .number()
    .int()
    .min(0)
    .max(6)
    .optional()
    .nullable(),
  estimatedDueDate: z.coerce.date().optional().nullable(),
  profileImageUrl: z.string().url().optional().nullable(),
  targetDailyMl: z
    .number()
    .int()
    .positive('Zielmenge muss grösser als 0 sein.')
    .optional()
    .nullable(),
  timezone: z.string().min(1).default('Europe/Berlin'),
  isActive: z.boolean().default(true),
});

const birthMeasurementFields = z.object({
  birthWeightUnknown: z.boolean().default(false),
  birthLengthUnknown: z.boolean().default(false),
  birthWeightGrams: z
    .number()
    .int()
    .min(WEIGHT_GRAMS_MIN)
    .max(WEIGHT_GRAMS_MAX)
    .optional()
    .nullable(),
  birthLengthMillimeters: z
    .number()
    .int()
    .min(LENGTH_MM_MIN)
    .max(LENGTH_MM_MAX)
    .optional()
    .nullable(),
  birthHeadMillimeters: z
    .number()
    .int()
    .min(HEAD_MM_MIN)
    .max(HEAD_MM_MAX)
    .optional()
    .nullable(),
});

function refineBirthMeasurements(
  data: z.infer<typeof birthMeasurementFields>,
  ctx: z.RefinementCtx,
) {
  if (!data.birthWeightUnknown && (data.birthWeightGrams == null || data.birthWeightGrams <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Bitte Geburtsgewicht angeben oder „Weiss ich nicht“ wählen.',
      path: ['birthWeightGrams'],
    });
  }
  if (!data.birthLengthUnknown && (data.birthLengthMillimeters == null || data.birthLengthMillimeters <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Bitte Geburtsgrösse angeben oder „Weiss ich nicht“ wählen.',
      path: ['birthLengthMillimeters'],
    });
  }
}

/** Geburtsmessungen – optional wenn „Weiss ich nicht“ gesetzt. */
export const birthMeasurementSchema = birthMeasurementFields.superRefine(refineBirthMeasurements);

export const babySchema = babyCoreSchema
  .merge(birthMeasurementFields)
  .superRefine(refineBirthMeasurements);

export type BabyInput = z.infer<typeof babySchema>;

export const babyUpdateSchema = babySchema.and(z.object({ id: z.string().uuid() }));

export type BabyUpdateInput = z.infer<typeof babyUpdateSchema>;

/** Liefert Messwerte für den Geburtseintrag oder null wenn nichts bekannt. */
export function birthMeasurementValues(input: Pick<
  BabyInput,
  | 'birthWeightUnknown'
  | 'birthLengthUnknown'
  | 'birthWeightGrams'
  | 'birthLengthMillimeters'
  | 'birthHeadMillimeters'
>): {
  weightGrams: number | null;
  lengthMillimeters: number | null;
  headCircumferenceMillimeters: number | null;
} | null {
  const weightGrams = input.birthWeightUnknown ? null : (input.birthWeightGrams ?? null);
  const lengthMillimeters = input.birthLengthUnknown ? null : (input.birthLengthMillimeters ?? null);
  const headCircumferenceMillimeters = input.birthHeadMillimeters ?? null;

  if (weightGrams == null && lengthMillimeters == null && headCircumferenceMillimeters == null) {
    return null;
  }
  return { weightGrams, lengthMillimeters, headCircumferenceMillimeters };
}
