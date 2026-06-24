import Link from 'next/link';
import { getActiveContext } from '@/server/active-context';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { ScheduleForm, type ScheduleDefaults } from '@/components/schedule/schedule-form';
import { messages } from '@/lib/i18n';

export default async function SchedulePage() {
  const { activeBaby } = await getActiveContext();
  if (!activeBaby) return null;

  const supabase = createServerSupabaseClient();
  const { data: schedule } = await supabase
    .from('feeding_schedules')
    .select('*')
    .eq('baby_id', activeBaby.id)
    .eq('active', true)
    .maybeSingle();

  let times: { localTime: string; daysOfWeek: number[] }[] = [];
  if (schedule) {
    const { data: timeRows } = await supabase
      .from('feeding_schedule_times')
      .select('local_time, days_of_week')
      .eq('feeding_schedule_id', schedule.id);
    times = (timeRows ?? []).map((t) => ({ localTime: t.local_time, daysOfWeek: t.days_of_week }));
  }

  const defaults: ScheduleDefaults = {
    babyId: activeBaby.id,
    mode: schedule?.mode ?? 'interval',
    intervalMinutes: schedule?.interval_minutes ?? 180,
    intervalStartAt: schedule?.interval_start_at ?? null,
    reminderMinutesBefore: schedule?.reminder_minutes_before ?? 10,
    reminderEnabled: schedule?.reminder_enabled ?? true,
    times,
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Planung & Erinnerungen</h1>
        <Link href="/einstellungen" className="text-sm text-secondary hover:underline">
          {messages.common.back}
        </Link>
      </div>
      <p className="text-sm text-content-muted">Für {activeBaby.name}</p>
      <div className="card p-5">
        <ScheduleForm defaults={defaults} />
      </div>
    </div>
  );
}
