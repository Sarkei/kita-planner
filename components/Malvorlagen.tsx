/**
 * Malvorlagen: Auswahl, Vorschau, Druck.
 *
 * Alle Vorlagen liegen lokal im Code — keine API, keine Datenbank, kein
 * Nachladen. Die Auswahl steht deshalb sofort da, auch im Funkloch.
 *
 * Die Vorschau zeigt dasselbe SVG, das auch ins PDF geht: was auf dem Schirm
 * gut aussieht, kommt auch aus dem Drucker.
 */

import React, { useMemo, useState } from 'react';
import { Download, Printer, Search } from 'lucide-react';
import {
  KATEGORIE_LABEL,
  MALVORLAGEN,
  type Malvorlage,
  type MalvorlageKategorie,
} from '../malvorlagen/vorlagen';
import { baueMalvorlagePdf, baueMalvorlagenPdf } from '../malvorlagen/pdf';

/** Vorschau einer Zeichnung als SVG. */
const Zeichnung: React.FC<{ vorlage: Malvorlage; groesse?: number }> = ({ vorlage, groesse = 120 }) => {
  if (vorlage.zeichen) {
    return (
      <div
        className="flex items-center justify-center font-black text-slate-700 dark:text-slate-200"
        style={{ height: groesse, fontSize: groesse * 0.72, lineHeight: 1 }}
      >
        {vorlage.zeichen}
      </div>
    );
  }
  if (!vorlage.pfade.length) {
    // Rechen- und Schwungvorlagen haben keine Zeichnung — Symbol als Platzhalter
    return (
      <div
        className="flex items-center justify-center text-slate-300 dark:text-slate-600"
        style={{ height: groesse }}
      >
        <svg width={groesse * 0.6} height={groesse * 0.6} viewBox="0 0 100 100" fill="none"
             stroke="currentColor" strokeWidth="3" strokeLinecap="round">
          <line x1="10" y1="30" x2="90" y2="30" />
          <line x1="10" y1="50" x2="90" y2="50" />
          <line x1="10" y1="70" x2="60" y2="70" />
        </svg>
      </div>
    );
  }
  return (
    <svg
      width={groesse}
      height={groesse}
      viewBox="-4 -4 108 108"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="text-slate-700 dark:text-slate-200"
    >
      {vorlage.hilfen?.map((p, i) => (
        <path key={`h${i}`} d={p} stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" />
      ))}
      {vorlage.pfade.map((p, i) => (
        <path key={i} d={p} />
      ))}
    </svg>
  );
};

