'use server';

import { revalidatePath } from 'next/cache';
import { messages } from '@/lib/i18n';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { requireUser } from './auth';
import type { ActionResult } from './feeding-actions';

/** Registriert ein Web-Push-Gerät des angemeldeten Benutzers. */
export async function registerDeviceAction(pushToken: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!pushToken) return { ok: false, error: messages.errors.generic };

  const supabase = createServerSupabaseClient();
  const { error } = await supabase.from('device_subscriptions').upsert(
    {
      user_id: user.id,
      platform: 'web',
      provider: 'web-push',
      push_token: pushToken,
      notifications_enabled: true,
      last_seen_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,push_token' },
  );
  if (error) return { ok: false, error: messages.errors.generic };
  return { ok: true };
}

/** Deaktiviert die Zustellung für ein Gerät. */
export async function disableDeviceAction(pushToken: string): Promise<ActionResult> {
  const user = await requireUser();
  const supabase = createServerSupabaseClient();
  const { error } = await supabase
    .from('device_subscriptions')
    .update({ notifications_enabled: false })
    .eq('user_id', user.id)
    .eq('push_token', pushToken);
  if (error) return { ok: false, error: messages.errors.generic };
  return { ok: true };
}

/** Speichert die Benachrichtigungseinstellungen (global, baby_id = null). */
export async function savePreferencesAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireUser();
  const enabled = formData.get('remindersEnabled') === 'true';
  const quietStart = (formData.get('quietStart') as string) || null;
  const quietEnd = (formData.get('quietEnd') as string) || null;
  const minutesBefore = Number(formData.get('reminderMinutesBefore') || 0);

  const supabase = createServerSupabaseClient();

  // Globale Präferenz: vorhandene Zeile (baby_id null) finden.
  const { data: existing } = await supabase
    .from('notification_preferences')
    .select('id')
    .eq('user_id', user.id)
    .is('baby_id', null)
    .maybeSingle();

  if (existing) {
    await supabase
      .from('notification_preferences')
      .update({
        feeding_reminders_enabled: enabled,
        quiet_hours_start: quietStart,
        quiet_hours_end: quietEnd,
        reminder_minutes_before: minutesBefore,
      })
      .eq('id', existing.id);
  } else {
    await supabase.from('notification_preferences').insert({
      user_id: user.id,
      baby_id: null,
      feeding_reminders_enabled: enabled,
      quiet_hours_start: quietStart,
      quiet_hours_end: quietEnd,
      reminder_minutes_before: minutesBefore,
    });
  }

  revalidatePath('/einstellungen/benachrichtigungen');
  return { ok: true };
}
