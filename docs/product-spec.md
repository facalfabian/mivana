# Produktspezifikation – Baby Food

> Ein ruhiger, zuverlässiger Begleiter für Eltern zur Planung, Erfassung und
> Auswertung von Babymahlzeiten. **Keine medizinische Anwendung.**

## 1. Vision

Baby Food hilft Eltern und Betreuungspersonen, den Überblick über die Mahlzeiten
eines oder mehrerer Babys zu behalten – ohne Druck, ohne Wertung und ohne
medizinische Aussagen. Die App soll sich anfühlen wie eine ruhige Notiz, nicht
wie ein Alarm.

## 2. Zielgruppe

- Eltern von Säuglingen (0–18 Monate)
- Partner:innen und Betreuungspersonen, die dieselben Daten teilen
- Haushalte mit mehreren Babys (z. B. Zwillinge)

## 3. Nicht-Ziele (Abgrenzung)

Die App ist **keine** medizinische Anwendung. Sie liefert **keine**:

- medizinischen Diagnosen
- automatischen Trinkmengenempfehlungen
- Wachstumskurven oder Perzentilen
- Medikamentendosierungen
- KI-basierten Gesundheitsbewertungen

Ausserhalb des ersten MVP: soziale Funktionen, Chat, Schlaf-/Windel-/Stilltracking
nach Brustseite, Smartwatch-Integrationen, Praxisanbindung.

## 4. Kernfunktionen (MVP)

| Bereich | Funktion |
| --- | --- |
| Konten | Registrierung, Login, Logout, Passwort zurücksetzen, Profil |
| Haushalte | Haushalt erstellen, Mitglieder einladen (Owner/Caregiver/Viewer) |
| Babys | Mehrere Babys anlegen, bearbeiten, archivieren, wechseln |
| Mahlzeiten | Erfassen (ml), Nahrungsart, Mischmahlzeiten, Notiz, bearbeiten, löschen |
| Dashboard | Nächste/letzte Mahlzeit, Countdown, Tagesmenge, Tagesverlauf |
| Planung | Intervall-, feste-Uhrzeiten- und manueller Modus |
| Erinnerungen | Web Push, Quiet Hours, Deduplizierung, Wiederholungsversuche |
| Gewicht | Optionale Einträge in Gramm, Anzeige in kg, Verlauf, einfaches Diagramm |
| Abo | Stripe Checkout, Billing, Customer Portal, serverseitige Prüfung |
| Datenschutz | Datenexport, Konto/Haushalt löschen |

## 5. Wichtige Nutzerflüsse

### 5.1 Mahlzeit eintragen (Kernfluss)

Eine normale Mahlzeit muss in **3–4 Interaktionen** gespeichert sein.

Standardwerte beim Öffnen:
- Uhrzeit: **jetzt**
- Nahrungsart: **zuletzt verwendet**
- Menge: **zuletzt verwendete Menge als Vorschlag**

Änderbar: Uhrzeit, Menge, Nahrungsart, Muttermilch-/Formula-Anteil, Notiz.

### 5.2 Planung

- **Intervall**: nächste Mahlzeit ab der letzten *tatsächlichen* Mahlzeit.
- **Feste Uhrzeiten**: mehrere Uhrzeiten + Wochentage; ein Eintrag verschiebt sie nicht.
- **Manuell**: nächste Mahlzeit mit Datum/Uhrzeit planen.

Aktionen pro Erinnerung: verschieben, überspringen, stornieren, direkt erfassen.

### 5.3 Familienfreigabe

Owner lädt per E-Mail ein → sicheres Token → Empfänger akzeptiert → gemeinsamer
Zugriff gemäss Rolle.

## 6. Rollen & Berechtigungen

