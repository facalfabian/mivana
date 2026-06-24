# Implementierungsplan & Status – Baby Food

Status-Legende: ⬜ offen · 🟡 in Arbeit · ✅ erledigt

## Phasenübersicht

| Phase | Inhalt | Status |
| --- | --- | --- |
| 0 | Analyse, Dokumentation | ✅ |
| 1 | Projektgrundlage (Monorepo, Next.js, Tailwind, TS, ESLint, CI) | ✅ |
| 2 | Datenbank (Migrationen, Enums, Indizes, Trigger, RLS, Seed, Typen) | ✅ |
| 3 | Authentifizierung | ✅ |
| 4 | Onboarding | ✅ |
| 5 | Babyverwaltung | ✅ |
| 6 | Mahlzeitenerfassung | ✅ |
| 7 | Dashboard | ✅ |
| 8 | Planungslogik | ✅ |
| 9 | Benachrichtigungen | ✅ |
| 10 | Gewicht | ✅ |
| 11 | Familienmitglieder | ✅ |
| 12 | Stripe | ✅ |
| 13 | Datenschutz & Kontoverwaltung | ✅ |
| 14 | Tests & Qualität | ✅ |

## Arbeitslog

### Phase 0 – Analyse & Doku ✅
- Projektordner war leer; Greenfield-Build.
- Tooling: Node v20, npm 10; pnpm via Standalone installiert (`~/Library/pnpm`).
- Doku erstellt: product-spec, architecture, database, decisions, dieser Plan.

### Phase 1 – Projektgrundlage ✅
- pnpm-Workspace + Turborepo, tsconfig.base (strict), ESLint flat config, Prettier.
- packages/config, design-tokens, domain, validation, database-types.
- apps/web (Next.js App Router) + Tailwind + Dark Mode (RGB-Channel-Tokens für /opacity).
- .env.example, CI-fähige Skripte.

### Phase 2 – Datenbank ✅
- Migrationen `0001_init` (Enums/Tabellen/Trigger), `0002_rls` (RLS + SECURITY-DEFINER-Helfer),
  `0003_functions` (`create_household`, `accept_invitation`), `0004_member_view`
  (`get_household_members`).
- Seed-Daten und pgTAP-RLS-Testfälle.
- Handgepflegte Datenbanktypen (`database.generated.ts`).

### Phase 3–7 – Auth, Onboarding, Babys, Mahlzeiten, Dashboard ✅
- Registrierung/Login/Logout/Passwort-Reset, geschützte Routen, Middleware-Session.
- Onboarding (Haushalt + Baby + Erinnerungsart), Babyverwaltung inkl. Archivierung/Wechsel.
- Mahlzeiten: erstellen/bearbeiten/löschen, Tagesliste, Timeline; Dashboard mit Tagesmenge,
  Countdown, nächster/letzter Mahlzeit (Tagesgrenzen per Baby-Zeitzone).

### Phase 8–9 – Planung & Benachrichtigungen ✅
- Intervall-/feste/manuelle Planung; Reminder-Reschedule beim Eintragen (Storno + Dedupe).
- Provider-Abstraktion, Web-Push-Registrierung (Service Worker), Quiet Hours, Präferenzen,
  idempotente Dispatch-Edge-Function mit Wiederholungen.

### Phase 10–11 – Gewicht & Familie ✅
- Gewicht in Gramm gespeichert, Anzeige in kg, Diagramm, Verlauf.
- Einladungen mit gehashten Tokens, Rollen (owner/caregiver/viewer), Rolle ändern, entfernen,
  Haushalt verlassen, Einladung annehmen.

### Phase 12–13 – Stripe & Datenschutz ✅
- Checkout/Portal-Routen, signierte idempotente Webhooks, `getHouseholdEntitlement`.
- Datenexport (JSON), Konto löschen, Haushalt löschen, Datenschutzhinweise.

### Phase 14 – Tests & Qualität ✅
- Unit-Tests: Intervall, Zeitzonen/Tagesgrenzen, Mischmahlzeiten, Tagesmengen,
  Mahlzeit-Bearbeitung, Dedupe, Rollen, Stripe-Status-Mapping, abgelaufene Einladungen.
- Playwright-Smoke + dokumentierte Flows (benötigen lokalen Stack).
- `pnpm typecheck`, `pnpm lint`, `pnpm test` grün; `next build` erfolgreich.

