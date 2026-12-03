import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

type ConfirmOptions = { title?: string; description?: string; confirmText?: string; cancelText?: string };

const ConfirmContext = createContext<((opts?: ConfirmOptions) => Promise<boolean>) | null>(null);

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside ConfirmProvider');
  return ctx;
};

/**
 * Ein Bestätigungsdialog, der sich wie ein echter Dialog verhält.
 *
 * Was vorher fehlte und Nutzer ausbremste:
 * - **Kein `role="dialog"`/`aria-modal`** — Screenreader lasen den Dialog als
 *   normalen Seiteninhalt, der Hintergrund blieb „lesbar".
 * - **Kein Fokuswechsel** — die Tastatur blieb im Hintergrund; wer mit Tab
 *   arbeitete, landete hinter dem Dialog statt darin.
 * - **Kein Escape** — der einzige Ausweg war der Mausklick.
 * - **Kein Zurücksetzen des Fokus** — nach dem Schließen begann die Tastatur
 *   wieder am Seitenanfang.
 * - **Deutsche Oberfläche, englische Vorgaben** („Cancel"/„Confirm").
 */
export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [queue, setQueue] = useState<Array<{ id: string; opts: ConfirmOptions; resolve: (v: boolean) => void }>>([]);
  const karteRef = useRef<HTMLDivElement | null>(null);
  const vorherFokus = useRef<HTMLElement | null>(null);

  const confirm = useCallback((opts: ConfirmOptions = {}) => {
    return new Promise<boolean>((resolve) => {
      const id = `c_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      setQueue((prev) => [...prev, { id, opts, resolve }]);
    });
  }, []);

  const close = useCallback((id: string, result: boolean) => {
    setQueue((prev) => {
      const item = prev.find((p) => p.id === id);
      if (item && item.resolve) item.resolve(result);
      return prev.filter((p) => p.id !== id);
    });
  }, []);

  const aktuell = queue[0];
  const offen = queue.length > 0;

  // Fokus in den Dialog holen und danach zurückgeben.
  useEffect(() => {
    if (!offen) return undefined;
    vorherFokus.current = document.activeElement as HTMLElement | null;
    const knopf = karteRef.current?.querySelector<HTMLButtonElement>('[data-rolle="bestaetigen"]');
    knopf?.focus();
    return () => {
      vorherFokus.current?.focus?.();
    };
  }, [offen]);

  // Escape schließt, Tab bleibt im Dialog.
  useEffect(() => {
    if (!offen || !aktuell) return undefined;
    const beiTaste = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(aktuell.id, false);
        return;
      }
      if (e.key !== 'Tab') return;
      const fokussierbar = karteRef.current?.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (!fokussierbar || fokussierbar.length === 0) return;
      const erst = fokussierbar[0];
      const letzt = fokussierbar[fokussierbar.length - 1];
      if (!e.shiftKey && document.activeElement === letzt) {
        e.preventDefault();
        erst.focus();
      } else if (e.shiftKey && document.activeElement === erst) {
        e.preventDefault();
        letzt.focus();
      }
    };
    document.addEventListener('keydown', beiTaste);
    return () => document.removeEventListener('keydown', beiTaste);
  }, [offen, aktuell, close]);

  const value = useMemo(() => confirm, [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      {queue.map((q) => (
        <div
          key={q.id}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={(e) => {
            // Klick auf den Hintergrund = Abbrechen, wie in nativen Dialogen.
            if (e.target === e.currentTarget) close(q.id, false);
          }}
        >
          <div
            ref={queue[0]?.id === q.id ? karteRef : undefined}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${q.id}-titel`}
            aria-describedby={q.opts.description ? `${q.id}-text` : undefined}
            className="bg-surface text-ink rounded-2xl p-6 max-w-md w-full border border-line shadow-2xl"
          >
            {q.opts.title && (
              <h3 id={`${q.id}-titel`} className="text-lg font-bold mb-2">
                {q.opts.title}
              </h3>
            )}
            {q.opts.description && (
              <p id={`${q.id}-text`} className="text-sm text-muted mb-4">
                {q.opts.description}
              </p>
            )}
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => close(q.id, false)}
                className="px-4 py-2 rounded-lg border border-line hover:bg-surface-2 transition-colors"
              >
                {q.opts.cancelText || 'Abbrechen'}
              </button>
              <button
                type="button"
                data-rolle="bestaetigen"
                onClick={() => close(q.id, true)}
                className="px-4 py-2 rounded-lg bg-accent text-on-accent hover:bg-accent-hover transition-colors"
              >
                {q.opts.confirmText || 'Bestätigen'}
              </button>
            </div>
          </div>
        </div>
      ))}
    </ConfirmContext.Provider>
  );
};

export default ConfirmProvider;
