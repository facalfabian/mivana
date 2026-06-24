# Wachstums-Referenzdaten

Dieses Dokument hält die Herkunft und Methodik der verwendeten
Wachstums-Referenzdaten fest. Die Daten dienen ausschliesslich der **neutralen
statistischen Einordnung** und **nicht** der medizinischen Diagnose.

## Quelle

| Feld                | Wert                                                                 |
| ------------------- | ------------------------------------------------------------------- |
| Datensatz           | WHO Child Growth Standards                                           |
| Bezugsquelle        | CDC „WHO Growth Charts“ Datendateien (offizielle LMS-Tabellen)      |
| Download-Basis-URL  | `https://ftp.cdc.gov/pub/Health_Statistics/NCHS/growthcharts/`      |
| Übersichtsseite     | `https://www.cdc.gov/growthcharts/who-data-files.htm`               |
| Abrufdatum          | 2026-06-24                                                           |
| Lizenz              | WHO Child Growth Standards – öffentlich, zur freien Nutzung          |
| Unterstütztes Alter | 0–24 Monate (altersbasierte Indikatoren)                            |
| Längenbereich       | 45–110 cm (Gewicht-nach-Länge)                                      |
| Referenzgruppen     | `boys` (männlich), `girls` (weiblich)                              |
| Berechnungsmethode  | LMS (Box-Cox), Z-Score und Perzentile zur Laufzeit berechnet        |

## Verwendete Tabellen

| Indikator                   | Datei (Boys/Girls)                                         | x-Achse        | Einheit |
| --------------------------- | --------------------------------------------------------- | -------------- | ------- |
| Gewicht nach Alter          | `WHO-{Boys,Girls}-Weight-for-age-Percentiles.csv`         | Alter (Monate) | kg      |
| Länge nach Alter            | `WHO-{Boys,Girls}-Length-for-age-Percentiles.csv`         | Alter (Monate) | cm      |
| Kopfumfang nach Alter       | `WHO-{Boys,Girls}-Head-Circumference-for-age-Percentiles.csv` | Alter (Monate) | cm  |
| Gewicht nach Länge          | `WHO-{Boys,Girls}-Weight-for-length-Percentiles.csv`      | Länge (cm)     | kg      |

Die CSV-Dateien enthalten je Zeile `L, M, S` sowie ausgewählte geglättete
Perzentilenwerte. Wir übernehmen ausschliesslich `L, M, S` und berechnen
Perzentilenlinien selbst aus diesen Parametern.

## Methodik (LMS)

Z-Score aus Messwert X:

```text
L ≠ 0:  Z = ((X / M)^L − 1) / (L · S)
L = 0:  Z = ln(X / M) / S
```

Messwert X für einen Z-Score (Perzentilenlinien):

```text
L ≠ 0:  X = M · (1 + L · S · Z)^(1/L)
L = 0:  X = M · exp(S · Z)
```

Perzentile ↔ Z-Score über die Standardnormalverteilung (Φ bzw. Φ⁻¹). L, M, S
werden zwischen den Stützstellen linear interpoliert (CDC-konform). Liegt das
Alter bzw. die Länge ausserhalb des Tabellenbereichs, wird **keine** Perzentile
berechnet.

### Validierung

Als Korrektheitsanker dient das offizielle CDC-Rechenbeispiel
(Gewicht-nach-Alter, 9 Monate, männlich): `L = −0.1600954, M = 9.476500305,
S = 0.11218624`.

- 5. Perzentile (Z = −1.645) → **7.90 kg**
- 9.7 kg → Z ≈ **0.207** → ≈ **58. Perzentile**

Diese Werte werden in `packages/growth-calculations/src/lms.test.ts` geprüft.

## Korrigiertes Alter (Frühgeburtlichkeit)

Bei Geburt vor der vollendeten 37. Woche wird ein korrigiertes Alter verwendet.
Priorität: errechneter Geburtstermin → Schwangerschaftsalter (Wochen/Tage) →
keine Korrektur. Implementiert und getestet in `age.ts`
(`calculateCorrectedAge`). Die UI weist neutral aus, welche Altersart verwendet
wurde.

## Reproduzierbarkeit

Das Datenmodul `packages/growth-calculations/src/data/who-lms.ts` wird aus den
Original-CSVs mit `scripts/convert-who.mjs` erzeugt. Werte werden **nicht** von
Hand bearbeitet und **nicht** aus Grafiken abgelesen.

## Grenzen

- Gültig für 0–24 Monate; darüber hinaus wird nur der individuelle Verlauf
  gezeigt, bis ein passender Datensatz ergänzt wird.
- Keine Perzentilen für `intersex`/`unspecified` oder fehlende Geschlechtsangabe.
- Einzelne Messwerte werden nie automatisch als Problem interpretiert.