---

# v2 – Wachstum & körperliche Entwicklung

Erweiterung der bestehenden App um Geburtsdaten, Wachstumsmessungen,
Perzentilenkurven, korrigiertes Alter sowie Navigations-Umbau (keine
Verlaufsseite) und PWA. Bestehende MVP-Funktionen bleiben erhalten.

## v2-Phasenübersicht

| Phase | Inhalt | Status |
| --- | --- | --- |
| v2-0 | Analyse, Doku (design-system.md, growth-reference.md, ADR 012–018) | ✅ |
| v2-1 | Grundlage: `growth-calculations`-Paket, Design-Tokens erweitern, PWA-Basis | 🟡 |
| v2-2 | DB: `growth_measurements`, `babies`-Erweiterung, `profiles`-Erweiterung, RLS, Typen, Seed | ⬜ |
| v2-3 | Navigation: Verlauf entfernen, Tagesnavigation in Übersicht, Wachstum-Tab, FAB | ⬜ |
| v2-4 | Onboarding/Babyverwaltung: Geburtsdaten, Geschlecht, Frühgeburt, Geburtseintrag | ⬜ |
| v2-5 | Wachstumsbereich: Messungen erfassen/bearbeiten/löschen, Tabelle, Export | ⬜ |
| v2-6 | Kurven: Recharts, Perzentilenlinien, korrigiertes Alter, neutrale Hinweise | ⬜ |
| v2-7 | Tests: Wachstum-Unit-Tests, Playwright-Flows erweitern | ⬜ |

## v2-Arbeitslog

### v2-0 – Analyse & Doku ✅
- Bestehenden Ordner analysiert (15 Tabellen, Web-App vollständig, `weight_entries`).
- ADR 012–018 ergänzt; `docs/design-system.md` und `docs/growth-reference.md` neu.
- product-spec, architecture, database aktualisiert.

### v2-1 – Grundlage 🟡
- `packages/growth-calculations` erstellt: Alter, korrigiertes Alter,
  LMS/Z-Score/Perzentile, Referenzauswahl, Kurvenaufbereitung.
- WHO-LMS-Daten (CDC-CSV) eingebettet + reproduzierbares Konvertierungsskript.
- 36 Unit-Tests grün (inkl. CDC-Rechenbeispiel als Anker).
- Design-Tokens um Typografie, Gewichte, Spacing, Breakpoints, Touch-Targets erweitert.
- Offen: PWA-Manifest/Install-Prompt finalisieren, Tailwind-Theme an neue Tokens anbinden.

## Qualitäts-Checks nach jeder Phase
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`

## DoD-Tracking (v2)
- [ ] Geburtstag, Geschlecht bei Geburt, Geburtsgewicht/-grösse erfassbar
- [ ] Geburt wird als erste Wachstumsmessung (`birth`) angelegt
- [ ] Frühgeburtlichkeit erfassbar, korrigiertes Alter berücksichtigt
- [ ] Gewicht & Länge nur mit Datum; Kopfumfang optional
- [ ] Wachstumskurven korrekt; Perzentilen aus dokumentiertem Datensatz
- [ ] Keine separate Verlaufsseite; frühere Tage über Übersicht
- [ ] Neutrale, nicht-alarmistische Darstellung (keine roten Warnflächen)
- [x] Referenzberechnung umfassend getestet (`growth-calculations`)

## DoD-Tracking (MVP)
- [x] Registrierung & Login
- [x] Haushalt erstellen
- [x] Mehrere Babys
- [x] Mehrere Mitglieder sehen dieselben Daten (RLS + Einladungen)
- [x] Mahlzeit in wenigen Schritten erfassen
- [x] Mahlzeit bearbeiten/löschen
- [x] Tagesmenge & Verlauf korrekt
- [x] Intervall-/feste/manuelle Planung
- [x] Fällige Erinnerungen werden verschickt (Cron + Edge Function)
- [x] Gewicht optional
- [x] RLS trennt Haushalte
- [x] Stripe serverseitig geprüft
- [x] Kritische Tests grün
- [x] Responsive + Dark Mode
- [x] Keine Secrets im Repo (`.env.example`, Service-Role nur serverseitig)
- [x] Setup/Deployment in README