const Malvorlagen: React.FC = () => {
  const [kategorie, setKategorie] = useState<MalvorlageKategorie | 'alle'>('alle');
  const [suche, setSuche] = useState('');
  const [gewaehlt, setGewaehlt] = useState<string[]>([]);
  const [laeuft, setLaeuft] = useState(false);

  const kategorien = useMemo(
    () => Array.from(new Set(MALVORLAGEN.map((v) => v.kategorie))) as MalvorlageKategorie[],
    [],
  );

  const gefiltert = useMemo(() => {
    const q = suche.trim().toLowerCase();
    return MALVORLAGEN.filter((v) => {
      if (kategorie !== 'alle' && v.kategorie !== kategorie) return false;
      if (!q) return true;
      return (
        v.titel.toLowerCase().includes(q) ||
        v.hinweis.toLowerCase().includes(q) ||
        v.kategorie.toLowerCase().includes(q)
      );
    });
  }, [kategorie, suche]);

  const umschalten = (id: string) => {
    setGewaehlt((alt) => (alt.includes(id) ? alt.filter((x) => x !== id) : [...alt, id]));
  };

  /** Einzelne Vorlage als PDF herunterladen. */
  const ladeEinzeln = (v: Malvorlage) => {
    const doc = baueMalvorlagePdf(v);
    doc.save(`malvorlage-${v.id}.pdf`);
  };

  /** Alle gewählten in einer Datei. */
  const ladeAuswahl = () => {
    const liste = MALVORLAGEN.filter((v) => gewaehlt.includes(v.id));
    if (!liste.length) return;
    setLaeuft(true);
    try {
      const doc = baueMalvorlagenPdf(liste);
      doc.save(`malvorlagen-${liste.length}.pdf`);
    } finally {
      setLaeuft(false);
    }
  };

  /** Drucken: PDF im Browser öffnen, der Druckdialog kommt vom Browser. */
  const druckeEinzeln = (v: Malvorlage) => {
    const doc = baueMalvorlagePdf(v);
    const url = doc.output('bloburl');
    window.open(url, '_blank');
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-3xl font-bold font-hand text-slate-800 dark:text-slate-100 mb-2">
          Malvorlagen
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Fertige Vorlagen zum Ausdrucken — Buchstaben und Zahlen zum Nachspuren, Rechenzeilen,
          Tiere, Feste und Alltag. Alles liegt in der App, nichts wird geladen.
        </p>
      </div>

      {/* Filter */}
      <div className="bg-white dark:bg-kita-cardDark rounded-2xl border border-slate-200 dark:border-slate-800 p-4 mb-6">
        <div className="flex flex-wrap gap-2 mb-3">
          <button
            type="button"
            onClick={() => setKategorie('alle')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              kategorie === 'alle'
                ? 'bg-orange-500 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Alle ({MALVORLAGEN.length})
          </button>
          {kategorien.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKategorie(k)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                kategorie === k
                  ? 'bg-orange-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {KATEGORIE_LABEL[k]} ({MALVORLAGEN.filter((v) => v.kategorie === k).length})
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={suche}
            onChange={(e) => setSuche(e.target.value)}
            placeholder="Vorlage suchen — z. B. Nikolaus, Katze, Plus, Zahl 3"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:border-orange-400"
          />
        </div>
      </div>

      {/* Auswahl-Leiste */}
      {gewaehlt.length > 0 && (
        <div className="sticky top-2 z-10 mb-4 flex items-center justify-between gap-3 rounded-2xl bg-orange-500 px-4 py-2.5 text-white shadow-lg">
          <span className="text-sm font-semibold">{gewaehlt.length} Vorlage(n) gewählt</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGewaehlt([])}
              className="rounded-full px-3 py-1 text-xs font-semibold text-white/90 hover:bg-white/20"
            >
              Auswahl leeren
            </button>
            <button
              type="button"
              onClick={ladeAuswahl}
              disabled={laeuft}
              className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-orange-600 disabled:opacity-60"
            >
              <Download size={13} /> Als PDF
            </button>
          </div>
        </div>
      )}

      {/* Raster */}
      {gefiltert.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">
          Keine Vorlage für „{suche}" gefunden.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {gefiltert.map((v) => {
            const aktiv = gewaehlt.includes(v.id);
            return (
              <div
                key={v.id}
                className={`group relative flex flex-col rounded-2xl border bg-white dark:bg-kita-cardDark p-3 transition-all ${
                  aktiv
                    ? 'border-orange-400 ring-2 ring-orange-400/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-orange-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => umschalten(v.id)}
                  className="absolute left-2 top-2 z-10 h-6 w-6 rounded-md border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-orange-500"
                  aria-label={aktiv ? 'Auswahl entfernen' : 'Auswählen'}
                >
                  {aktiv ? '✓' : ''}
                </button>

                <div className="flex flex-1 items-center justify-center py-2">
                  <Zeichnung vorlage={v} groesse={105} />
                </div>

                <p className="text-center text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                  {v.titel}
                </p>
                <p className="mt-0.5 text-center text-[10.5px] leading-snug text-slate-500 dark:text-slate-400 line-clamp-2">
                  {v.hinweis}
                </p>

                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => ladeEinzeln(v)}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-orange-100 dark:hover:bg-orange-500/10 hover:text-orange-600"
                  >
                    <Download size={12} /> PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => druckeEinzeln(v)}
                    className="flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 px-2 py-1.5 text-slate-700 dark:text-slate-200 hover:bg-orange-100 dark:hover:bg-orange-500/10 hover:text-orange-600"
                    aria-label="Drucken"
                  >
                    <Printer size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Malvorlagen;
