import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { PushManager } from '@/components/notifications/push-manager';
import { PreferencesForm, type PreferenceDefaults } from '@/components/notifications/preferences-form';
import { messages } from '@/lib/i18n';

export default async function NotificationsPage() {
  const user = await requireUser();
  const supabase = createServerSupabaseClient();
  const { data: pref } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', user.id)
    .is('baby_id', null)
    .maybeSingle();

  const defaults: PreferenceDefaults = {
    remindersEnabled: pref?.feeding_reminders_enabled ?? true,
    quietStart: pref?.quiet_hours_start?.slice(0, 5) ?? '',
    quietEnd: pref?.quiet_hours_end?.slice(0, 5) ?? '',
    reminderMinutesBefore: pref?.reminder_minutes_before ?? 0,
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Benachrichtigungen</h1>
        <Link href="/einstellungen" className="text-sm text-secondary hover:underline">
          {messages.common.back}
        </Link>
      </div>

      <section className="card flex flex-col gap-3 p-5">
        <h2 className="text-base font-medium text-content">Auf diesem Gerät</h2>
        <PushManager />
      </section>

      <section className="card flex flex-col gap-3 p-5">
        <h2 className="text-base font-medium text-content">Einstellungen</h2>
        <PreferencesForm defaults={defaults} />
      </section>

      <p className="px-1 text-xs text-content-muted">
        Benachrichtigungen enthalten keine Trinkmengen oder Gewichtsdaten.
      </p>
    </div>
  );
}
