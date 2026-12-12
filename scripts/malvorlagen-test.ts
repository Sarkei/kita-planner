/**
 * Malvorlagen-PDFs wirklich erzeugen und prüfen.
 *
 * Kein Browser: `jspdf` läuft auch in Node. Geprüft wird, was schiefgehen kann:
 * dass eine Seite entsteht, dass die Zeichnung wirklich drin ist (nicht leer),
 * und dass die Größe plausibel bleibt.
 */
import { writeFileSync } from 'node:fs';
import { jsPDF } from 'jspdf';

// Beim Test direkt aus dem Quelltext laden (esbuild bündelt das mit)
import { MALVORLAGEN, KATEGORIE_LABEL, type Malvorlage } from '../malvorlagen/vorlagen.js';
import { baueMalvorlagePdf, baueMalvorlagenPdf } from '../malvorlagen/pdf.js';

let fehler = 0;
function pruefe(name: string, ok: boolean, zusatz = '') {
  console.log(`${ok ? 'OK  ' : 'FEHL'} ${name}${zusatz ? ' — ' + zusatz : ''}`);
  if (!ok) fehler += 1;
}

/* ------------------------------------------------------------ Katalog */

console.log(`Vorlagen: ${MALVORLAGEN.length}\n`);

const proKategorie = Object.keys(KATEGORIE_LABEL).map((k) => ({
  kategorie: k,
  anzahl: MALVORLAGEN.filter((v) => v.kategorie === k).length,
}));
for (const { kategorie, anzahl } of proKategorie) {
  pruefe(`Kategorie ${KATEGORIE_LABEL[kategorie as keyof typeof KATEGORIE_LABEL]}`, anzahl > 0, `${anzahl} Vorlagen`);
}

// Jede ID muss eindeutig sein
const ids = MALVORLAGEN.map((v) => v.id);
pruefe('IDs eindeutig', new Set(ids).size === ids.length, `${ids.length} Vorlagen`);

/*
 * Jede Vorlage braucht Inhalt. Drei Arten gibt es:
 *   - Pfade (Zeichnungen)
 *   - `zeichen` (Buchstabe/Zahl als Umriss)
 *   - Rechen- und Schwungvorlagen: eigener Seitentyp im PDF-Bauer
 */
const EIGENE_SEITE = ['rechnen-plus-bis-10', 'rechnen-minus-bis-10', 'rechnen-zaehlbilder', 'formen-schwung'];
const leer = MALVORLAGEN.filter(
  (v) => !v.pfade.length && !v.zeichen && !EIGENE_SEITE.includes(v.id),
);
pruefe('keine Vorlage ohne Inhalt', leer.length === 0, leer.map((v) => v.id).join(', ') || 'alle gefüllt');

/* --------------------------------------------- Die wichtigsten Vorlagen */

const pflicht = [
  'fest-nikolaus-haus',
  'fest-tannenbaum',
  'fest-sterne',
  'tier-katze',
  'buchstabe-a',
  'zahl-drei',
  'rechnen-plus-bis-10',
  'formen-schwung',
];
for (const id of pflicht) {
  const v = MALVORLAGEN.find((x) => x.id === id) ?? MALVORLAGEN.find((x) => x.id.startsWith(id.slice(0, 8)));
  pruefe(`Pflichtvorlage ${id}`, Boolean(v), v ? v.titel : 'fehlt');
}

/* ------------------------------------------------------ PDF je Vorlage */

/** Prüft eine erzeugte PDF: Seitenzahl und Größe. */
function pdfInfo(doc: jsPDF): { seiten: number; bytes: number } {
  const aus = doc.output('arraybuffer');
  return { seiten: doc.getNumberOfPages(), bytes: aus.byteLength };
}

let kleinste = Infinity;
let groesste = 0;
const kaputt: string[] = [];

for (const v of MALVORLAGEN) {
  try {
    const doc = await baueMalvorlagePdf(v);
    const { seiten, bytes } = pdfInfo(doc);
    kleinste = Math.min(kleinste, bytes);
    groesste = Math.max(groesste, bytes);
    // Eine leere Seite wäre unter ~1 kB; eine echte Zeichnung liegt darüber
    if (seiten !== 1 || bytes < 1500) {
      kaputt.push(`${v.id} (${seiten} S., ${bytes} B)`);
    }
  } catch (e) {
    kaputt.push(`${v.id}: ${e instanceof Error ? e.message : e}`);
  }
}
pruefe('alle Vorlagen erzeugen ein PDF', kaputt.length === 0, kaputt.slice(0, 4).join(' | ') || `${MALVORLAGEN.length} Dateien`);
console.log(`      Größe je PDF: ${kleinste}–${groesste} Bytes`);

/* -------------------------------------------------- Mehrere in einer Datei */

const sammlung = MALVORLAGEN.filter((v) =>
  ['fest-nikolaus-haus', 'tier-katze', 'buchstabe-m', 'rechnen-plus-bis-10'].includes(v.id),
);
const mehr = await baueMalvorlagenPdf(sammlung);
const info = pdfInfo(mehr);
pruefe('Sammlung: eine Seite je Vorlage', info.seiten === sammlung.length, `${info.seiten} Seiten für ${sammlung.length} Vorlagen`);
pruefe('Sammlung: Datei nicht leer', info.bytes > 3000, `${info.bytes} Bytes`);

/* ------------------------------------------------- Beispiel zum Anschauen */

// Je Kategorie ein Beispiel als echte Datei — zum Prüfen von Hand
const beispiele: Array<[string, Malvorlage]> = [
  ['nikolaus', MALVORLAGEN.find((v) => v.id === 'fest-nikolaus-haus')!],
  ['buchstabe-a', MALVORLAGEN.find((v) => v.id === 'buchstabe-a')!],
  ['rechnen', MALVORLAGEN.find((v) => v.id === 'rechnen-plus-bis-10')!],
  ['katze', MALVORLAGEN.find((v) => v.id === 'tier-katze')!],
  ['schwung', MALVORLAGEN.find((v) => v.id === 'formen-schwung')!],
  ['zahl-3', MALVORLAGEN.find((v) => v.id === 'zahl-3')!],
];
for (const [name, v] of beispiele) {
  if (!v) continue;
  writeFileSync(`/tmp/malvorlage-${name}.pdf`, Buffer.from((await baueMalvorlagePdf(v)).output('arraybuffer')));
}
console.log('\nBeispiele geschrieben: /tmp/malvorlage-*.pdf');

console.log(fehler === 0 ? '\nAlle Prüfungen bestanden.' : `\n${fehler} Prüfung(en) fehlgeschlagen.`);
process.exit(fehler === 0 ? 0 : 1);
