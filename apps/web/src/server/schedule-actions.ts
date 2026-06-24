'use server';

import { revalidatePath } from 'next/cache';
import { manualPlanSchema, scheduleSchema } from '@baby-food/validation';
import type { ScheduleMode } from '@baby-food/database-types';
import { messages } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { requireUser } from './auth';
import { cancelPendingReminders, syncIntervalReminderFromSchedule } from './notifications';
import type { ActionResult } from './feeding-actions';

/** Speichert/aktualisiert den Zeitplan eines Babys (ein aktiver Plan pro Baby). */
export async function saveScheduleAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  await requireUser();
  const babyId = String(formData.get('babyId') ?? '');
  const mode = String(formData.get('mode') ?? '') as ScheduleMode;
  if (!babyId || !['interval', 'fixed_times', 'manual'].includes(mode)) {
    return { ok: false, error: messages.errors.generic };
  }

  const intervalMinutes =
    mode === 'interval' ? Number(formData.get('intervalMinutes') || 0) || null : null;
  const intervalStartRaw =
    mode === 'interval' ? String(formData.get('intervalStartAt') ?? '') : '';
  const intervalStartAt =
    mode === 'interval' && intervalStartRaw ? new Date(intervalStartRaw) : null;
  const reminderMinutesBefore = Number(formData.get('reminderMinutesBefore') || 0);
  const reminderEnabled = formData.get('reminderEnabled') === 'true';

  const times =
    mode === 'fixed_times'
      ? formData
          .getAll('fixedTime')
          .map(String)
          .filter(Boolean)
          .map((localTime) => ({
            localTime,
            daysOfWeek: formData
              .getAll('dayOfWeek')
              .map((d) => Number(d))
              .filter((n) => Number.isInteger(n)),
          }))
      : [];

  const parsed = scheduleSchema.safeParse({
    babyId,
    mode,
    intervalMinutes,
    intervalStartAt,
    reminderMinutesBefore,
    reminderEnabled,
    times,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? messages.errors.generic };
  }

  const supabase = createServerSupabaseClient();

  const { data: baby } = await supabase.from('babies').select('*').eq('id', babyId).maybeSingle();
  if (!baby) return { ok: false, error: messages.errors.notFound };

  // Bestehenden aktiven Plan finden
  const { data: existing } = await supabase
    .from('feeding_schedules')
    .select('id')
    .eq('baby_id', babyId)
    .eq('active', true)
    .maybeSingle();

  let scheduleId = existing?.id;

  if (scheduleId) {
    await supabase
      .from('feeding_schedules')
      .update({
        mode: parsed.data.mode,
        interval_minutes: parsed.data.intervalMinutes,
        interval_start_at: parsed.data.intervalStartAt?.toISOString() ?? null,
        reminder_minutes_before: parsed.data.reminderMinutesBefore,
        reminder_enabled: parsed.data.reminderEnabled,
      })
      .eq('id', scheduleId);
  } else {
    const { data: created } = await supabase
      .from('feeding_schedules')
      .insert({
        baby_id: babyId,
        mode: parsed.data.mode,
        interval_minutes: parsed.data.intervalMinutes,
        interval_start_at: parsed.data.intervalStartAt?.toISOString() ?? null,
        reminder_minutes_before: parsed.data.reminderMinutesBefore,
        reminder_enabled: parsed.data.reminderEnabled,
      })
      .select('id')
      .single();
    scheduleId = created?.id;
  }

  // Feste Uhrzeiten neu setzen
  if (scheduleId && mode === 'fixed_times') {
    await supabase.from('feeding_schedule_times').delete().eq('feeding_schedule_id', scheduleId);
    if (parsed.data.times.length > 0) {
      await supabase.from('feeding_schedule_times').insert(
        parsed.data.times.map((t) => ({
          feeding_schedule_id: scheduleId!,
          local_time: t.localTime,
          days_of_week: t.daysOfWeek,
        })),
      );
    }
  }

  if (mode === 'interval' && parsed.data.reminderEnabled) {
    await syncIntervalReminderFromSchedule(baby);
  } else {
    await cancelPendingReminders(babyId);
  }

  revalidatePath('/uebersicht');
  revalidatePath('/einstellungen/zeitplan');
  return { ok: true };
}

/** Manuelle Planung der nächsten Mahlzeit. */
export async function createManualPlanAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const plannedForLocal = String(formData.get('plannedFor') ?? '');
  const parsed = manualPlanSchema.safeParse({
    babyId: String(formData.get('babyId') ?? ''),
    plannedFor: plannedForLocal ? new Date(plannedForLocal) : new Date(),
    note: (formData.get('note') as string) || undefined,
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message };

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('manual_feeding_plans').insert({
    baby_id: parsed.data.babyId,
    planned_for: parsed.data.plannedFor.toISOString(),
    note: parsed.data.note ?? null,
    created_by: user.id,
  });
  if (error) return { ok: false, error: messages.errors.generic };

  revalidatePath('/uebersicht');
  return { ok: true };
}

/** Erinnerung verschieben / überspringen / stornieren. */
export async function updateManualPlanStatusAction(
  planId: string,
  status: 'completed' | 'skipped' | 'cancelled',
): Promise<ActionResult> {
  await requireUser();
  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from('manual_feeding_plans')
    .update({ status })
    .eq('id', planId);
  if (error) return { ok: false, error: messages.errors.generic };
  revalidatePath('/uebersicht');
  return { ok: true };
}

/** Alle offenen Reminder eines Babys stornieren. */
export async function cancelRemindersAction(babyId: string): Promise<ActionResult> {
  await requireUser();
  await cancelPendingReminders(babyId);
  revalidatePath('/uebersicht');
  return { ok: true };
}
