/**
 * Malvorlagen: Zeichnungen als SVG-Pfade.
 *
 * Warum SVG und nicht eingebettete Bilder: eine Malvorlage muss beim Drucken
 * auf A4 gestochen scharf sein. Rasterbilder werden beim Vergrößern unscharf,
 * Vektoren nicht. Außerdem ist eine Vorlage dadurch ein paar Kilobyte statt
 * mehrerer hundert — die Auswahl lädt sofort.
 *
 * Aufbau einer Vorlage:
 *  - `pfade`   — die Linien der Zeichnung (schwarz, gleichmäßig dünn)
 *  - `hilfen`  — Lineatur für Schreibvorlagen (Buchstaben, Zahlen, Rechnen),
 *                bewusst heller, damit das Kind darüber schreibt
 *  - `felder`  — Bereiche, die farbig gefüllt werden dürfen (optional)
 *
 * Alle Koordinaten liegen in einem 100×100-Raster; die Anzeige skaliert.
 */

export type MalvorlageKategorie =
  | 'buchstaben'
  | 'zahlen'
  | 'rechnen'
  | 'formen'
  | 'tiere'
  | 'feste'
  | 'alltag';

export type Malvorlage = {
  id: string;
  titel: string;
  kategorie: MalvorlageKategorie;
  /** Kurze Beschreibung für die Karte. */
  hinweis: string;
  /** Zielgruppe, für die es gedacht ist. */
  zielgruppe: 'krippe' | 'regelgruppe' | 'vorschule' | 'alle';
  /** Linien der Zeichnung. */
  pfade: string[];
  /** Helle Hilfslinien (Lineatur, Schreibrichtungs-Pfeile). */
  hilfen?: string[];
  /** Flächen, die ausgemalt werden können. */
  felder?: string[];
  /**
   * Großbuchstabe oder Zahl, der als Umriss gezeichnet wird — für Vorlagen,
   * die aus einer Schriftart erzeugt werden (siehe `buchstabenVorlage`).
   */
  zeichen?: string;
};

export const KATEGORIE_LABEL: Record<MalvorlageKategorie, string> = {
  buchstaben: 'Buchstaben',
  zahlen: 'Zahlen',
  rechnen: 'Rechnen',
  formen: 'Formen',
  tiere: 'Tiere',
  feste: 'Feste & Jahreszeiten',
  alltag: 'Alltag',
};

/* ------------------------------------------------------------- Bausteine */

/** Haus vom Nikolaus — die klassische Zeichnung in einem Zug, 8 Striche. */
const hausVomNikolaus: string[] = [
  'M20 85 L20 45 L50 20 L80 45 L80 85 Z', // Grundriss + Dach in einem
  'M20 85 L80 45', // Diagonale 1
  'M20 45 L80 85', // Diagonale 2
];

/** Einfacher Tannenbaum aus drei Dreiecken und einem Stamm. */
const tannenbaum: string[] = [
  'M50 10 L70 38 L58 38 L76 62 L62 62 L82 86 L18 86 L38 62 L24 62 L42 38 L30 38 Z',
  'M44 86 L44 95 L56 95 L56 86',
];

/** Schneemann aus drei Kreisen, Hut und Nase. */
const schneemann: string[] = [
  'M50 46 m-10 0 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0', // Kopf
  'M50 66 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0', // Bauch
  'M50 89 m-22 0 a22 22 0 1 0 44 0 a22 22 0 1 0 -44 0', // unten
  'M38 34 L62 34 L62 30 L38 30 Z', // Hutkrempe
  'M44 30 L44 20 L56 20 L56 30', // Hut
  'M50 46 L62 50 L50 52', // Nase
];

/** Herz — für Muttertag und Valentinstag. */
const herz: string[] = [
  'M50 88 C20 66 8 48 8 34 C8 20 20 12 32 12 C40 12 47 17 50 24 C53 17 60 12 68 12 C80 12 92 20 92 34 C92 48 80 66 50 88 Z',
];

/** Stern mit fünf Zacken. */
const stern: string[] = [
  'M50 8 L61 38 L93 38 L67 57 L77 88 L50 69 L23 88 L33 57 L7 38 L39 38 Z',
];

