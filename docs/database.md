# Datenbank – Baby Food

PostgreSQL über Supabase. Alle benutzerbezogenen Tabellen haben **Row Level
Security (RLS)** aktiviert. Zeitstempel sind `timestamptz`. `updated_at` wird per
Trigger gepflegt.

## 1. Enums

| Enum | Werte |
| --- | --- |
| `household_role` | `owner`, `caregiver`, `viewer` |
| `invitation_status` | `pending`, `accepted`, `revoked`, `expired` |
| `feed_type` | `breast_milk`, `formula`, `mixed`, `other` |
| `schedule_mode` | `interval`, `fixed_times`, `manual` |
| `schedule_anchor` | `last_feeding`, `planned_time` |
| `manual_plan_status` | `planned`, `completed`, `skipped`, `cancelled` |
| `device_platform` | `web`, `ios`, `android` |
| `notification_job_status` | `pending`, `processing`, `sent`, `cancelled`, `failed` |
| `billing_provider` | `stripe`, `apple`, `google`, `revenuecat` |
| `billing_status` | `active`, `trialing`, `past_due`, `cancelled`, `expired` |

## 2. Tabellen

### profiles
Zusatzdaten zu `auth.users` (1:1). PK = `id` = `auth.users.id`.
Felder: `id`, `display_name`, `locale` (default `de`), `onboarding_completed_at`,
`created_at`, `updated_at`.

### households
`id`, `name`, `created_by` → `auth.users`, `created_at`, `updated_at`.

### household_members
`id`, `household_id` → households, `user_id` → auth.users,
`role household_role`, `invitation_status`, `created_at`.
Unique: `(household_id, user_id)`.

### household_invitations
`id`, `household_id`, `email`, `role`, `token_hash` (nur Hash, nie Klartext),
`expires_at`, `accepted_at`, `invited_by`, `created_at`.
Unique: `token_hash`. Index auf `(household_id)`, `(email)`.

### babies
`id`, `household_id` → households, `name`, `date_of_birth` (nullable),
`profile_image_url` (nullable), `target_daily_ml` (nullable, > 0),
`timezone` (default `Europe/Berlin`), `is_active` (default true),
`created_at`, `updated_at`.

### feeding_entries
`id`, `baby_id` → babies, `created_by` → auth.users,
`occurred_at timestamptz`, `amount_ml int CHECK > 0`, `feed_type`,
`breast_milk_ml` (nullable), `formula_ml` (nullable), `note` (nullable, ≤ 1000),
`created_at`, `updated_at`.
**Constraints:**
- `amount_ml > 0`
- bei `feed_type = 'mixed'`: `breast_milk_ml + formula_ml = amount_ml`
  (DB-Check; ausserdem in `packages/domain` validiert)
- Index `(baby_id, occurred_at desc)` für Tagesabfragen/Timeline.

### feeding_schedules
`id`, `baby_id`, `mode schedule_mode`, `interval_minutes` (nullable, > 0),
`schedule_anchor` (default `last_feeding`), `reminder_minutes_before` (default 0),
`reminder_enabled` (default true), `active` (default true),
`created_at`, `updated_at`.

### feeding_schedule_times
`id`, `feeding_schedule_id` → feeding_schedules (cascade),
`local_time time`, `days_of_week int[]` (0=So … 6=Sa).

### manual_feeding_plans
`id`, `baby_id`, `planned_for timestamptz`, `note` (nullable),
`status manual_plan_status` (default `planned`), `created_by`, `created_at`.
Index `(baby_id, planned_for)`.

### weight_entries
`id`, `baby_id`, `measured_at timestamptz`, `weight_grams int CHECK > 0`,
`note` (nullable), `created_by`, `created_at`, `updated_at`.
Index `(baby_id, measured_at desc)`.

### device_subscriptions
`id`, `user_id`, `platform device_platform`, `provider text`,
`push_token text`, `notifications_enabled bool` (default true),
`last_seen_at`, `created_at`. Unique: `(user_id, push_token)`.

### notification_preferences
`id`, `user_id`, `baby_id` (nullable → global), `feeding_reminders_enabled`,
`quiet_hours_start time` (nullable), `quiet_hours_end time` (nullable),
`reminder_minutes_before int` (default 0), `created_at`, `updated_at`.
Unique: `(user_id, baby_id)`.

### notification_jobs
`id`, `household_id`, `baby_id`, `scheduled_for timestamptz`,
`notification_type text`, `status notification_job_status` (default `pending`),
`deduplication_key text`, `attempt_count int` (default 0),
`last_error` (nullable), `sent_at` (nullable), `created_at`.
Unique: `deduplication_key`. Index `(status, scheduled_for)` für den Cron.