| Aktion | Owner | Caregiver | Viewer |
| --- | --- | --- | --- |
| Daten lesen | ✅ | ✅ | ✅ |
| Mahlzeiten/Gewicht erstellen/bearbeiten | ✅ | ✅ | ❌ |
| Babys verwalten | ✅ | ✅ | ❌ |
| Mitglieder/Rollen verwalten | ✅ | ❌ | ❌ |
| Abo verwalten | ✅ | ❌ | ❌ |
| Haushalt löschen | ✅ | ❌ | ❌ |

## 7. Tonalität (verbindlich)

Ruhig, verständlich, unterstützend, nicht wertend, nicht medizinisch alarmistisch.

**Erlaubt:** „Mahlzeit eintragen“, „Letzte Mahlzeit vor 2 Std. 18 Min.“,
„Heute wurden bisher 420 ml erfasst.“, „Alles erfasst.“

**Verboten:** „Dein Baby hat zu wenig getrunken.“, „Mahlzeit verpasst!“,
„Trinkziel nicht erreicht!“, „Du bist im Rückstand.“

## 8. Internationalisierung

Erste Sprache: **Deutsch**. Alle sichtbaren Texte laufen über eine zentrale
Message-Schicht (`packages/config` Locale + `apps/web` i18n-Dictionary), sodass
weitere Sprachen ohne Code-Umbau ergänzt werden können.

## 9. Definition of Done (MVP)

Siehe `implementation-plan.md` → Abschnitt „DoD-Tracking“. Kurzfassung: alle
Kernflüsse funktionieren, RLS trennt Haushalte vollständig, Stripe wird
serverseitig geprüft, kritische Tests grün, Dark Mode + Responsive, keine Secrets
im Repo, Setup in der README.

---

## 10. v2 – Geburtsdaten, Wachstum & Perzentilen

### Geburtsdaten & Frühgeburtlichkeit
Beim Anlegen eines Babys werden Name, Geburtstag und Geschlecht bei Geburt
(Pflicht) sowie Geburtsgewicht, Geburtsgrösse, optional Kopfumfang und
Schwangerschaftsalter (Woche + Tage, errechneter Termin) erfasst. Unbekannte
Werte: „Weiss ich nicht“, später ergänzbar. Das Feld „Geschlecht bei Geburt“ wird
neutral erklärt: Es dient der Auswahl passender Wachstumskurven. Bei Geburt vor
der vollendeten 37. Woche kann ein **korrigiertes Alter** verwendet werden.

### Wachstumsbereich „Wachstum“
Ersetzt die reine Gewichtsseite. Pro Datum (keine Uhrzeit) erfassbar: Gewicht,
Körperlänge, optional Kopfumfang, Messkontext, Notiz. Mindestens ein Messwert.
Ansichten: Gewicht/Länge/Kopfumfang nach Alter, Gewicht nach Länge, sowie
individuelle Verläufe; zusätzlich eine Tabellenansicht und Export.

### Perzentilen – neutral
Perzentilen/Z-Scores basieren auf den dokumentierten WHO-Referenzdaten
(`docs/growth-reference.md`) und werden in `packages/growth-calculations`
berechnet. Darstellung ist **nicht alarmistisch**: keine roten Warnflächen, keine
Diagnosen. Werte ausserhalb des Bereichs werden neutral benannt
(„Dieser Wert liegt ausserhalb des dargestellten Referenzbereichs.“). Begleitend:
„Die Perzentile ist eine statistische Einordnung und keine Diagnose. Besprich
Fragen zum Wachstum mit einer medizinischen Fachperson.“ Fehlt ein passender
Referenzdatensatz (z. B. intersex/unspecified), wird nur der individuelle Verlauf
gezeigt.

### Navigation & PWA
Keine separate Verlaufsseite – der Mahlzeitenverlauf inkl. Tagesnavigation lebt
in der Übersicht. Mobile Bottom-Nav: Übersicht · Wachstum · Einstellungen, plus
zentraler FAB „Mahlzeit eintragen“. Desktop: Übersicht · Wachstum · Familie ·
Einstellungen. Die App ist eine installierbare PWA.