/** Blume mit Blütenblättern, Stiel und zwei Blättern. */
const blume: string[] = [
  'M50 34 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0', // Mitte
  'M50 26 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0', // oben
  'M58 34 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0', // rechts
  'M50 42 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0', // unten
  'M42 34 m-9 0 a9 9 0 1 0 18 0 a9 9 0 1 0 -18 0', // links
  'M50 43 L50 92', // Stiel
  'M50 62 C38 56 30 60 28 70 C38 72 46 68 50 62', // Blatt links
  'M50 74 C62 68 70 72 72 82 C62 84 54 80 50 74', // Blatt rechts
];

/** Apfel — rund mit Stiel und Blatt. */
const apfel: string[] = [
  'M50 30 C34 18 12 30 12 54 C12 78 34 94 50 88 C66 94 88 78 88 54 C88 30 66 18 50 30 Z',
  'M50 30 L50 14',
  'M50 18 C58 10 68 12 70 18 C66 26 56 26 50 18',
];

/** Katze — Kopf mit Ohren, Augen, Nase, Schnurrhaaren. */
const katze: string[] = [
  'M50 30 C30 30 20 44 20 58 C20 76 34 88 50 88 C66 88 80 76 80 58 C80 44 70 30 50 30 Z',
  'M28 38 L22 16 L40 24', // Ohr links
  'M72 38 L78 16 L60 24', // Ohr rechts
  'M38 54 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0', // Auge
  'M62 54 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0', // Auge
  'M50 66 L46 70 L54 70 Z', // Nase
  'M50 70 C50 76 44 78 40 76', // Mund
  'M50 70 C50 76 56 78 60 76',
  'M20 62 L6 58', // Schnurrhaare
  'M20 68 L6 70',
  'M80 62 L94 58',
  'M80 68 L94 70',
];

/** Hund — Kopf mit Schlappohren und Schnauze. */
const hund: string[] = [
  'M50 26 C32 26 22 40 22 56 C22 74 34 88 50 88 C66 88 78 74 78 56 C78 40 68 26 50 26 Z',
  'M24 34 C14 36 8 48 12 62 C16 72 24 72 28 66', // Ohr links
  'M76 34 C86 36 92 48 88 62 C84 72 76 72 72 66', // Ohr rechts
  'M40 52 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0',
  'M60 52 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0',
  'M50 62 L44 68 L56 68 Z', // Nase
  'M50 68 C50 74 44 76 40 74',
  'M50 68 C50 74 56 76 60 74',
];

/** Haus mit Dach, Tür, Fenster, Kamin und Sonne. */
const haus: string[] = [
  'M20 50 L50 22 L80 50', // Dach
  'M24 48 L24 88 L76 88 L76 48', // Wände
  'M42 88 L42 66 L58 66 L58 88', // Tür
  'M30 56 L40 56 L40 66 L30 66 Z', // Fenster links
  'M62 56 L72 56 L72 66 L62 66 Z', // Fenster rechts
  'M66 22 L66 10 L74 10 L74 30', // Kamin
  'M8 18 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0', // Sonne
  'M8 6 L8 2',
  'M8 30 L8 34',
  'M20 18 L16 14',
];

/** Auto — Seitenansicht mit Rädern und Fenstern. */
const auto: string[] = [
  'M10 62 L10 50 C10 44 14 42 20 42 L30 42 L40 28 L62 28 L72 42 L84 44 C90 46 92 50 92 56 L92 62 Z',
  'M34 42 L44 32 L60 32 L66 42 Z', // Fenster
  'M24 62 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0', // Rad vorn
  'M74 62 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0', // Rad hinten
  'M10 56 L6 56', // Lampe
];

/** Schmetterling — symmetrische Flügel. */
const schmetterling: string[] = [
  'M50 30 L50 84', // Körper
  'M50 34 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0', // Kopf
  'M50 44 C30 20 6 34 14 52 C20 66 40 62 50 52', // Flügel oben links
  'M50 44 C70 20 94 34 86 52 C80 66 60 62 50 52', // Flügel oben rechts
  'M50 56 C34 62 16 76 26 86 C36 94 48 78 50 64', // Flügel unten links
  'M50 56 C66 62 84 76 74 86 C64 94 52 78 50 64', // Flügel unten rechts
  'M46 30 C40 22 34 18 28 18', // Fühler
  'M54 30 C60 22 66 18 72 18',
];

