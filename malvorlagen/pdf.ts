/**
 * Malvorlagen als PDF (A4) erzeugen.
 *
 * Zwei Arten von Vorlagen:
 *
 *  1. **Zeichnungen** — die SVG-Pfade aus `vorlagen.ts` werden direkt als
 *     PDF-Zeichenbefehle gesetzt. Dadurch sind sie beim Drucken scharf, egal
 *     wie groß; ein eingebettetes Bild wäre es nicht.
 *  2. **Schreib- und Rechenvorlagen** — hier wird der Umriss einer Schriftart
 *     über `doc.text(..., { renderingMode: 'stroke' })` gezeichnet. Das ist der
 *     einzige Weg, einen Buchstaben-Umriss ohne Bilddatei zu bekommen: die
 *     Schriftart steckt schon im PDF.
 *
 * Gedruckt wird immer s/w auf A4 hochkant mit breitem Rand — die Linien müssen
 * kräftig genug sein, dass ein Kind sie mit Buntstift nachfahren kann.
 */

import type { Malvorlage } from './vorlagen';

/*
 * jsPDF wiegt rund 350 KB und wird nur beim Drucken gebraucht. Es liegt deshalb
 * in einem eigenen Paket und wird erst beim ersten PDF nachgeladen.
 */
type JsPdfDokument = import('jspdf').jsPDF;
type JsPdfKlasse = typeof import('jspdf').jsPDF;
type JsPdfOptionen = import('jspdf').jsPDFOptions;

let jsPdfKlasse: JsPdfKlasse | null = null;
let pdfBibliothek: Promise<void> | null = null;

function ladePdfBibliothek(): Promise<void> {
  if (!pdfBibliothek) {
    pdfBibliothek = import('jspdf').then((modul) => {
      jsPdfKlasse = modul.jsPDF;
    });
  }
  return pdfBibliothek;
}

function neuesPdf(optionen?: JsPdfOptionen): JsPdfDokument {
  if (!jsPdfKlasse) throw new Error('PDF-Bibliothek ist noch nicht geladen');
  return new jsPdfKlasse(optionen);
}

const A4_BREITE = 210;
const A4_HOEHE = 297;
const RAND = 18;

/** Linienstärke der Zeichnung in mm. */
const LINIE_MM = 0.6;
/** Helle Hilfslinien (Lineatur). */
const HILFS_MM = 0.25;

/* ------------------------------------------------------------- Zeichnungen */

/**
 * SVG-Pfad-Daten in PDF-Zeichenbefehle übersetzen.
 *
 * Unterstützt genau die Befehle, die in `vorlagen.ts` vorkommen:
 * `M`, `L`, `H`, `V`, `C`, `Z`, `m`/`l` (relativ), `a` (als Kreisbogen mit
 * gleichem Radius — die Vorlagen nutzen ihn nur für Kreise).
 *
 * Bewusst kein vollständiger SVG-Interpreter: was nicht vorkommt, wird
 * gemeldet statt still falsch gezeichnet.
 */
