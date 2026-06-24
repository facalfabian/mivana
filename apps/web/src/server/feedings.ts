import 'server-only';

import type { Baby, FeedingEntry } from '@baby-food/database-types';
import {
  computeDailyTotals,
  computeIntervalScheduleNext,
  computeNextFixedTime,
  findLastFeeding,
  type FixedTime,
  zonedTimeToUtc,
} from '@baby-food/domain';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export interface DashboardData {
  todayTotalMl: number;
  mealCountToday: number;
  lastFeeding: FeedingEntry | null;
  nextFeedingAt: Date | null;
  nextReminderAt: Date | null;
  todayFeedings: FeedingEntry[];
}

/** Mahlzeiten eines Babys innerhalb eines Zeitraums (absteigend). */
export async function listFeedings(
  babyId: string,
  fromIso: string,
  toIso: string,
): Promise<FeedingEntry[]> {
  const supabase = createServerSupabaseClient();
  const { data } = await supabase
    .from('feeding_entries')
    .select('*')
    .eq('baby_id', babyId)
    .gte('occurred_at', fromIso)
    .lt('occurred_at', toIso)
    .order('occurred_at', { ascending: false });
  return data ?? [];
}

/** Letzte N Mahlzeiten (für Verlauf/Timeline). */
export async function listRecentFeedings(babyId: string, limit = 50): Promise<FeedingEntry[]> {
  const supabase = createServerSupabaseClient();
  const { data } = await supabase
    .from('feeding_entries')
    .select('*')
    .eq('baby_id', babyId)
    .order('occurred_at', { ascending: false })
    .limit(limit);
  return data ?? [];
}

/** Mahlzeiten eines Tages (YYYY-MM-DD in Baby-Zeitzone). */
export async function getFeedingsForDay(
  baby: Baby,
  dayIso: string,
): Promise<{ entries: FeedingEntry[]; totalMl: number; mealCount: number }> {
  const { dayStart, dayEnd } = dayBoundsFromIso(dayIso, baby.timezone);
  const entries = await listFeedings(baby.id, dayStart.toISOString(), dayEnd.toISOString());
  const totalMl = entries.reduce((sum, e) => sum + e.amount_ml, 0);
  return { entries, totalMl, mealCount: entries.length };
}

function dayBoundsFromIso(dayIso: string, timeZone: string): { dayStart: Date; dayEnd: Date } {
  const [y, m, d] = dayIso.split('-').map(Number);
  const dayStart = zonedTimeToUtc(y!, m!, d!, 0, 0, 0, timeZone);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  return { dayStart, dayEnd };
}

/** Berechnet die Dashboard-Kennzahlen für ein Baby (Tagesgrenzen je Zeitzone). */
export async function getDashboardData(
  baby: Baby,
  now: Date = new Date(),
  selectedDay?: string,
): Promise<DashboardData> {
  const supabase = createServerSupabaseClient();

  // Tagesfenster grosszügig laden (gestern bis morgen), Filterung erfolgt in der Domain.
  const windowStart = new Date(now.getTime() - 36 * 60 * 60 * 1000).toISOString();
  const windowEnd = new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString();

  const { data: feedings } = await supabase
    .from('feeding_entries')
    .select('*')
    .eq('baby_id', baby.id)
    .gte('occurred_at', windowStart)
    .lt('occurred_at', windowEnd)
    .order('occurred_at', { ascending: false });

  const entries = feedings ?? [];
  const mapped = entries.map((e) => ({ occurredAt: new Date(e.occurred_at), amountMl: e.amount_ml }));

  const totals = computeDailyTotals(mapped, baby.timezone, now);

  let dayFeedings: FeedingEntry[];
  let dayTotalMl: number;
  let mealCount: number;

  if (selectedDay) {
    const dayData = await getFeedingsForDay(baby, selectedDay);
    dayFeedings = dayData.entries.sort(
      (a, b) => new Date(b.occurred_at).getTime() - new Date(a.occurred_at).getTime(),
    );
    dayTotalMl = dayData.totalMl;
    mealCount = dayData.mealCount;
  } else {
    dayFeedings = entries.filter((e) => {
      const t = new Date(e.occurred_at).getTime();
      return t >= totals.dayStart.getTime() && t < totals.dayEnd.getTime();
    });
    dayTotalMl = totals.totalMl;
    mealCount = totals.mealCount;
  }

  const lastFeedingMapped = findLastFeeding(mapped, now);
  const lastFeeding =
    entries.find(
      (e) => lastFeedingMapped && new Date(e.occurred_at).getTime() === lastFeedingMapped.occurredAt.getTime(),
    ) ?? null;

  const { nextFeedingAt, nextReminderAt } = await computeNextReminder(baby, lastFeeding, now);

  return {
    todayTotalMl: dayTotalMl,
    mealCountToday: mealCount,
    lastFeeding,
    nextFeedingAt,
    nextReminderAt,
    todayFeedings: dayFeedings,
  };
}

