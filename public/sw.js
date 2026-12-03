/**
 * Service Worker: räumt alte Stände weg, cached nichts.
 *
 * Der Fall, der das nötig gemacht hat: nach einem Deploy zeigte der Browser
 * weiter eine Wochen alte Fassung — inklusive Zähler, der längst entfernt war,
 * und einer Route, die es nicht mehr gab. Ursache war ein alter Service Worker
 * bzw. ein alter Cache auf dem Gerät; der Server lieferte längst das neue
 * Bündel.
 *
 * Deshalb dieser Worker:
 *  - **cached nichts.** Jede Anfrage geht ans Netz. Die Dateien tragen gehashte
 *    Namen, ein Cache würde nur alte Stände halten.
 *  - **löscht beim Aktivieren jeden Cache** und übernimmt sofort
 *    (`skipWaiting` + `clients.claim`). Damit ist ein alter Stand nach dem
 *    nächsten Öffnen garantiert weg.
 *
 * Wer die App installiert hat (PWA), bekommt so beim nächsten Start die neue
 * Version — ohne sie zu löschen und neu zu installieren.
 */

const VERSION = 'kita-planner-sw-3';

self.addEventListener('install', (event) => {
  // Sofort aktiv werden, nicht auf den nächsten Start warten.
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      // Alle vorhandenen Caches löschen — auch die von früheren Versionen.
      const namen = await caches.keys();
      await Promise.all(namen.map((n) => caches.delete(n)));
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const namen = await caches.keys();
      await Promise.all(namen.map((n) => caches.delete(n)));
      await self.clients.claim();
      /*
       * Offene Tabs neu laden, damit sie das neue Bündel ziehen. Nur Seiten
       * dieser App, nicht fremde Fenster.
       */
      const fenster = await self.clients.matchAll({ type: 'window' });
      for (const f of fenster) {
        if ('navigate' in f) await f.navigate(f.url).catch(() => undefined);
      }
    })(),
  );
});

/*
 * Kein `fetch`-Handler: der Browser holt alles direkt vom Server. Ein Handler,
 * der nicht cached, wäre nur ein Umweg.
 */

/* ------------------------------------------------------------------ Push */

self.addEventListener('push', (event) => {
  let daten = { title: 'Kita-Planer', body: '', url: '/' };
  try {
    if (event.data) daten = { ...daten, ...event.data.json() };
  } catch {
    if (event.data) daten.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(daten.title, {
      body: daten.body,
      icon: '/icon-192.png',
      badge: '/badge-96.png',
      data: { url: daten.url },
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const ziel = event.notification.data?.url || '/';
  event.waitUntil(
    (async () => {
      const fenster = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const f of fenster) {
        if (f.url.includes(self.location.origin)) {
          await f.focus();
          if ('navigate' in f) await f.navigate(ziel).catch(() => undefined);
          return;
        }
      }
      await self.clients.openWindow(ziel);
    })(),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'version') {
    event.source?.postMessage({ version: VERSION });
  }
});
