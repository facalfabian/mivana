# Architektur – Baby Food

## 1. Überblick

Baby Food ist ein **pnpm + Turborepo Monorepo** mit TypeScript im Strict Mode.
Die Web-App ist eine **Next.js (App Router)** Anwendung. Das Backend besteht aus
**Supabase** (PostgreSQL, Auth, Row Level Security, Edge Functions, Cron).
Zahlungen laufen über **Stripe**.

Geschäftslogik (Zeitberechnungen, Mahlzeitenlogik, Validierung, Berechtigungen)
liegt bewusst in **framework-unabhängigen Paketen**, nicht in React-Komponenten.

## 2. Repository-Struktur

```text
apps/
  web/                 # Next.js App Router (UI + Server Actions/Route Handlers)
  mobile/              # (später) Expo / React Native / Expo Router

packages/
  domain/              # reine Geschäftslogik (kein React, kein Supabase)
  validation/          # Zod-Schemas, geteilt zwischen Client/Server
  database-types/      # generierte Supabase-Typen + abgeleitete Row-Typen
  design-tokens/       # Farben, Radius, Schatten, Typo, Spacing, Breakpoints
  growth-calculations/ # Alter, korrigiertes Alter, LMS/Z-Score/Perzentile
  config/              # ENV-Parsing, i18n-Dictionary, Konstanten

supabase/
  migrations/          # SQL-Migrationen (Schema, Enums, Indizes, Trigger, RLS)
  functions/           # Edge Functions (Stripe-Webhook, Notification-Cron)
  seed.sql             # Seed-Daten für lokale Entwicklung

docs/                  # Spezifikation, Architektur, DB, Plan, Entscheidungen
```

## 3. Schichten & Datenfluss

```
[ React UI (apps/web) ]
        │  ruft auf
        ▼
[ Server Actions / Route Handlers (apps/web/src/server) ]
        │  validiert mit packages/validation
        │  rechnet mit  packages/domain
        ▼
[ Supabase Client (RLS-gebunden, Server-seitig per User-Session) ]
        ▼
[ PostgreSQL + RLS ]
```

- **Client** nutzt den `anon` Key (RLS erzwingt Zugriff).
- **Server Actions / Route Handler** nutzen einen request-gebundenen
  Supabase-Server-Client mit der User-Session (weiterhin RLS).
- **Service-Role Key** wird **ausschliesslich** in Edge Functions / sicheren
  Server-Kontexten verwendet (Webhooks, Cron) und niemals im Browser-Bundle.

## 4. Pakete im Detail

### packages/domain
Reine, deterministische Funktionen – vollständig unit-getestet:
- `feeding/intervals.ts` – Berechnung der nächsten Mahlzeit (Intervallmodus)
- `feeding/mixed.ts` – Validierung/Berechnung von Mischmahlzeiten
- `feeding/daily-totals.ts` – Tagesmengen, Anzahl, Tagesgrenzen je Zeitzone
- `scheduling/fixed-times.ts` – nächste feste Uhrzeit je Wochentag/Zeitzone
- `notifications/dedupe.ts` – Deduplizierungs-Keys, Quiet-Hours-Logik
- `permissions/roles.ts` – Rollen-/Berechtigungsmodell (Owner/Caregiver/Viewer)
- `time/` – Zeitzonen-Helfer (Tagesgrenzen, „vor X Std Y Min“)

### packages/validation
Zod-Schemas als **Single Source of Truth** für Formulare (React Hook Form) und
Server (Route Handler / Actions). Beispiele: `feedingEntrySchema`,
`babySchema`, `scheduleSchema`, `weightSchema`, `inviteSchema`.

### packages/database-types
`supabase gen types` Ausgabe (`database.generated.ts`) plus komfortable
Row-/Insert-/Update-Aliasse.

### packages/design-tokens
Farbpalette (Light/Dark), Radius, Schatten, Spacing. Wird in
`tailwind.config` der Web-App und später in der Mobile-App referenziert.

### packages/config
- `env.ts` – typsicheres ENV-Parsing (Zod), getrennt nach Client/Server
- `i18n/` – Locale-Typen + deutsches Dictionary (`de.ts`)
- `constants.ts` – z. B. Limits (Notizlänge), Plan-Codes

## 5. Auth & Sessions