async function computeNextReminder(
  baby: Baby,
  lastFeeding: FeedingEntry | null,
  now: Date,
): Promise<{ nextFeedingAt: Date | null; nextReminderAt: Date | null }> {
  const supabase = createServerSupabaseClient();
  const { data: schedule } = await supabase
    .from('feeding_schedules')
    .select('*')
    .eq('baby_id', baby.id)
    .eq('active', true)
    .maybeSingle();

  if (!schedule) return { nextFeedingAt: null, nextReminderAt: null };

  if (schedule.mode === 'interval' && schedule.interval_minutes) {
    const lastFeedingAt = lastFeeding ? new Date(lastFeeding.occurred_at) : null;
    const intervalStartAt = schedule.interval_start_at
      ? new Date(schedule.interval_start_at)
      : null;
    const { nextFeedingAt, reminderAt } = computeIntervalScheduleNext({
      lastFeedingAt,
      intervalStartAt,
      intervalMinutes: schedule.interval_minutes,
      now,
      reminderMinutesBefore: schedule.reminder_minutes_before,
    });
    return { nextFeedingAt, nextReminderAt: reminderAt };
  }

  if (schedule.mode === 'fixed_times') {
    const { data: times } = await supabase
      .from('feeding_schedule_times')
      .select('local_time, days_of_week')
      .eq('feeding_schedule_id', schedule.id);
    const fixedTimes: FixedTime[] = (times ?? []).map((t) => ({
      localTime: t.local_time,
      daysOfWeek: t.days_of_week,
    }));
    const next = computeNextFixedTime(fixedTimes, baby.timezone, now) ?? null;
    const reminder = next
      ? new Date(next.getTime() - schedule.reminder_minutes_before * 60_000)
      : null;
    return { nextFeedingAt: next, nextReminderAt: reminder };
  }

  if (schedule.mode === 'manual') {
    const { data: plan } = await supabase
      .from('manual_feeding_plans')
      .select('planned_for')
      .eq('baby_id', baby.id)
      .eq('status', 'planned')
      .gte('planned_for', now.toISOString())
      .order('planned_for', { ascending: true })
      .limit(1)
      .maybeSingle();
    const next = plan ? new Date(plan.planned_for) : null;
    const reminder = next
      ? new Date(next.getTime() - schedule.reminder_minutes_before * 60_000)
      : null;
    return { nextFeedingAt: next, nextReminderAt: reminder };
  }

  return { nextFeedingAt: null, nextReminderAt: null };
}

/** Zuletzt verwendete Werte als Vorschlag für die nächste Erfassung. */
export async function getLastFeedingDefaults(
  babyId: string,
): Promise<{ amountMl: number; feedType: FeedingEntry['feed_type'] } | null> {
  const supabase = createServerSupabaseClient();
  const { data } = await supabase
    .from('feeding_entries')
    .select('amount_ml, feed_type')
    .eq('baby_id', babyId)
    .order('occurred_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  return { amountMl: data.amount_ml, feedType: data.feed_type };
}
