# Architektur-Entscheidungen (ADR-Light) – Baby Food

Format: Kontext → Entscheidung → Begründung → Konsequenzen.

## ADR-001: Monorepo mit pnpm + Turborepo

**Entscheidung:** Ein Monorepo mit pnpm-Workspaces und Turborepo.
**Begründung:** Web- und (spätere) Mobile-App teilen Domänenlogik, Validierung,
DB-Typen und Design-Tokens. pnpm bietet effizientes, deterministisches
Dependency-Management; Turbo cached Build/Lint/Test-Tasks.
**Konsequenzen:** Klare Paketgrenzen nötig; framework-neutrale Pakete dürfen
nicht von React/Next abhängen.

## ADR-002: Geschäftslogik in `packages/domain`, nicht in Komponenten

**Entscheidung:** Zeit-, Mahlzeiten-, Planungs- und Berechtigungslogik liegt in
reinen, deterministischen Funktionen.
**Begründung:** Testbarkeit (Vitest), Wiederverwendung in Mobile, klare Trennung
von UI. Entspricht der expliziten Vorgabe.
**Konsequenzen:** UI ruft Domain-Funktionen auf; keine versteckte Logik in JSX.

## ADR-003: Zod als Single Source of Truth für Validierung

**Entscheidung:** `packages/validation` definiert Zod-Schemas, genutzt von React
Hook Form **und** serverseitig.
**Begründung:** Konsistente Validierung auf Client + Server, keine Duplikate,
abgeleitete TypeScript-Typen.
**Konsequenzen:** Schemas müssen serialisierbar/umgebungsneutral bleiben.

## ADR-004: Supabase RLS als primäre Autorisierungsgrenze

**Entscheidung:** Zugriffstrennung erfolgt in der Datenbank via RLS; der Client
nutzt nur den `anon`-Key.
**Begründung:** Selbst bei Fehlern in der App-Schicht bleibt die Haushalts-
trennung gewahrt. Defense in depth.
**Konsequenzen:** Service-Role-Key nur in Edge Functions/Servern. RLS-Tests sind
verpflichtend.

## ADR-005: `@supabase/ssr` für Session-Handling im App Router

**Entscheidung:** Cookie-basierte Sessions über `@supabase/ssr`.
**Begründung:** Offizieller, empfohlener Weg für Next.js App Router; Server
Components/Actions erhalten die User-Session sicher.
**Konsequenzen:** Server- und Browser-Client-Factory getrennt halten.

## ADR-006: Mengen in Ganzzahlen (ml / Gramm)

**Entscheidung:** `amount_ml`, `breast_milk_ml`, `formula_ml` als `integer` ml;
Gewicht als `integer` Gramm. Anzeige Gewicht in kg.
**Begründung:** Vermeidet Floating-Point-Fehler; Mischmahlzeiten-Summen sind
exakt prüfbar.
**Konsequenzen:** Umrechnung kg = g/1000 nur in der Darstellungsschicht.

## ADR-007: Notification-Versand über Job-Tabelle + Cron + Edge Function

**Entscheidung:** `notification_jobs` als Status-Maschine mit
`deduplication_key`; eine idempotente Edge Function verarbeitet fällige Jobs,
ausgelöst durch Supabase Cron.
**Begründung:** Zuverlässigkeit (Retries), Idempotenz, Deduplizierung,
serverseitige Ausführung ohne offenes Client-Recht.
**Konsequenzen:** Provider-Abstraktion (`NotificationProvider`) erlaubt späteren
Expo-Provider.

## ADR-008: Stripe als Wahrheitsquelle, Spiegelung in `billing_entitlements`

**Entscheidung:** Signierte, idempotente Webhooks synchronisieren den Abo-Status
nach `billing_entitlements`. Zugriff wird über `getHouseholdEntitlement` geprüft.
**Begründung:** Frontend-Status ist unsicher; Webhooks sind die verlässliche
Quelle. Idempotenz über `stripe_events`.
**Konsequenzen:** UI ist providerneutral; nur Entitlement zählt.

## ADR-009: i18n von Beginn an, Default Deutsch

**Entscheidung:** Zentrales Dictionary in `packages/config/i18n`, Default `de`.
**Begründung:** Vorgabe „UI zuerst Deutsch, Architektur mehrsprachig“.
**Konsequenzen:** Keine hartkodierten UI-Strings in Komponenten.

## ADR-010: Design-Tokens als geteiltes Paket, Dark Mode via CSS-Variablen

**Entscheidung:** Farben/Radius/Schatten in `packages/design-tokens`; Tailwind
liest Tokens; Light/Dark über CSS-Variablen + `class`-Strategie.
**Begründung:** Eine Quelle für Web und Mobile; Dark Mode von Anfang an.
**Konsequenzen:** Komponenten nutzen semantische Klassen statt Hex-Werte.

## ADR-011: Keine medizinischen Aussagen

**Entscheidung:** Keine Empfehlungen oder Bewertungen von Trinkmengen/Gewicht.
`target_daily_ml` ist ein optionales, neutrales Eltern-Ziel ohne Wertung.
**Begründung:** Recht/Ethik/Vorgabe. Tonalität bleibt nicht-alarmistisch.
**Konsequenzen:** UI-Texte und Farben vermeiden Alarm bei „nicht erreicht“.
**Hinweis:** Bezüglich Perzentilen verfeinert durch ADR-012.