Supabase Auth (E-Mail/Passwort). Im Next.js App Router wird die Session über
`@supabase/ssr` mit Cookies verwaltet. Geschützte Routen prüfen die Session in
einem `(app)` Layout bzw. via Middleware-Redirect.

## 6. Benachrichtigungen

Provider-Abstraktion:

```ts
interface NotificationProvider {
  send(notification: NotificationPayload): Promise<NotificationResult>;
}
```

- Web: `WebPushProvider` (VAPID, Service Worker).
- Später: `ExpoPushProvider` ergänzbar ohne Änderung der Aufrufer.
- Versand erfolgt **idempotent** über `notification_jobs` (Status-Maschine +
  `deduplication_key`). Eine Edge Function (`notifications-dispatch`) wird per
  **Supabase Cron** aufgerufen und verarbeitet fällige Jobs.

Texte enthalten **keine** Trinkmengen/Gewichte (Sperrbildschirm-Datenschutz).

## 7. Stripe / Billing

- Checkout Session (monatlich/jährlich, optionale Testphase) via Route Handler.
- Customer Portal Link via Route Handler.
- **Signierter Webhook** als Edge Function (`stripe-webhook`), idempotent über
  `stripe_event_id`. Synchronisiert `billing_entitlements`.
- Zentrale Funktion `getHouseholdEntitlement(householdId)` ist die **einzige**
  Wahrheitsquelle für Zugriffsschutz. Frontend-Status wird nie vertraut.

## 8. Internationalisierung

Alle UI-Strings über `packages/config/i18n`. Default-Locale `de`. Struktur
erlaubt zusätzliche Locales ohne Code-Umbau.

## 9. Qualität & CI

- **Typecheck**: `tsc --noEmit` pro Paket (Turbo-Pipeline).
- **Lint**: ESLint (flat config) + Prettier.
- **Unit/Component**: Vitest + React Testing Library.
- **E2E**: Playwright (`apps/web`).
- **CI**: GitHub Actions führt install → lint → typecheck → test aus.

## 10. Erweiterbarkeit (Mobile)

`packages/domain`, `packages/validation`, `packages/database-types`,
`packages/design-tokens` und `packages/growth-calculations` sind framework-neutral
und werden von `apps/mobile` (Expo) wiederverwendet. Nur die UI- und
Plattform-Adapter unterscheiden sich. Benachrichtigungen nutzen eine
`NotificationProvider`-Abstraktion (Web Push jetzt, Expo später); Mobile-Abos
laufen über RevenueCat (zusätzliche `billing_provider`-Werte vorhanden).

## 11. v2 – Wachstum & körperliche Entwicklung

### `packages/growth-calculations`
Reines, abhängigkeitsfreies Paket:
- `age.ts`: `calculateAgeInDays/Months`, `calculateCorrectedAge`,
  `estimateDueDate` (Frühgeburt: Termin → Wochen/Tage → keine Korrektur).
- `statistics.ts`: `normalCdf`/`normalInverseCdf`, Perzentile ↔ Z-Score.
- `lms.ts`: LMS-Z-Score, Wert-für-Z, Interpolation, Definitionsbereich.
- `references.ts`: Referenzauswahl nach Indikator + Geschlecht; ohne passenden
  Datensatz `null`.
- `percentiles.ts`: `computePercentile`, `buildReferenceCurves`.
- `data/who-lms.ts`: eingebettete WHO-LMS-Werte (generiert, nicht handeditiert).

### Datenfluss Wachstum
UI (`/wachstum`) → Server-Action lädt `growth_measurements` (RLS) → Übergabe an
`growth-calculations` (Einheiten: g→kg, mm→cm) → Recharts rendert individuelle
Verläufe + Perzentilenlinien. Geburtswerte sind eine Messung mit Kontext
`birth`; `growth_measurements` ist die einzige Quelle.

### PWA
Manifest + Service Worker (für Web Push bereits vorhanden) machen die Web-App
installierbar. Charts sind touch- und tastaturfreundlich und ohne Farberkennung
verständlich.

### Navigation
Keine `/verlauf`-Route. Übersicht enthält Tagesnavigation; `/gewicht` wird durch
`/wachstum` ersetzt. Mobile: Bottom-Nav + FAB; Desktop: Übersicht · Wachstum ·
Familie · Einstellungen.
