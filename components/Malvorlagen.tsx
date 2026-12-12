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
        className="flex items-center justify-center font-black text-ink"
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
        className="flex items-center justify-center text-muted dark:text-muted"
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
      className="text-ink"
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
  const ladeEinzeln = async (v: Malvorlage) => {
    const doc = await baueMalvorlagePdf(v);
    doc.save(`malvorlage-${v.id}.pdf`);
  };

  /** Alle gewählten in einer Datei. */
  const ladeAuswahl = async () => {
    const liste = MALVORLAGEN.filter((v) => gewaehlt.includes(v.id));
    if (!liste.length) return;
    setLaeuft(true);
    try {
      const doc = await baueMalvorlagenPdf(liste);
      doc.save(`malvorlagen-${liste.length}.pdf`);
    } finally {
      setLaeuft(false);
    }
  };

  /** Drucken: PDF im Browser öffnen, der Druckdialog kommt vom Browser. */
  const druckeEinzeln = async (v: Malvorlage) => {
    const doc = await baueMalvorlagePdf(v);
    const url = doc.output('bloburl');
    window.open(url, '_blank');
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <p className="app-eyebrow">Zum Ausdrucken</p>
        <h1 className="app-title mb-2">
          Malvorlagen
        </h1>
        <p className="app-lede">
          Fertige Vorlagen zum Ausdrucken — Buchstaben und Zahlen zum Nachspuren, Rechenzeilen,
          Tiere, Feste und Alltag. Alles liegt in der App, nichts wird geladen.
        </p>
      </div>

      {/* Filter */}
      <div className="bg-surface rounded-2xl border border-line p-4 mb-6">
        <div className="flex flex-wrap gap-2 mb-3">
          <button
            type="button"
            onClick={() => setKategorie('alle')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-colors ${
              kategorie === 'alle'
                ? 'bg-accent text-on-accent'
                : 'bg-surface-2 dark:bg-surface-2 text-muted dark:text-muted hover:bg-surface-2'
            }`}
          >
            Alle ({MALVORLAGEN.length})
          </button>
          {kategorien.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKategorie(k)}
              className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-colors ${
                kategorie === k
                  ? 'bg-accent text-on-accent'
                  : 'bg-surface-2 dark:bg-surface-2 text-muted dark:text-muted hover:bg-surface-2'
              }`}
            >
              {KATEGORIE_LABEL[k]} ({MALVORLAGEN.filter((v) => v.kategorie === k).length})
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={suche}
            onChange={(e) => setSuche(e.target.value)}
            placeholder="Vorlage suchen — z. B. Nikolaus, Katze, Plus, Zahl 3"
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-line bg-surface-2 dark:bg-surface-2 text-sm outline-none focus:border-accent"
          />
        </div>
      </div>

      {/* Auswahl-Leiste */}
      {gewaehlt.length > 0 && (
        <div className="sticky top-2 z-10 mb-4 flex items-center justify-between gap-3 rounded-2xl bg-accent px-4 py-2.5 text-on-accent shadow-lg">
          <span className="text-sm font-semibold">{gewaehlt.length} Vorlage(n) gewählt</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGewaehlt([])}
              className="rounded-full px-3 py-1 text-xs font-semibold text-white/90 hover:bg-surface/20"
            >
              Auswahl leeren
            </button>
            <button
              type="button"
              onClick={ladeAuswahl}
              disabled={laeuft}
              className="flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-xs font-bold text-accent-ink disabled:opacity-60"
            >
              <Download size={13} /> Als PDF
            </button>
          </div>
        </div>
      )}

      {/* Raster */}
      {gefiltert.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted">
          Keine Vorlage für „{suche}" gefunden.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {gefiltert.map((v) => {
            const aktiv = gewaehlt.includes(v.id);
            return (
              <div
                key={v.id}
                className={`group relative flex flex-col rounded-2xl border bg-surface p-3 transition-all ${
                  aktiv
                    ? 'border-accent ring-2 ring-accent/40'
                    : 'border-line hover:border-accent'
                }`}
              >
                {/* Das 24px-Kaestchen war das einzige Auswahlziel (gemessen: 200
                    Ziele unter 40px auf dieser Seite). Jetzt 44px; die Karte selbst
                    bleibt klickbar, damit man nicht genau treffen muss. */}
                <button
                  type="button"
                  onClick={() => umschalten(v.id)}
                  className={`absolute left-1 top-1 z-10 flex h-11 w-11 items-center justify-center rounded-lg text-sm font-bold text-accent transition ${
                    aktiv ? 'bg-accent/15' : 'hover:bg-accent/10'
                  }`}
                  aria-pressed={aktiv}
                  aria-label={`${v.titel} ${aktiv ? 'abwählen' : 'auswählen'}`}
                >
                  {aktiv ? '✓' : ''}
                </button>

                <div className="flex flex-1 items-center justify-center py-2">
                  <Zeichnung vorlage={v} groesse={105} />
                </div>

                <p className="text-center text-[13px] font-bold text-ink leading-tight">
                  {v.titel}
                </p>
                <p className="mt-0.5 text-center text-[10.5px] leading-snug text-muted dark:text-muted line-clamp-2">
                  {v.hinweis}
                </p>

                <div className="mt-2 flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => ladeEinzeln(v)}
                    className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-surface-2 px-2 text-[11.5px] font-semibold text-ink transition hover:bg-accent-soft hover:text-accent-ink"
                  >
                    <Download size={12} /> PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => druckeEinzeln(v)}
                    className="flex min-h-[44px] w-11 items-center justify-center rounded-lg bg-surface-2 text-ink transition hover:bg-accent-soft hover:text-accent-ink"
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