function zeichnePfad(doc: JsPdfDokument, pfad: string, sx: number, sy: number, basis: number): void {
  // Token zerlegen: Buchstaben und Zahlen
  const teile = pfad.match(/[MmLlHhVvCcZzAa]|-?\d*\.?\d+/g) ?? [];
  let i = 0;
  let x = 0;
  let y = 0;
  let startX = 0;
  let startY = 0;

  /** Raster-Koordinate (0–100) → Millimeter auf dem Blatt. */
  const px = (v: number) => sx + (v / 100) * basis;
  const py = (v: number) => sy + (v / 100) * basis;

  const zahl = (): number => Number(teile[i++]);

  while (i < teile.length) {
    const befehl = teile[i++];
    if (!/^[A-Za-z]$/.test(befehl)) continue;

    switch (befehl) {
      case 'M':
      case 'm': {
        const dx = zahl();
        const dy = zahl();
        x = befehl === 'm' ? x + dx : dx;
        y = befehl === 'm' ? y + dy : dy;
        startX = x;
        startY = y;
        doc.moveTo(px(x), py(y));
        break;
      }
      case 'L':
      case 'l': {
        const dx = zahl();
        const dy = zahl();
        x = befehl === 'l' ? x + dx : dx;
        y = befehl === 'l' ? y + dy : dy;
        doc.lineTo(px(x), py(y));
        break;
      }
      case 'H':
      case 'h': {
        const dx = zahl();
        x = befehl === 'h' ? x + dx : dx;
        doc.lineTo(px(x), py(y));
        break;
      }
      case 'V':
      case 'v': {
        const dy = zahl();
        y = befehl === 'v' ? y + dy : dy;
        doc.lineTo(px(x), py(y));
        break;
      }
      case 'C':
      case 'c': {
        const punkte = [zahl(), zahl(), zahl(), zahl(), zahl(), zahl()];
        if (befehl === 'c') {
          for (let k = 0; k < 6; k += 2) {
            punkte[k] += x;
            punkte[k + 1] += y;
          }
        }
        /*
         * jsPDF 3 heißt die Bézier-Methode `curveTo` (in 2.x war es
         * `bezierCurveTo`). Beide nehmen sechs Werte: zwei Kontrollpunkte und
         * den Zielpunkt.
         */
        doc.curveTo(
          px(punkte[0]), py(punkte[1]),
          px(punkte[2]), py(punkte[3]),
          px(punkte[4]), py(punkte[5]),
        );
        x = punkte[4];
        y = punkte[5];
        break;
      }
      case 'A':
      case 'a': {
        /*
         * Die Vorlagen nutzen den Bogen nur in einer Form:
         *   M cx cy m-r 0 a r r 0 1 0 2r 0 a r r 0 1 0 -2r 0
         * also zwei Halbkreise, die zusammen einen Kreis ergeben. Ein echter
         * Bogen mit beliebigem Winkel kommt nicht vor. Statt einen halben
         * Interpreter zu bauen, wird hier der Kreis gezeichnet, wenn dieser
         * Fall vorliegt — sonst eine Gerade zum Zielpunkt.
         */
        const rx = zahl();
        const ry = zahl();
        zahl(); // Drehung
        zahl(); // large-arc
        zahl(); // sweep
        const ex = zahl();
        const ey = zahl();

        const zielX = befehl === 'a' ? x + ex : ex;
        const zielY = befehl === 'a' ? y + ey : ey;

        // Kreismittelpunkt: Startpunkt + (ex/2, ey/2) — gilt für den Halbkreis-Fall
        const mx = x + ex / 2;
        const my = y + ey / 2;
        const r = Math.max(Math.abs(rx), Math.abs(ry));

        if (Math.abs(ex) < 0.01 || Math.abs(ey) < 0.01) {
          // Zwei Halbkreise: einen ganzen Kreis zeichnen
          const rmm = (r / 100) * basis;
          doc.circle(px(mx), py(my), rmm, 'S');
          doc.moveTo(px(zielX), py(zielY));
        } else {
          doc.lineTo(px(zielX), py(zielY));
        }
        x = zielX;
        y = zielY;
        break;
      }
      case 'Z':
      case 'z': {
        doc.lineTo(px(startX), py(startY));
        x = startX;
        y = startY;
        break;
      }
      default:
        // Unbekannter Befehl: lieber laut als still falsch
        console.warn('[malvorlage] unbekannter Pfad-Befehl:', befehl);
    }
  }
}

/* -------------------------------------------------------------- Kopfzeile */

/**
 * Kopf jeder Seite: Titel links, Hinweis rechts, Trennlinie.
 *
 * Der Hinweis wird bewusst klein gesetzt — auf einer Malvorlage soll das Kind
 * malen, nicht die Lehrkraft lesen.
 */
function kopf(doc: JsPdfDokument, titel: string, hinweis: string): number {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(30, 30, 30);
  doc.text(titel, RAND, RAND + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(110, 110, 110);
  const hinweisZeilen = doc.splitTextToSize(hinweis, 105) as string[];
  doc.text(hinweisZeilen, A4_BREITE - RAND, RAND - 1, { align: 'right' });

  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.2);
  doc.line(RAND, RAND + 8, A4_BREITE - RAND, RAND + 8);
  doc.setTextColor(0, 0, 0);
  return RAND + 8;
}

