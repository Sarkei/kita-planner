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

        reg.addEventListener('updatefound', () => {
          const neu = reg.installing;
          if (!neu) return;
          neu.addEventListener('statechange', () => {
            // Neuer Worker übernimmt: Seite einmal neu laden, damit das neue
            // Bündel auch ausgeführt wird.
            if (neu.state === 'activated' && navigator.serviceWorker.controller) {
              window.location.reload();
            }
          });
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