### billing_entitlements
`id`, `household_id` (unique), `provider billing_provider`,
`provider_customer_id`, `provider_subscription_id`, `plan`,
`status billing_status`, `current_period_end timestamptz`,
`created_at`, `updated_at`.

### stripe_events
Idempotenz für Webhooks: `id` (= Stripe event id), `type`, `processed_at`,
`created_at`.

## 3. RLS-Strategie

Hilfsfunktionen (SECURITY DEFINER, `search_path = ''`):
- `app.is_household_member(household_id)` → bool
- `app.household_role(household_id)` → household_role
- `app.can_write_household(household_id)` → bool (owner|caregiver)
- `app.is_household_owner(household_id)` → bool

Policy-Muster:
- **households / babies / feeding_* / weight_* / manual_plans**: SELECT für
  Mitglieder; INSERT/UPDATE/DELETE für `can_write_household`.
- **household_members / invitations / billing_entitlements**: SELECT für
  Mitglieder; verändernde Operationen nur für Owner.
- **device_subscriptions / notification_preferences**: nur `user_id = auth.uid()`.
- **notification_jobs / stripe_events**: kein Client-Zugriff (nur Service Role).

Babys/Mahlzeiten werden über ihren `household_id` (babies → household) auf die
Hilfsfunktionen gemappt.

## 4. Trigger

- `set_updated_at()` BEFORE UPDATE auf allen Tabellen mit `updated_at`.
- `handle_new_user()` AFTER INSERT auf `auth.users` legt ein `profiles`-Zeile an.

## 5. Tests

SQL-Testfälle / Vitest-Integrationstests prüfen u. a.:
- Mitglied A sieht keine Babys von Haushalt B.
- Viewer kann nicht schreiben.
- Nur Owner ändert Rollen / verwaltet Abo.
- Abgelaufene Einladungen sind ungültig.

---

## 6. v2 – Wachstum & körperliche Entwicklung (geplante Migrationen)

Neue Migration `0005_growth.sql` (additive, ohne unkontrolliertes Überschreiben).

### Neuer Enum

| Enum | Werte |
| --- | --- |
| `sex_at_birth` | `female`, `male`, `intersex`, `unspecified` |
| `measurement_context` | `birth`, `home`, `pediatrician`, `midwife`, `hospital`, `other` |

### `profiles` (Erweiterung)
Ergänzt: `preferred_language` (Default `de`, ersetzt/ergänzt `locale`),
`timezone` (Default `Europe/Berlin`). `locale` bleibt aus Kompatibilität erhalten
und wird auf `preferred_language` gespiegelt.

### `babies` (Erweiterung)
Ergänzt: `sex_at_birth sex_at_birth not null default 'unspecified'`,
`gestational_age_weeks int` (Check 20–45), `gestational_age_days int`
(Check 0–6), `estimated_due_date date`. `date_of_birth` wird **Pflicht**
(`not null`). Geburtsgewicht/-grösse werden **nicht** in `babies` gespeichert
(siehe `growth_measurements`).

### `growth_measurements` (neu) – einzige Quelle für Messwerte
```text
id            uuid pk
baby_id       uuid → babies (cascade)
measured_on   date            -- nur Datum, keine Uhrzeit
weight_grams              int   null  (> 0)
length_millimeters        int   null  (> 0)
head_circumference_millimeters int null (> 0)
measurement_context  measurement_context not null default 'home'
note          text null (<= 1000)
created_by    uuid → auth.users
created_at, updated_at timestamptz
```
- Constraint: mindestens einer der drei Messwerte ist gesetzt.
- Index: `(baby_id, measured_on desc)`.
- `updated_at`-Trigger.
- Einheiten intern: Gramm bzw. Millimeter (Anzeige in kg/g bzw. cm).

### Geburtseintrag
Beim Anlegen eines Babys legt eine DB-Funktion (oder Server-Action in einer
Transaktion) automatisch eine `growth_measurements`-Zeile mit
`measurement_context = 'birth'`, `measured_on = date_of_birth` und den bekannten
Geburtswerten an. Unbekannte Werte bleiben `null` („Weiss ich nicht“).

### `weight_entries` (Ablösung)
Wird durch `growth_measurements` ersetzt. Migrationsweg: bestehende Einträge
nach `growth_measurements` übertragen (`measured_at::date` → `measured_on`,
`measurement_context = 'home'`), danach `weight_entries` entfernen. Im lokalen
Greenfield-Stand ohne Produktivdaten kann direkt ersetzt werden.

### RLS (neu)
`growth_measurements`: SELECT für Haushaltsmitglieder (über `baby → household`),
INSERT/UPDATE/DELETE für `can_write_household` (Owner/Caregiver). Viewer nur
lesend – analog zu `feeding_entries`.
