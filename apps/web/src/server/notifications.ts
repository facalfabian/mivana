import 'server-only';

import type { Baby } from '@baby-food/database-types';
import { buildDeduplicationKey, computeIntervalScheduleNext } from '@baby-food/domain';
import { createAdminClient } from '@/lib/supabase/admin';

const REMINDER_TYPE = 'feeding_reminder';

async function upsertIntervalReminderJob(
  baby: Baby,
  householdId: string,
  lastFeedingAt: Date | null,
  intervalStartAt: Date | null,
  intervalMinutes: number,
  reminderMinutesBefore: number,
): Promise<void> {
  const admin = createAdminClient();
  const now = new Date();

  const { reminderAt } = computeIntervalScheduleNext({
    lastFeedingAt,
    intervalStartAt,
    intervalMinutes,
    now,
    reminderMinutesBefore,
  });

  await admin
    .from('notification_jobs')
    .update({ status: 'cancelled' })
    .eq('baby_id', baby.id)
    .eq('notification_type', REMINDER_TYPE)
    .eq('status', 'pending');

  if (reminderAt.getTime() <= now.getTime()) return;

  const deduplicationKey = buildDeduplicationKey(baby.id, REMINDER_TYPE, reminderAt);
  await admin
    .from('notification_jobs')
    .upsert(
      {
        household_id: householdId,
        baby_id: baby.id,
        scheduled_for: reminderAt.toISOString(),
        notification_type: REMINDER_TYPE,
        status: 'pending',
        deduplication_key: deduplicationKey,
      },
      { onConflict: 'deduplication_key', ignoreDuplicates: true },
    );
}

/**
 * Phase 8 (Intervallmodus): Beim Eintragen einer Mahlzeit
 *  1. offene Intervall-Reminder stornieren
 *  2. neue nächste Zeit berechnen
 *  3. neuen Notification-Job erstellen
 *  4. Doppeljobs über deduplication_key verhindern
 *
 * Notification-Jobs sind RLS-geschützt (nur Service Role), daher Admin-Client.
 */
export async function rescheduleIntervalReminder(
  baby: Baby,
  householdId: string,
  feedingOccurredAt: Date,
): Promise<void> {
  const admin = createAdminClient();

  const { data: schedule } = await admin
    .from('feeding_schedules')
    .select('*')
    .eq('baby_id', baby.id)
    .eq('active', true)
    .eq('mode', 'interval')
    .maybeSingle();

  if (!schedule || !schedule.interval_minutes || !schedule.reminder_enabled) return;

  await upsertIntervalReminderJob(
    baby,
    householdId,
    feedingOccurredAt,
    schedule.interval_start_at ? new Date(schedule.interval_start_at) : null,
    schedule.interval_minutes,
    schedule.reminder_minutes_before,
  );
}

/** Erinnerung nach Speichern des Intervall-Zeitplans neu berechnen. */
export async function syncIntervalReminderFromSchedule(baby: Baby): Promise<void> {
  const admin = createAdminClient();

  const { data: schedule } = await admin
    .from('feeding_schedules')
    .select('*')
    .eq('baby_id', baby.id)
    .eq('active', true)
    .eq('mode', 'interval')
    .maybeSingle();

  if (!schedule || !schedule.interval_minutes || !schedule.reminder_enabled) return;

  const { data: lastFeeding } = await admin
    .from('feeding_entries')
    .select('occurred_at')
    .eq('baby_id', baby.id)
    .order('occurred_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  await upsertIntervalReminderJob(
    baby,
    baby.household_id,
    lastFeeding ? new Date(lastFeeding.occurred_at) : null,
    schedule.interval_start_at ? new Date(schedule.interval_start_at) : null,
    schedule.interval_minutes,
    schedule.reminder_minutes_before,
  );
}

/** Storniert alle offenen Reminder eines Babys (z. B. „Erinnerung stornieren“). */
export async function cancelPendingReminders(babyId: string): Promise<void> {
  const admin = createAdminClient();
  await admin
    .from('notification_jobs')
    .update({ status: 'cancelled' })
    .eq('baby_id', babyId)
    .eq('status', 'pending');
}
