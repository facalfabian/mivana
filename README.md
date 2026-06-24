# Baby Food

Ein ruhiger, zuverlässiger Begleiter für Eltern: Mahlzeiten eines oder mehrerer Babys planen,
erfassen und auswerten. Baby Food ist **keine medizinische Anwendung** und ersetzt keine
ärztliche Beratung.

## Funktionsumfang (MVP)

- Mehrere Babys pro Haushalt verwalten
- Mahlzeiten in Millilitern erfassen (Muttermilch, Formula, Mischung, Sonstiges)
- Intervall-, feste und manuelle Planung mit Erinnerungen (Web Push)
- Dashboard mit Tagesmenge, Countdown, letzter/nächster Mahlzeit (zeitzonenbewusst)
- Optionale Gewichtserfassung mit einfachem Diagramm
- Familienfreigabe mit Rollen (Owner, Caregiver, Viewer) und sicheren Einladungstokens
- Abonnement über Stripe (monatlich/jährlich, Customer Portal, serverseitig geprüft)
- Datenexport, Konto-/Haushaltslöschung
- Deutsch als Standardsprache, Architektur für Mehrsprachigkeit vorbereitet
- Dark Mode, mobil-zuerst, tastaturbedienbar

## Tech-Stack

- **Monorepo:** pnpm Workspaces + Turborepo
- **Web:** Next.js 14 (App Router), React 18, Tailwind CSS
- **Backend:** Supabase (PostgreSQL, Auth, Row Level Security, Edge Functions, Cron)
- **Validierung:** Zod · **Forms:** React Hook Form
- **Zahlungen:** Stripe (Checkout, Billing, Portal, Webhooks)
- **Tests:** Vitest, React Testing Library, Playwright
- **Sprache:** TypeScript (Strict Mode)

## Repository-Struktur

```text
apps/
  web/                 # Next.js Web-App
packages/
  config/              # Env-Parsing, Konstanten, i18n
  design-tokens/       # Farb-/Radius-/Schatten-Tokens
  database-types/      # Supabase-Datenbanktypen + Enums
  domain/              # Reine Geschäftslogik (Zeit, Intervalle, Rollen, Billing)
  validation/          # Zod-Schemas
supabase/
  migrations/          # SQL-Migrationen (Tabellen, RLS, Funktionen)
  functions/           # Edge Functions (stripe-webhook, notifications-dispatch)
  tests/               # RLS-Testfälle
  seed.sql
docs/                  # Spezifikation, Architektur, DB, Entscheidungen, Plan
```

## Voraussetzungen

- Node.js >= 20
- pnpm >= 9 (`corepack enable` oder Standalone-Installer)
- Supabase CLI (für lokale DB/Functions)
- Stripe CLI (optional, für Webhook-Tests)

## Setup

```bash
# 1. Abhängigkeiten installieren
pnpm install

# 2. Umgebungsvariablen anlegen
cp .env.example .env        # Wurzelverzeichnis
cp .env.example apps/web/.env.local

# 3. Lokales Supabase starten
supabase start
supabase db reset           # wendet Migrationen + seed.sql an

# 4. Web-App starten
pnpm --filter @baby-food/web dev
```

Die App läuft unter `http://localhost:3000`.

### Umgebungsvariablen

Alle benötigten Variablen sind in [`.env.example`](./.env.example) dokumentiert. Wichtig:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` – Client + Server
- `SUPABASE_SERVICE_ROLE_KEY` – **nur serverseitig** (nie im Browser)
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_*`
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` – Web Push
- `CRON_SECRET` – schützt die Dispatch-Funktion

> Es gehören **niemals** echte Secrets ins Repository.

## Skripte

```bash
pnpm typecheck     # TypeScript über alle Pakete
pnpm lint          # ESLint
pnpm test          # Vitest (Unit/Component)
pnpm build         # Builds über alle Pakete
pnpm --filter @baby-food/web test:e2e   # Playwright (benötigt laufenden Stack)
```

## Tests

- **Unit/Domain:** `pnpm test` – deckt Intervalle, Zeitzonen/Tagesgrenzen, Mischmahlzeiten,
  Tagesmengen, Mahlzeit-Bearbeitung, Benachrichtigungs-Dedupe, Rollen, Stripe-Status-Mapping und
  abgelaufene Einladungen ab.
- **RLS:** `supabase/tests/rls.test.sql` (pgTAP) prüft die Trennung zwischen Haushalten.
- **E2E:** `apps/web/e2e` – öffentliche Seiten laufen ohne Stack; authentifizierte Flows
  benötigen ein laufendes Supabase mit Seed (`E2E_SUPABASE_READY=1`, `E2E_EMAIL`, `E2E_PASSWORD`).

## Supabase Edge Functions

```bash
supabase functions deploy stripe-webhook
supabase functions deploy notifications-dispatch
```

- `stripe-webhook`: verifiziert Signaturen, ist idempotent (`stripe_events`) und synchronisiert
  `billing_entitlements`.
- `notifications-dispatch`: wird per Cron aufgerufen, verarbeitet fällige `notification_jobs`
  unter Beachtung von Quiet Hours und Wiederholungen.

## Deployment

1. **Datenbank:** Supabase-Projekt anlegen, `supabase db push` für Migrationen, Cron-Job für
   `notifications-dispatch` einrichten.
2. **Web:** Auf Vercel (oder kompatibel) deployen, Umgebungsvariablen setzen, `pnpm build`.
3. **Stripe:** Produkte/Preise anlegen, Preis-IDs als Env setzen, Webhook-Endpoint auf die
   deployte `stripe-webhook`-Function zeigen lassen.
4. **Web Push:** VAPID-Schlüsselpaar generieren und als Env hinterlegen.

## Dokumentation

- [Produktspezifikation](./docs/product-spec.md)
- [Architektur](./docs/architecture.md)
- [Datenbank](./docs/database.md)
- [Entscheidungen (ADR-Light)](./docs/decisions.md)
- [Implementierungsplan & Status](./docs/implementation-plan.md)

## Lizenz & Hinweis

Baby Food liefert keine medizinischen Diagnosen, Trinkmengenempfehlungen oder Bewertungen.
Inhalte dienen ausschließlich der persönlichen Organisation.
