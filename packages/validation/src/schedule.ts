import { z } from 'zod';
import { INTERVAL_MINUTES_MAX, INTERVAL_MINUTES_MIN, NOTE_MAX_LENGTH } from '@baby-food/config';
import { SCHEDULE_ANCHORS, SCHEDULE_MODES } from '@baby-food/database-types';

const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

export const scheduleTimeSchema = z.object({
  localTime: z.string().regex(timeRegex, 'Bitte eine Uhrzeit im Format HH:MM angeben.'),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).default([]),
});

export const scheduleSchema = z
  .object({
    babyId: z.string().uuid(),
    mode: z.enum(SCHEDULE_MODES),
    intervalMinutes: z
      .number()
      .int()
      .min(INTERVAL_MINUTES_MIN)
      .max(INTERVAL_MINUTES_MAX)
      .optional()
      .nullable(),
    intervalStartAt: z.coerce.date().optional().nullable(),
    scheduleAnchor: z.enum(SCHEDULE_ANCHORS).default('last_feeding'),
    reminderMinutesBefore: z.number().int().min(0).max(240).default(0),
    reminderEnabled: z.boolean().default(true),
    active: z.boolean().default(true),
    times: z.array(scheduleTimeSchema).default([]),
  })
  .superRefine((value, ctx) => {
    if (value.mode === 'interval' && (value.intervalMinutes == null || value.intervalMinutes <= 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Im Intervallmodus bitte ein Intervall angeben.',
        path: ['intervalMinutes'],
      });
    }
    if (value.mode === 'interval' && value.intervalStartAt == null) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Bitte eine Startzeit für das Intervall angeben.',
        path: ['intervalStartAt'],
      });
    }
    if (value.mode === 'fixed_times' && value.times.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Bitte mindestens eine feste Uhrzeit angeben.',
        path: ['times'],
      });
    }
  });

export type ScheduleInput = z.infer<typeof scheduleSchema>;

export const manualPlanSchema = z.object({
  babyId: z.string().uuid(),
  plannedFor: z.coerce.date(),
  note: z.string().trim().max(NOTE_MAX_LENGTH).optional(),
});

export type ManualPlanInput = z.infer<typeof manualPlanSchema>;
