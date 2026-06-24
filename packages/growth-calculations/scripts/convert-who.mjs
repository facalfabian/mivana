/**
 * Konvertiert die offiziellen CDC/WHO-LMS-CSV-Dateien in das TypeScript-Datenmodul
 * `src/data/who-lms.ts`. Reproduzierbar und ohne manuelle Bearbeitung der Werte.
 *
 * Verwendung:
 *   1. CSVs von der CDC herunterladen (siehe URLs unten) nach ./who/
 *   2. node scripts/convert-who.mjs
 *
 * Quelle: WHO Child Growth Standards via CDC WHO Growth Charts data files
 *   https://ftp.cdc.gov/pub/Health_Statistics/NCHS/growthcharts/
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const csvDir = join(here, 'who');
const outFile = join(here, '..', 'src', 'data', 'who-lms.ts');

const FILES = {
  weightForAge: ['WHO-Boys-Weight-for-age-Percentiles.csv', 'WHO-Girls-Weight-for-age-Percentiles.csv'],
  lengthForAge: ['WHO-Boys-Length-for-age-Percentiles.csv', 'WHO-Girls-Length-for-age-Percentiles.csv'],
  headCircumferenceForAge: [
    'WHO-Boys-Head-Circumference-for-age-Percentiles.csv',
    'WHO-Girls-Head-Circumference-for-age-Percentiles.csv',
  ],
  weightForLength: [
    'WHO-Boys-Weight-for-length-Percentiles.csv',
    'WHO-Girls-Weight-for-length-Percentiles.csv',
  ],
};

function parse(file) {
  const raw = readFileSync(join(csvDir, file), 'utf8').replace(/^\uFEFF/, '');
  const lines = raw.trim().split(/\r?\n/);
  lines.shift();
  return lines.map((line) => {
    const c = line.split(',');
    return { x: Number(c[0]), l: Number(c[1]), m: Number(c[2]), s: Number(c[3]) };
  });
}

const data = Object.fromEntries(
  Object.entries(FILES).map(([key, [boys, girls]]) => [
    key,
    { boys: parse(boys), girls: parse(girls) },
  ]),
);

const body = `export const whoLms: WhoLmsData = ${JSON.stringify(data, null, 2)};\n`;
const existing = readFileSync(outFile, 'utf8');
const headerEnd = existing.indexOf('export const whoLms');
writeFileSync(outFile, existing.slice(0, headerEnd) + body);
// eslint-disable-next-line no-console
console.log('wrote', outFile);