---

# v2 – Wachstum & körperliche Entwicklung

## ADR-012: Perzentilen erlaubt, aber ausschliesslich neutrale Visualisierung

**Kontext:** ADR-011 hatte Perzentilen pauschal ausgeschlossen. Die Produktvision
verlangt nun Wachstumskurven mit Perzentilen.
**Entscheidung:** Perzentilen werden berechnet und dargestellt, jedoch nur als
statistische Einordnung – nie als Diagnose, Wertung oder Warnung. Keine roten
Warnflächen, keine Aussagen wie „untergewichtig“. Werte ausserhalb des
Referenzbereichs werden neutral benannt.
**Begründung:** Eltern wünschen Orientierung; medizinische Verantwortung bleibt
bei Fachpersonen.
**Konsequenzen:** Begleittext „… ist eine statistische Einordnung und keine
Diagnose“ und Verweis auf medizinische Fachpersonen sind verpflichtend.

## ADR-013: WHO Child Growth Standards (LMS) als Referenzdatensatz

**Entscheidung:** Referenzdaten sind die WHO Child Growth Standards (0–24 Monate),
übernommen aus den offiziellen, maschinenlesbaren CDC-CSV-Dateien (LMS-Parameter).
Z-Score/Perzentile werden zur Laufzeit aus L, M, S berechnet.
**Begründung:** Offiziell, versioniert, maschinenlesbar; Vorgabe verbietet das
Ablesen aus Grafiken. CDC stellt die WHO-LMS-Werte als CSV bereit.
**Konsequenzen:** Provenienz dokumentiert in `docs/growth-reference.md`; ein
reproduzierbares Konvertierungsskript erzeugt das Datenmodul. Spätere Datensätze
(z. B. >24 Monate) lassen sich additiv ergänzen.

## ADR-014: `growth_measurements` als einzige Quelle für Messwerte (Datum-only)

**Entscheidung:** Gewicht, Länge und Kopfumfang werden gemeinsam pro Datum in
`growth_measurements` gespeichert (`measured_on` als `date`, keine Uhrzeit).
Geburtswerte werden NICHT zusätzlich in `babies` dupliziert, sondern als erste
Messung mit `measurement_context = 'birth'`. Die bisherige Tabelle
`weight_entries` wird abgelöst.
**Begründung:** Vermeidet Doppelspeicherung/Inkonsistenz; Messwerte gehören
fachlich zu einem Datum, nicht zu einer Uhrzeit.
**Konsequenzen:** Einheiten intern: Gewicht in Gramm, Länge/Kopfumfang in
Millimetern; Anzeige in kg/g bzw. cm. Mindestens ein Messwert pro Eintrag.

## ADR-015: Altersberechnung in `packages/growth-calculations`

**Entscheidung:** Alter, korrigiertes Alter (Frühgeburt), LMS-, Z-Score- und
Perzentilenberechnung sowie die Referenzauswahl liegen in einem eigenen, ohne
externe Abhängigkeiten getesteten Paket.
**Begründung:** Korrektheit ist sicherheitsrelevant; reine Funktionen sind
testbar und in Web/Mobile/Edge wiederverwendbar.
**Konsequenzen:** UI enthält keine Berechnungslogik. Korrigiertes Alter bevorzugt
den errechneten Geburtstermin vor der Wochen/Tage-Schätzung.

## ADR-016: Navigation ohne separate Verlaufsseite

**Entscheidung:** Es gibt keine Seite „Verlauf“. Der Mahlzeitenverlauf inkl.
Tagesnavigation (vor/zurück/Heute) ist Teil der Übersicht. Mobile Bottom-Nav:
Übersicht · Wachstum · Einstellungen, plus zentraler FAB „Mahlzeit eintragen“.
Desktop: Übersicht · Wachstum · Familie · Einstellungen.
**Begründung:** Vorgabe; vermeidet doppelte Ansichten und reduziert Komplexität.
**Konsequenzen:** Route `/verlauf` und die reine Gewichtsseite `/gewicht` werden
entfernt bzw. durch `/wachstum` ersetzt.

## ADR-017: PWA zuerst, Recharts für Diagramme

**Entscheidung:** Auslieferung als responsive, installierbare PWA (Manifest +
Service Worker, bereits für Web Push vorhanden). Diagramme mit Recharts; für
Perzentilenkurven ggf. ergänzende SVG-Schichten.
**Begründung:** Schneller Weg zu „App-Gefühl“ ohne Stores; native App folgt unter
`apps/mobile` (Expo/RevenueCat).
**Konsequenzen:** Charts müssen touch-fähige Tooltips haben und ohne
Farberkennung verständlich sein.

## ADR-018: Geschlecht bei Geburt steuert Referenzauswahl

**Entscheidung:** `sex_at_birth` (female/male/intersex/unspecified). WHO-Kurven
existieren nur für weiblich/männlich. Für intersex/unspecified oder fehlende
Angabe wird KEINE Perzentile berechnet – nur der individuelle Verlauf.
**Begründung:** Keine ungenauen/irreführenden Perzentilen; respektvolle, neutrale
Erklärung des Felds in der UI.
**Konsequenzen:** Berechnungs-API gibt `reason: 'no_reference'` zurück; die UI
erklärt dies neutral.
