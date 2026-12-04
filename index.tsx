import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

/**
 * Service Worker anmelden — und dabei alte Stände aussperren.
 *
 * Nach einem Deploy soll niemand mehr die Wochen alte Fassung sehen. Der
 * Worker (`public/sw.js`) cached deshalb nichts und löscht beim Aktivieren
 * jeden Cache. Hier wird zusätzlich dafür gesorgt, dass eine **neue** Fassung
 * erkannt und sofort übernommen wird, statt erst beim nächsten Start.
 */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void (async () => {
      try {
        const reg = await navigator.serviceWorker.register('/sw.js');

        // Läuft schon eine ältere Fassung des Workers? Dann sofort erneuern.
        if (reg.waiting) reg.waiting.postMessage('skip-waiting');

        /*
         * Neuladen genau dann, wenn ein NEUER Worker einen ALTEN ablöst.
         *
         * Vorher stand hier `state === 'activated'` — das trifft auch beim
         * allerersten Besuch zu, weil der Worker mit `skipWaiting` sofort
         * übernimmt. Die Seite lud sich also direkt nach dem Start neu, der
         * frische Worker aktivierte erneut, lud erneut: Endlosschleife, weißer
         * Bildschirm, blockierter Hauptthread.
         *
         * `controllerchange` feuert nur, wenn die Kontrolle tatsächlich
         * wechselt. Zusätzlich ein Merker, damit ein Reload pro Sitzung bleibt.
         */
        let hatGeladen = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (hatGeladen) return;
          hatGeladen = true;
          window.location.reload();
        });
      } catch {
        /* Ohne Service Worker läuft die App trotzdem — nur ohne Push. */
      }
    })();
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
