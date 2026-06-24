// Supabase Edge Function: Notification Dispatch (Deno)
// Wird per Supabase Cron aufgerufen. Verarbeitet fällige notification_jobs
// idempotent: pending -> processing -> sent/failed (mit Wiederholungsversuchen).
// Texte enthalten KEINE Trinkmengen/Gewichte (Sperrbildschirm-Datenschutz).
//
// Deploy: supabase functions deploy notifications-dispatch --no-verify-jwt
// Cron (SQL):
//   select cron.schedule('notifications-dispatch', '* * * * *', $$
//     select net.http_post(
//       url := '<FUNCTIONS_URL>/notifications-dispatch',
//       headers := jsonb_build_object('x-cron-secret', '<NOTIFICATION_CRON_SECRET>')
//     ); $$);

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';
import webpush from 'https://esm.sh/web-push@3.6.7';

const MAX_ATTEMPTS = 3;

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
  { auth: { persistSession: false } },
);

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:hello@example.com',
  Deno.env.get('VAPID_PUBLIC_KEY') ?? '',
  Deno.env.get('VAPID_PRIVATE_KEY') ?? '',
);

const NEUTRAL_PAYLOAD = JSON.stringify({
  title: 'Mivana',
  body: 'Zeit für die nächste Mahlzeit.',
  data: { type: 'feeding_reminder' },
});

function minuteOfDay(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const h = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const m = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  return h * 60 + m;
}

function inQuietHours(now: number, start: number, end: number): boolean {
  if (start === end) return false;
  return start < end ? now >= start && now < end : now >= start || now < end;
}

Deno.serve(async (req: Request) => {
  // Schutz: nur mit korrektem Cron-Secret.
  const secret = Deno.env.get('NOTIFICATION_CRON_SECRET');
  if (secret && req.headers.get('x-cron-secret') !== secret) {
    return new Response('forbidden', { status: 403 });
  }

  const nowIso = new Date().toISOString();

  // Fällige Jobs reservieren.
  const { data: jobs } = await supabase
    .from('notification_jobs')
    .select('*')
    .eq('status', 'pending')
    .lte('scheduled_for', nowIso)
    .limit(50);

  let processed = 0;
  let sent = 0;

  for (const job of jobs ?? []) {
    processed += 1;
    // Reservieren (processing)
    await supabase.from('notification_jobs').update({ status: 'processing' }).eq('id', job.id);

    try {
      // Baby (für Zeitzone) + Mitglieder + Geräte laden.
      const { data: baby } = await supabase
        .from('babies')
        .select('timezone')
        .eq('id', job.baby_id)
        .maybeSingle();
      const timezone = baby?.timezone ?? 'Europe/Berlin';

      const { data: members } = await supabase
        .from('household_members')
        .select('user_id')
        .eq('household_id', job.household_id)
        .eq('invitation_status', 'accepted');

      const userIds = (members ?? []).map((m: { user_id: string }) => m.user_id);
      let delivered = 0;

      for (const userId of userIds) {
        // Präferenzen prüfen (Quiet Hours / deaktiviert).
        const { data: pref } = await supabase
          .from('notification_preferences')
          .select('feeding_reminders_enabled, quiet_hours_start, quiet_hours_end')
          .eq('user_id', userId)
          .or(`baby_id.eq.${job.baby_id},baby_id.is.null`)
          .maybeSingle();

        if (pref && pref.feeding_reminders_enabled === false) continue;
        if (pref?.quiet_hours_start && pref?.quiet_hours_end) {
          const m = minuteOfDay(new Date(), timezone);
          const s = Number(pref.quiet_hours_start.slice(0, 2)) * 60 + Number(pref.quiet_hours_start.slice(3, 5));
          const e = Number(pref.quiet_hours_end.slice(0, 2)) * 60 + Number(pref.quiet_hours_end.slice(3, 5));
          if (inQuietHours(m, s, e)) continue;
        }

        const { data: devices } = await supabase
          .from('device_subscriptions')
          .select('id, push_token')
          .eq('user_id', userId)
          .eq('platform', 'web')
          .eq('notifications_enabled', true);

        for (const device of devices ?? []) {
          try {
            const subscription = JSON.parse(device.push_token);
            await webpush.sendNotification(subscription, NEUTRAL_PAYLOAD);
            delivered += 1;
          } catch (err) {
            const status = (err as { statusCode?: number }).statusCode;
            // 404/410 => Abo ungültig, Gerät deaktivieren.
            if (status === 404 || status === 410) {
              await supabase
                .from('device_subscriptions')
                .update({ notifications_enabled: false })
                .eq('id', device.id);
            }
          }
        }
      }

      await supabase
        .from('notification_jobs')
        .update({ status: 'sent', sent_at: new Date().toISOString() })
        .eq('id', job.id);
      sent += 1;
      void delivered;
    } catch (err) {
      const attempts = (job.attempt_count ?? 0) + 1;
      const failed = attempts >= MAX_ATTEMPTS;
      await supabase
        .from('notification_jobs')
        .update({
          status: failed ? 'failed' : 'pending',
          attempt_count: attempts,
          last_error: (err as Error).message.slice(0, 500),
        })
        .eq('id', job.id);
    }
  }

  return new Response(JSON.stringify({ processed, sent }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
