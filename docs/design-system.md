# Design-System – Baby Food

Ruhig, warm, modern, vertrauenswürdig. Mobile First, barrierearm, Dark Mode von
Anfang an. Quelle der Wahrheit: `packages/design-tokens` (von Web und später
Mobile genutzt). Komponenten verwenden **semantische Tailwind-Klassen**, keine
Hex-Werte.

## Prinzipien

- Keine stereotypischen Rosa/Blau-Babyfarben.
- Grosse Touch-Flächen (min. 44 px), grosse Zahlen für Menge/Uhrzeit/Messwerte.
- Klare visuelle Hierarchie, abgerundete Karten, dezente Schatten.
- Gute Kontraste, sichtbare Fokuszustände, vollständige Tastaturbedienung.
- Keine aggressiven Warnfarben für Tagesziele oder Perzentilen.
- Skeleton-States beim Laden, hilfreiche leere Zustände.
- Diagramme auch ohne Farberkennung verständlich (Form/Label/Strichart).

## Farben

| Rolle             | Light     | Dark      | Token (`palette`) |
| ----------------- | --------- | --------- | ----------------- |
| Hintergrund       | `#FAF8F5` | `#1C201E` | `background`      |
| Primär            | `#657A6A` | `#8AA38F` | `primary`         |
| Sekundär          | `#6F8296` | `#90A3B6` | `secondary`       |
| Akzent            | `#D8B59A` | `#E0C2A8` | `accent`          |
| Kartenhintergrund | `#FFFFFF` | `#262B28` | `card`            |
| Text              | `#2E3432` | `#ECEFED` | `text`            |
| Sekundärtext      | `#69716D` | `#A7AFAA` | `textSecondary`   |
| Warnung           | `#C58A42` | `#D9A45E` | `warning`         |
| Fehler            | `#B45B5B` | `#CC7B7B` | `error`           |

Umsetzung: CSS-Variablen als RGB-Kanäle (`--color-x: R G B;`), Tailwind nutzt
`rgb(var(--color-x) / <alpha-value>)`. Dark Mode über `class`-Strategie.

Warnung/Fehler sind **funktional** (z. B. Formularfehler), **nicht** für
Trinkmengen, Tagesziele oder Perzentilen. Dort gelten neutrale Farben.

## Typografie (`fontSize`, `fontWeight`)

`xs 0.75 · sm 0.875 · base 1 · lg 1.125 · xl 1.375 · metric 2 · display 2.75`
(rem). Gewichte: `regular 400 · medium 500 · semibold 600 · bold 700`. Grosse
Kennzahlen (Countdown, Tagesmenge, letzte Messung) nutzen `metric`/`display`.

## Abstände, Radien, Schatten, Breakpoints

- `spacing`: `xs 0.25 … 3xl 3` (rem), grosszügig für Touch.
- `radius`: `sm 0.5 · md 0.875 · lg 1.25 · xl 1.75 · full`.
- `shadow`: `card` (dezent), `raised` (für FAB/Overlays).
- `touchTarget`: `min 44px`, `comfortable 48px`.
- `breakpoint`: `sm 640 · md 768 · lg 1024 · xl 1280` (Mobile First; `md` trennt
  Mobile-Bottom-Nav von Desktop-Seitennavigation).

## Navigationsmuster

- **Mobile:** Bottom-Nav (Übersicht · Wachstum · Einstellungen) + hervorgehobener
  zentraler FAB „Mahlzeit eintragen“.
- **Desktop (≥ md):** Seiten-/Topnavigation (Übersicht · Wachstum · Familie ·
  Einstellungen).
- Keine separate „Verlauf“-Seite.

## Komponentenrichtlinien

- **Karten:** `bg-card`, `rounded-lg/xl`, `shadow-card`, grosszügiges Padding.
- **Buttons:** primär gefüllt, mind. 44 px Höhe, klarer Fokusring; FAB rund,
  `shadow-raised`.
- **Formulare:** React Hook Form + Zod; Labels immer sichtbar; Fehlertexte ruhig;
  „Weiss ich nicht“ als legitime Option bei Geburtswerten.
- **Leere Zustände:** erklärend und ermutigend („Du kannst die Angaben später
  ergänzen.“).
- **Skeletons:** für Übersicht, Messlisten und Diagramme.

## Diagramme (Recharts)

- Touch-fähige Tooltips (nicht nur Hover).
- Perzentilenlinien zusätzlich durch Beschriftung/Strichführung unterscheidbar,
  nicht allein durch Farbe.
- Achsen mit Einheit und verwendeter Altersart beschriften.
- Keine roten Warnflächen; Werte ausserhalb des Referenzbereichs neutral
  benennen.
- Auf kleinen Bildschirmen horizontal gut lesbar (Scroll/kompakte Achsen).

## Barrierefreiheit

- Kontrast ≥ WCAG AA, sichtbarer Fokus, `aria-current` in Navigation.
- Keine reine Farbcodierung von Information.
- Bedienbare Ziele ≥ 44 px; Tastaturpfade für alle Aktionen.

## Tonalität (Kurzfassung)

Ruhig, unterstützend, nicht wertend, nicht alarmistisch. Beispiele und Verbote
siehe `docs/product-spec.md` und der Produktvorgabe (Abschnitt „Tonalität“).
