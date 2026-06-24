import { z } from 'zod';
import { AMOUNT_ML_MAX, AMOUNT_ML_MIN, NOTE_MAX_LENGTH } from '@baby-food/config';
import { FEED_TYPES } from '@baby-food/database-types';

const noteSchema = z
  .string()
  .trim()
  .max(NOTE_MAX_LENGTH, `Notiz darf höchstens ${NOTE_MAX_LENGTH} Zeichen haben.`)
  .optional();

const feedingEntryBaseSchema = z.object({
  babyId: z.string().uuid(),
  occurredAt: z.coerce.date(),
  amountMl: z
    .number({ invalid_type_error: 'Bitte eine Menge in ml angeben.' })
    .int('Menge muss eine ganze Zahl sein.')
    .min(AMOUNT_ML_MIN, 'Menge muss grösser als 0 sein.')
    .max(AMOUNT_ML_MAX, `Menge darf höchstens ${AMOUNT_ML_MAX} ml sein.`),
  feedType: z.enum(FEED_TYPES),
  breastMilkMl: z.number().int().nonnegative().nullable().optional(),
  formulaMl: z.number().int().nonnegative().nullable().optional(),
  note: noteSchema,
  /** Bestätigung, falls die Uhrzeit in der Zukunft liegt. */
  confirmFuture: z.boolean().optional(),
});

function refineMixed(value: z.infer<typeof feedingEntryBaseSchema>, ctx: z.RefinementCtx): void {
  if (value.feedType !== 'mixed') return;
  const breast = value.breastMilkMl;
  const formula = value.formulaMl;
  if (breast == null || formula == null) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Bei Mischmahlzeiten bitte beide Anteile angeben.',
      path: ['breastMilkMl'],
    });
    return;
  }
  if (breast + formula !== value.amountMl) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Die Anteile müssen zusammen die Gesamtmenge ergeben.',
      path: ['formulaMl'],
    });
  }
}

export const feedingEntrySchema = feedingEntryBaseSchema.superRefine(refineMixed);

export const feedingEntryUpdateSchema = feedingEntryBaseSchema
  .extend({ id: z.string().uuid() })
  .superRefine(refineMixed);

export type FeedingEntryInput = z.infer<typeof feedingEntrySchema>;
export type FeedingEntryUpdateInput = z.infer<typeof feedingEntryUpdateSchema>;