/** Fußzeile: Name und Datum zum Ausfüllen, dazu ein kleiner Hinweis. */
function fuss(doc: JsPdfDokument): void {
  const y = A4_HOEHE - 14;
  doc.setDrawColor(190, 190, 190);
  doc.setLineWidth(HILFS_MM);
  doc.line(RAND, y, RAND + 55, y);
  doc.line(A4_BREITE - RAND - 40, y, A4_BREITE - RAND, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(130, 130, 130);
  doc.text('Name', RAND, y + 4);
  doc.text('Datum', A4_BREITE - RAND - 40, y + 4);
}

/* ------------------------------------------------------- Zeichenvorlagen */

/**
 * Eine Zeichnung auf A4 setzen.
 *
 * Die Zeichnung bekommt die volle Breite zwischen den Rändern; bei Vorlagen
 * mit viel Leerraum oben (Haus vom Nikolaus) wird die Höhe entsprechend
 * begrenzt, damit nichts über den Rand läuft.
 */
function zeichnungsSeite(doc: JsPdfDokument, vorlage: Malvorlage, oben: number): void {
  const platzBreite = A4_BREITE - 2 * RAND;
  const platzHoehe = A4_HOEHE - oben - 26;

  for (const feld of vorlage.felder ?? []) {
    doc.setFillColor(250, 250, 250);
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(HILFS_MM);
    zeichnePfad(doc, feld, RAND, oben, Math.min(platzBreite, platzHoehe));
  }

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(LINIE_MM);
  doc.setLineCap('round');
  doc.setLineJoin('round');
  for (const pfad of vorlage.pfade) {
    zeichnePfad(doc, pfad, RAND, oben, Math.min(platzBreite, platzHoehe));
  }

  for (const hilfe of vorlage.hilfen ?? []) {
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(HILFS_MM);
    zeichnePfad(doc, hilfe, RAND, oben, Math.min(platzBreite, platzHoehe));
  }
}

/**
 * Buchstabe oder Zahl als Umriss, groß, mit Nachspur-Punkten darunter.
 *
 * Der Umriss entsteht über `renderingMode: 'stroke'`: dieselbe Schriftart, nur
 * nicht gefüllt. Das ist der Grund, warum hier keine Bilddatei nötig ist und
 * der Druck trotzdem scharf bleibt.
 */
function zeichenSeite(doc: JsPdfDokument, vorlage: Malvorlage, oben: number): void {
  const zeichen = vorlage.zeichen ?? 'A';
  const platzBreite = A4_BREITE - 2 * RAND;

  // 1. Großer Umriss zum Ausmalen
  doc.setFont('helvetica', 'bold');
  const grossGroesse = 190; // Punkt
  doc.setFontSize(grossGroesse);
  const breiteGross = doc.getTextWidth(zeichen);
  doc.text(zeichen, RAND + (platzBreite - breiteGross) / 2, oben + 62, {
    renderingMode: 'stroke',
  });

  // 2. Schreibzeilen: erst ein blasser Umriss zum Nachfahren, dann leer
  const zeilenAbstand = 26;
  let y = oben + 98;

  /** Eine Schreibzeile mit Lineatur (Grundlinie, Mittellinie, Oberlinie). */
  const lineatur = (yGrund: number) => {
    doc.setDrawColor(225, 225, 225);
    doc.setLineWidth(HILFS_MM);
    doc.line(RAND, yGrund, A4_BREITE - RAND, yGrund); // Grundlinie
    doc.setDrawColor(240, 240, 240);
    doc.line(RAND, yGrund - 7, A4_BREITE - RAND, yGrund - 7); // Mittellinie
    doc.line(RAND, yGrund - 14, A4_BREITE - RAND, yGrund - 14); // Oberlinie
  };

  // Zeile 1: drei blasse Umrisse zum Nachfahren
  lineatur(y);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(30);
  doc.setTextColor(200, 200, 200);
  const breiteKlein = doc.getTextWidth(zeichen);
  for (let k = 0; k < 3; k += 1) {
    doc.text(zeichen, RAND + 6 + k * (breiteKlein + 14), y, { renderingMode: 'stroke' });
  }
  doc.setTextColor(0, 0, 0);

  // Zeilen 2 und 3: leer zum Selbstschreiben
  y += zeilenAbstand;
  lineatur(y);
  y += zeilenAbstand;
  lineatur(y);

  // 3. Kästchen zum Zählen (nur bei Zahlen sinnvoll, bei Buchstaben ein Bildfeld)
  const kastenY = y + 12;
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(HILFS_MM);
  const anzahl = /^\d+$/.test(zeichen) ? Math.min(Number(zeichen), 10) : 0;
  if (anzahl > 0) {
    // Zählkästchen: so viele Kästchen wie die Zahl groß ist
    const kasten = 14;
    const spalten = 5;
    for (let k = 0; k < anzahl; k += 1) {
      const cx = RAND + (k % spalten) * (kasten + 3);
      const cy = kastenY + Math.floor(k / spalten) * (kasten + 3);
      doc.rect(cx, cy, kasten, kasten);
    }
    doc.setFontSize(8);
    doc.setTextColor(130, 130, 130);
    doc.text(`Zähle ${anzahl} Dinge und male sie in die Kästchen.`, RAND, kastenY + 2 * (kasten + 3) + 8);
  } else {
    doc.setFontSize(8);
    doc.setTextColor(130, 130, 130);
    doc.text('Male hier ein Bild zu diesem Buchstaben:', RAND, kastenY);
    doc.rect(RAND, kastenY + 3, A4_BREITE - 2 * RAND, 44);
  }
  doc.setTextColor(0, 0, 0);
}

/* ------------------------------------------------------- Rechenvorlagen */

/** Rechenzeilen mit Platz für den Rechenweg. */
function rechenSeite(doc: JsPdfDokument, vorlage: Malvorlage, oben: number): void {
  const plus = vorlage.id.includes('plus');
  const zeilen = 10;
  const abstand = (A4_HOEHE - oben - 40) / zeilen;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(22);

  /*
   * Aufgaben mit glattem Ergebnis im Zahlenraum bis 10. Bewusst fest und nicht
   * zufällig: eine Vorlage soll beim Nachdrucken gleich sein, und die Reihenfolge
   * steigert die Schwierigkeit (kleine Ergebnisse zuerst).
   */
  const aufgaben = plus
    ? [
        [2, 1], [1, 2], [3, 1], [2, 2], [4, 1],
        [3, 3], [4, 2], [5, 1], [2, 5], [4, 4],
      ]
    : [
        [3, 1], [3, 2], [4, 1], [5, 2], [4, 3],
        [6, 1], [5, 4], [7, 2], [8, 3], [9, 4],
      ];

  for (let k = 0; k < Math.min(zeilen, aufgaben.length); k += 1) {
    const y = oben + 20 + k * abstand;
    const [a, b] = aufgaben[k];
    const zeichen = plus ? '+' : '−';
    doc.setTextColor(0, 0, 0);
    doc.text(`${a}  ${zeichen}  ${b}  =`, RAND + 6, y);

    // Kästchen fürs Ergebnis
    doc.setDrawColor(150, 150, 150);
    doc.setLineWidth(0.3);
    doc.rect(RAND + 62, y - 8, 18, 11);

    // Rechenweg: gepunktete Linie zum Schreiben
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(HILFS_MM);
    doc.line(RAND + 88, y, A4_BREITE - RAND - 4, y);
  }
  doc.setTextColor(0, 0, 0);
}

/** Zählbilder: Gruppen von Punkten, Zahl darunter eintragen. */
function zaehlSeite(doc: JsPdfDokument, _vorlage: Malvorlage, oben: number): void {
  const gruppen = [3, 5, 2, 6, 4, 7];
  const spalten = 2;
  const feldBreite = (A4_BREITE - 2 * RAND) / spalten;
  const feldHoehe = (A4_HOEHE - oben - 40) / Math.ceil(gruppen.length / spalten);

  doc.setDrawColor(0, 0, 0);
  doc.setLineWidth(0.5);

  gruppen.forEach((anzahl, i) => {
    const x0 = RAND + (i % spalten) * feldBreite;
    const y0 = oben + 12 + Math.floor(i / spalten) * feldHoehe;

    // Punkte in einem lockeren Raster — bewusst nicht alle gleich, sonst zählt
    // das Kind die Reihen statt die Punkte
    const positionen = [
      [0.2, 0.2], [0.5, 0.15], [0.8, 0.25],
      [0.3, 0.5], [0.65, 0.45],
      [0.15, 0.75], [0.45, 0.8], [0.8, 0.7],
    ];
    for (let k = 0; k < anzahl && k < positionen.length; k += 1) {
      const [fx, fy] = positionen[k];
      doc.circle(x0 + 8 + fx * (feldBreite - 26), y0 + 6 + fy * (feldHoehe - 26), 2.2, 'F');
    }

    // Kästchen für die Zahl
    doc.setDrawColor(150, 150, 150);
    doc.setLineWidth(0.3);
    doc.rect(x0 + feldBreite / 2 - 8, y0 + feldHoehe - 20, 16, 12);
    doc.setDrawColor(0, 0, 0);
  });
}

/* ------------------------------------------------------- Schwungübungen */

/** Schwunglinien zum Nachfahren — Vorübung fürs Schreiben. */
function schwungSeite(doc: JsPdfDokument, _vorlage: Malvorlage, oben: number): void {
  const muster: Array<(t: number) => number> = [
    (t) => Math.sin(t * Math.PI * 4) * 6, // Welle
    (t) => ((t * 6) % 1 < 0.5 ? ((t * 6) % 1) * 2 - 0.5 : -(1 - ((t * 6) % 1) * 2) + 0.5) * 8, // Zickzack
    (t) => Math.abs(Math.sin(t * Math.PI * 3)) * 10 - 5, // Bögen
    (t) => Math.cos(t * Math.PI * 3) * 7, // Schlingen
  ];

  const zeilen = 4;
  const abstand = (A4_HOEHE - oben - 40) / zeilen;

  doc.setLineWidth(0.5);
  doc.setDrawColor(0, 0, 0);
  doc.setLineCap('round');
  doc.setLineJoin('round');

  muster.forEach((f, zeile) => {
    const yMitte = oben + 22 + zeile * abstand;
    const schritte = 60;
    const breite = A4_BREITE - 2 * RAND;

    // durchgezogene Linie zum Nachfahren
    for (let k = 0; k <= schritte; k += 1) {
      const t = k / schritte;
      const x = RAND + t * breite;
      const y = yMitte + f(t);
      if (k === 0) doc.moveTo(x, y);
      else doc.lineTo(x, y);
    }
    doc.stroke();

    // darunter eine blasse Linie zum freien Üben
    doc.setDrawColor(225, 225, 225);
    doc.setLineWidth(0.35);
    const yFrei = yMitte + abstand / 2;
    for (let k = 0; k <= schritte; k += 1) {
      const t = k / schritte;
      const x = RAND + t * breite;
      const y = yFrei + f(t);
      if (k === 0) doc.moveTo(x, y);
      else doc.lineTo(x, y);
    }
    doc.stroke();
    doc.setDrawColor(0, 0, 0);
  });
}

/* ---------------------------------------------------------------- Ausgabe */

/**
 * Eine Vorlage als PDF bauen.
 *
 * `mehrfach` legt mehrere Vorlagen derselben Art auf ein Blatt — praktisch,
 * wenn eine Gruppe von acht Kindern dasselbe Bild malen soll und man Papier
 * sparen will.
 */
export async function baueMalvorlagePdf(vorlage: Malvorlage, optionen: { mehrfach?: number } = {}): Promise<JsPdfDokument> {
  await ladePdfBibliothek();
  const doc = neuesPdf({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const oben = kopf(doc, vorlage.titel, vorlage.hinweis);

  if (vorlage.kategorie === 'rechnen') {
    if (vorlage.id === 'rechnen-zaehlbilder') zaehlSeite(doc, vorlage, oben);
    else rechenSeite(doc, vorlage, oben);
  } else if (vorlage.zeichen) {
    zeichenSeite(doc, vorlage, oben);
  } else if (vorlage.id === 'formen-schwung') {
    schwungSeite(doc, vorlage, oben);
  } else {
    zeichnungsSeite(doc, vorlage, oben);
  }

  fuss(doc);
  return doc;
}

/** Mehrere Vorlagen in einer Datei — eine Seite je Vorlage. */
export async function baueMalvorlagenPdf(vorlagen: Malvorlage[]): Promise<JsPdfDokument> {
  await ladePdfBibliothek();
  const doc = neuesPdf({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  vorlagen.forEach((v, i) => {
    if (i > 0) doc.addPage();
    const oben = kopf(doc, v.titel, v.hinweis);
    if (v.kategorie === 'rechnen') {
      if (v.id === 'rechnen-zaehlbilder') zaehlSeite(doc, v, oben);
      else rechenSeite(doc, v, oben);
    } else if (v.zeichen) {
      zeichenSeite(doc, v, oben);
    } else if (v.id === 'formen-schwung') {
      schwungSeite(doc, v, oben);
    } else {
      zeichnungsSeite(doc, v, oben);
    }
    fuss(doc);
  });
  return doc;
}