/** Nikolausstiefel — für den 6. Dezember. */
const stiefel: string[] = [
  'M30 14 L58 14 L58 62 L74 62 C86 62 90 70 90 78 C90 86 84 90 76 90 L30 90 Z',
  'M30 14 L30 90',
  'M30 30 L58 30', // Stulp
  'M62 70 L70 70 L70 78 L62 78 Z', // Flicken
];

/** Osterei mit Zickzack-Muster. */
const osterei: string[] = [
  'M50 8 C34 30 18 46 18 62 C18 80 32 92 50 92 C68 92 82 80 82 62 C82 46 66 30 50 8 Z',
  'M26 52 L34 46 L42 54 L50 46 L58 54 L66 46 L74 54', // Zickzack
  'M30 74 L38 68 L46 76 L54 68 L62 76 L70 68',
];

/** Kürbis — für Halloween und Erntedank. */
const kuerbis: string[] = [
  'M50 26 C34 26 18 38 18 58 C18 80 34 92 50 92 C66 92 82 80 82 58 C82 38 66 26 50 26 Z',
  'M38 28 C30 42 30 76 38 90', // Rippe
  'M62 28 C70 42 70 76 62 90',
  'M50 12 L50 26', // Stiel
  'M50 16 C58 10 66 14 66 20 C60 24 54 22 50 16', // Blatt
];

/** Regenschirm. */
const regenschirm: string[] = [
  'M8 46 C8 24 28 10 50 10 C72 10 92 24 92 46 Z',
  'M8 46 C16 52 24 52 32 46 C40 52 48 52 56 46 C64 52 72 52 80 46 C86 50 90 48 92 46',
  'M50 46 L50 82 C50 92 40 92 38 86', // Stiel mit Haken
];

/* --------------------------------------------------------- Geometrisches */

/** Kreis mit Mittelpunkt (für Schwungübungen). */
const kreis: string[] = ['M50 50 m-40 0 a40 40 0 1 0 80 0 a40 40 0 1 0 -80 0'];
/** Quadrat. */
const quadrat: string[] = ['M12 12 L88 12 L88 88 L12 88 Z'];
/** Dreieck. */
const dreieck: string[] = ['M50 10 L90 86 L10 86 Z'];
/** Raute. */
const raute: string[] = ['M50 8 L88 50 L50 92 L12 50 Z'];
/** Rechteck. */
const rechteck: string[] = ['M10 25 L90 25 L90 75 L10 75 Z'];

/* ------------------------------------------------------------ Katalog */

