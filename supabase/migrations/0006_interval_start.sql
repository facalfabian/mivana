-- Intervall-Startzeitpunkt (Anker für die erste geplante Mahlzeit, solange noch keine erfasst wurde)
alter table public.feeding_schedules
  add column if not exists interval_start_at timestamptz;
