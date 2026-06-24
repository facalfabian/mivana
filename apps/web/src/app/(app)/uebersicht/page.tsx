import Link from 'next/link';
import { durationBetween } from '@baby-food/domain';
import { getActiveContext } from '@/server/active-context';
import { getDashboardData } from '@/server/feedings';
import { Countdown } from '@/components/app/countdown';
import { DayNavSuspense } from '@/components/app/day-nav-suspense';
import { feedTypeLabel, formatClock } from '@/lib/format';
import { messages } from '@/lib/i18n';

function todayInTz(timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: { tag?: string };
}) {
  const { activeBaby } = await getActiveContext();
  if (!activeBaby) return null;

  const todayIso = todayInTz(activeBaby.timezone);
  const selectedDay = searchParams.tag && /^\d{4}-\d{2}-\d{2}$/.test(searchParams.tag)
    ? searchParams.tag
    : todayIso;
  const isToday = selectedDay === todayIso;

  const data = await getDashboardData(activeBaby, new Date(), selectedDay);
  const now = new Date();
  const lastAgo = data.lastFeeding
    ? durationBetween(new Date(data.lastFeeding.occurred_at), now)
    : null;

  return (
    <div className="flex flex-col gap-5">
      <section className="card p-5">
        <p className="text-sm text-content-muted">{messages.dashboard.nextMeal}</p>
        {data.nextReminderAt ? (
          <div className="mt-1 flex flex-col gap-1">
            <Countdown targetIso={data.nextReminderAt.toISOString()} />
            <p className="text-sm text-content-muted">
              {messages.dashboard.nextReminderAt(
                formatClock(data.nextReminderAt.toISOString(), activeBaby.timezone),
              )}
            </p>
          </div>
        ) : (
          <p className="mt-1 text-base text-content-muted">
            Noch keine Erinnerung geplant. Du kannst die Planung in den Einstellungen anpassen.
          </p>
        )}
      </section>

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-5">
          <p className="text-sm text-content-muted">
            {isToday ? messages.dashboard.mealsToday : 'Mahlzeiten an diesem Tag'}
          </p>
          <p className="text-metric tabular-nums text-content">{data.mealCountToday}</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-content-muted">{isToday ? 'Heute erfasst' : 'Erfasst an diesem Tag'}</p>
          <p className="text-metric tabular-nums text-content">{data.todayTotalMl} ml</p>
        </div>
      </div>

      <section className="card p-5">
        <p className="text-sm text-content-muted">Letzte Mahlzeit</p>
        {data.lastFeeding && lastAgo ? (
          <div className="mt-1">
            <p className="text-lg font-medium text-content">
              {data.lastFeeding.amount_ml} ml · {feedTypeLabel(data.lastFeeding.feed_type)}
            </p>
            <p className="text-sm text-content-muted">
              {messages.dashboard.lastMealAgo(lastAgo.hours, lastAgo.minutes)}
            </p>
          </div>
        ) : (
          <p className="mt-1 text-base text-content-muted">{messages.common.allDone}</p>
        )}
      </section>

      {isToday && data.todayTotalMl > 0 && (
        <p className="px-1 text-sm text-content-muted">
          {messages.dashboard.todayTotal(data.todayTotalMl)}
        </p>
      )}

      <section>
        <DayNavSuspense timeZone={activeBaby.timezone} selectedDay={selectedDay} />

        {data.todayFeedings.length === 0 ? (
          <div className="card mt-2 p-5 text-center text-content-muted">
            <p>An diesem Tag noch nichts erfasst.</p>
            <p className="mt-1 text-sm">Mit dem Button unten trägst du eine Mahlzeit ein.</p>
          </div>
        ) : (
          <ul className="mt-2 flex flex-col gap-2">
            {data.todayFeedings.map((entry) => (
              <li key={entry.id}>
                <Link
                  href={`/mahlzeit/${entry.id}`}
                  className="card flex items-center justify-between p-4 hover:bg-content/5"
                >
                  <span className="text-lg font-medium tabular-nums text-content">
                    {formatClock(entry.occurred_at, activeBaby.timezone)}
                  </span>
                  <span className="text-content-muted">
                    {entry.amount_ml} ml · {feedTypeLabel(entry.feed_type)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        href="/mahlzeit/neu"
        className="btn-primary fixed inset-x-0 bottom-16 z-20 mx-auto h-14 max-w-xl text-lg md:static md:mx-0 md:mt-2 md:w-full"
      >
        {messages.feeding.logMeal}
      </Link>
    </div>
  );
}