export const MALVORLAGEN: Malvorlage[] = [
  /* Buchstaben — Umriss wird aus der Schrift erzeugt, siehe `schreibZeilen` */
  ...[
    ['A', 'Apfel'], ['B', 'Ball'], ['C', 'Clown'], ['D', 'Drache'],
    ['E', 'Elefant'], ['F', 'Fisch'], ['G', 'Giraffe'], ['H', 'Haus'],
    ['I', 'Igel'], ['J', 'Jäger'], ['K', 'Katze'], ['L', 'Löwe'],
    ['M', 'Maus'], ['N', 'Nest'], ['O', 'Ofen'], ['P', 'Pferd'],
    ['Q', 'Quelle'], ['R', 'Rose'], ['S', 'Sonne'], ['T', 'Tanne'],
    ['U', 'Uhu'], ['V', 'Vogel'], ['W', 'Wolke'], ['X', 'Xylophon'],
    ['Y', 'Yacht'], ['Z', 'Zebra'],
  ].map(([buchstabe, wort]) => ({
    id: `buchstabe-${buchstabe.toLowerCase()}`,
    titel: `Buchstabe ${buchstabe}`,
    kategorie: 'buchstaben' as MalvorlageKategorie,
    hinweis: `${buchstabe} wie ${wort} — Umriss zum Nachspuren, darunter Schreibzeilen`,
    zielgruppe: 'vorschule' as const,
    pfade: [],
    zeichen: buchstabe,
  })),

  /* Zahlen */
  ...[
    ['1', 'eins'], ['2', 'zwei'], ['3', 'drei'], ['4', 'vier'], ['5', 'fünf'],
    ['6', 'sechs'], ['7', 'sieben'], ['8', 'acht'], ['9', 'neun'], ['10', 'zehn'],
  ].map(([zahl, wort]) => ({
    id: `zahl-${wort}`,
    titel: `Zahl ${zahl}`,
    kategorie: 'zahlen' as MalvorlageKategorie,
    hinweis: `${zahl} — Umriss zum Nachspuren, darunter Zählkästchen`,
    zielgruppe: 'vorschule' as const,
    pfade: [],
    zeichen: zahl,
  })),

  /* Rechnen */
  {
    id: 'rechnen-plus-bis-10',
    titel: 'Plus bis 10',
    kategorie: 'rechnen',
    hinweis: 'Rechenzeilen mit Zahlenraum bis 10 — Rechenweg freilassen',
    zielgruppe: 'vorschule',
    pfade: [],
  },
  {
    id: 'rechnen-minus-bis-10',
    titel: 'Minus bis 10',
    kategorie: 'rechnen',
    hinweis: 'Rechenzeilen mit Zahlenraum bis 10',
    zielgruppe: 'vorschule',
    pfade: [],
  },
  {
    id: 'rechnen-zaehlbilder',
    titel: 'Zählen und eintragen',
    kategorie: 'rechnen',
    hinweis: 'Bildgruppen zählen, Zahl in das Kästchen schreiben',
    zielgruppe: 'vorschule',
    pfade: [],
  },

  /* Formen */
  { id: 'formen-kreis', titel: 'Kreis', kategorie: 'formen', hinweis: 'Großer Umriss zum Ausmalen und Nachfahren', zielgruppe: 'krippe', pfade: kreis },
  { id: 'formen-quadrat', titel: 'Quadrat', kategorie: 'formen', hinweis: 'Großer Umriss zum Ausmalen', zielgruppe: 'krippe', pfade: quadrat },
  { id: 'formen-dreieck', titel: 'Dreieck', kategorie: 'formen', hinweis: 'Großer Umriss zum Ausmalen', zielgruppe: 'krippe', pfade: dreieck },
  { id: 'formen-raute', titel: 'Raute', kategorie: 'formen', hinweis: 'Großer Umriss zum Ausmalen', zielgruppe: 'krippe', pfade: raute },
  { id: 'formen-rechteck', titel: 'Rechteck', kategorie: 'formen', hinweis: 'Großer Umriss zum Ausmalen', zielgruppe: 'krippe', pfade: rechteck },
  {
    id: 'formen-schwung',
    titel: 'Schwungübungen',
    kategorie: 'formen',
    hinweis: 'Wellen, Bögen und Zickzack zum Nachfahren — Vorübung fürs Schreiben',
    zielgruppe: 'regelgruppe',
    pfade: [],
  },

  /* Tiere */
  { id: 'tier-katze', titel: 'Katze', kategorie: 'tiere', hinweis: 'Kopf mit Ohren, Augen und Schnurrhaaren', zielgruppe: 'alle', pfade: katze },
  { id: 'tier-hund', titel: 'Hund', kategorie: 'tiere', hinweis: 'Kopf mit Schlappohren', zielgruppe: 'alle', pfade: hund },
  { id: 'tier-schmetterling', titel: 'Schmetterling', kategorie: 'tiere', hinweis: 'Symmetrische Flügel zum Ausmalen', zielgruppe: 'alle', pfade: schmetterling },
  { id: 'tier-fisch', titel: 'Fisch', kategorie: 'tiere', hinweis: 'Mit Schuppen und Flossen', zielgruppe: 'alle', pfade: [
    'M18 50 C18 30 42 18 62 18 C82 18 94 34 94 50 C94 66 82 82 62 82 C42 82 18 70 18 50 Z',
    'M18 50 L4 34 L4 66 Z',
    'M58 34 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0',
    'M40 40 C50 46 60 46 70 40',
    'M40 60 C50 66 60 66 70 60',
  ] },
  { id: 'tier-igel', titel: 'Igel', kategorie: 'tiere', hinweis: 'Mit Stacheln und Apfel auf dem Rücken', zielgruppe: 'alle', pfade: [
    'M20 76 C20 56 34 40 54 40 C74 40 88 56 88 76 Z',
    'M22 62 L14 50', 'M32 54 L26 40', 'M44 48 L40 32', 'M58 46 L56 30', 'M72 50 L74 34', 'M84 58 L90 44',
    'M12 76 L92 76',
    'M24 70 m-3 0 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0',
  ] },
  { id: 'tier-uhu', titel: 'Uhu', kategorie: 'tiere', hinweis: 'Große Augen, Flügel, Federn', zielgruppe: 'alle', pfade: [
    'M50 20 C32 20 22 36 22 56 C22 76 34 90 50 90 C66 90 78 76 78 56 C78 36 68 20 50 20 Z',
    'M30 22 L26 6 L42 18', 'M70 22 L74 6 L58 18',
    'M38 46 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0',
    'M62 46 m-7 0 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0',
    'M50 56 L46 62 L54 62 Z',
    'M34 74 C38 80 44 82 50 82 C56 82 62 80 66 74',
  ] },

  /* Feste & Jahreszeiten */
  { id: 'fest-nikolaus-haus', titel: 'Haus vom Nikolaus', kategorie: 'feste', hinweis: 'Die klassische Zeichnung in einem Zug — acht Striche', zielgruppe: 'regelgruppe', pfade: hausVomNikolaus },
  { id: 'fest-nikolaus-stiefel', titel: 'Nikolausstiefel', kategorie: 'feste', hinweis: 'Stiefel für den 6. Dezember, mit Flicken zum Ausmalen', zielgruppe: 'alle', pfade: stiefel },
  { id: 'fest-tannenbaum', titel: 'Tannenbaum', kategorie: 'feste', hinweis: 'Drei Etagen und Stamm — Kugeln selbst malen', zielgruppe: 'alle', pfade: tannenbaum },
  { id: 'fest-stern', titel: 'Stern', kategorie: 'feste', hinweis: 'Fünfzackiger Stern für Weihnachten', zielgruppe: 'alle', pfade: stern },
  { id: 'fest-schneemann', titel: 'Schneemann', kategorie: 'feste', hinweis: 'Drei Kugeln, Hut und Nase', zielgruppe: 'alle', pfade: schneemann },
  { id: 'fest-osterei', titel: 'Osterei', kategorie: 'feste', hinweis: 'Mit Zickzack-Muster zum Ausmalen', zielgruppe: 'alle', pfade: osterei },
  { id: 'fest-kuerbis', titel: 'Kürbis', kategorie: 'feste', hinweis: 'Für Halloween und Erntedank', zielgruppe: 'alle', pfade: kuerbis },
  { id: 'fest-herz', titel: 'Herz', kategorie: 'feste', hinweis: 'Für Muttertag und Valentinstag', zielgruppe: 'alle', pfade: herz },
  { id: 'fest-blume', titel: 'Blume', kategorie: 'feste', hinweis: 'Für Frühling und Muttertag', zielgruppe: 'alle', pfade: blume },

  /* Alltag */
  { id: 'alltag-haus', titel: 'Haus', kategorie: 'alltag', hinweis: 'Mit Dach, Tür, Fenstern und Sonne', zielgruppe: 'alle', pfade: haus },
  { id: 'alltag-auto', titel: 'Auto', kategorie: 'alltag', hinweis: 'Seitenansicht mit Rädern und Fenstern', zielgruppe: 'alle', pfade: auto },
  { id: 'alltag-apfel', titel: 'Apfel', kategorie: 'alltag', hinweis: 'Rund mit Stiel und Blatt', zielgruppe: 'krippe', pfade: apfel },
  { id: 'alltag-regenschirm', titel: 'Regenschirm', kategorie: 'alltag', hinweis: 'Für Regentage und das Wetterthema', zielgruppe: 'alle', pfade: regenschirm },
];

/** Vorlagen einer Kategorie. */
export function vorlagenIn(kategorie: MalvorlageKategorie): Malvorlage[] {
  return MALVORLAGEN.filter((v) => v.kategorie === kategorie);
}

/** Nach ID suchen. */
export function findeVorlage(id: string): Malvorlage | undefined {
  return MALVORLAGEN.find((v) => v.id === id);
}
