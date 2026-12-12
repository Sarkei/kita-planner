# Kita Planner

**Angebote für die Kita, die nicht in der Mittagspause entstehen müssen.** Aus Thema, Zielgruppe und
Dauer entwirft die App ein pädagogisches Angebot mit Titeln, Materialliste, Zielen, Vorbereitung und
Ablauf — optional zweisprachig und mit Illustrationen. Ergebnisse liegen in einer durchsuchbaren
Bibliothek und gehen als PDF mit.

> **Status:** läuft im NAS (Container `kita-planner`, Port 4466) und ist über den Cloudflare-Tunnel
> unter **https://demo-kita.nas-timgreen.com** erreichbar. **Ohne Anmeldung** — wer die Adresse
> kennt, kann Angebote anlegen und löschen. Die Bilder unten stammen aus dieser Instanz.

![Neues Angebot am Rechner](docs/bilder/start-desktop-hell.png)

| Bibliothek | Malvorlagen | Am Handy |
|---|---|---|
| ![Bibliothek](docs/bilder/bibliothek-desktop-hell.png) | ![Malvorlagen](docs/bilder/malvorlagen-desktop-hell.png) | ![Handy](docs/bilder/start-mobil-dunkel.png) |

## Was es löst

Ein Angebot sauber zu schreiben kostet abends eine Stunde: Ziele, Material, Ablauf, Differenzierung.
Der Kita-Planer nimmt die Eckdaten, liefert einen vollständigen Entwurf und hebt ihn für später auf —
damit sich Angebote wiederfinden und wiederverwenden lassen, statt jedes Mal neu zu entstehen.

## Funktionen

## Im Detail

**Angebot erstellen** (`components/OfferForm.tsx`, `services/mistralService.ts`)

- Themenfeld optional; Kategorie, Zielgruppe, Dauer und Kinderzahl per Auswahl, „zweisprachig“ als Schalter.
- Kategorien: Morgenkreis, Turnen/Bewegung, Basteln/Kunst, Experimente/MINT, Kamishibai, Musik, Geschichte vorlesen.
- Zielgruppen: Krippe (0–3), Regelgruppe (3–6), Vorschule (5–6).
- Text per Chat Completions mit `response_format: json_object`, `temperature 0.7`, `max_tokens 8000`, übernommen in das Schema aus `types.ts`.

**Bilder und Kamishibai** (`App.tsx`, `utils/pdfGenerator.ts`)

- Kategorie Kamishibai liefert Szenen mit `sceneNumber`, `storyText`, `imagePrompt` statt Schritten.
- Bilder werden nach der Textgenerierung automatisch erzeugt: Szenen 4:3, Schritte 1:1, sequenziell mit 500 ms Pause; ein Bildfehler bricht die übrige Generierung nicht ab.
- PDF für Kamishibai: A4 quer, eine Bildseite pro Szene, danach Textseiten A4 hoch.

**Bearbeiten und Export** (`components/OfferDisplay.tsx`)

- Titel, Ziele, Vorbereitung, Schritte und Szenen inline editierbar; Bildprompts änderbar, Bilder einzeln neu generierbar.
- Autosave 1,3 s nach der letzten Eingabe (debounced) in die Bibliothek; Fehler als Toast.
- PDF-Export über `jspdf` + `jspdf-autotable` (Standardangebot: A4 hoch, Materialtabelle, Schritte mit optionalen Bildern).

**Bibliothek** (`components/Library.tsx`, `services/libraryAiSearch.ts`)

- Serverseitige Pagination (Standard 24, max. 200 pro Seite).
- Filter: Freitext `q` (`ILIKE` über die JSON-Spalte), Kategorie, Zeitraum.
- Zeitraum-Label = Jahreszeit + Jahr aus dem Speicherzeitpunkt (Winter Dez–Feb, Frühling Mär–Mai, Sommer Jun–Aug, Herbst Sep–Nov); Logik doppelt in `utils/seasonYear.ts` und `server/src/seasonLabel.ts`.
- Modus „KI-Suche“: bis zu 52 Kandidaten werden geladen, per Mistral bewertet und nach Relevanz sortiert.
- Löschen mit Bestätigungsdialog; dunkles Theme als Standard (`localStorage: theme`); Tageszähler für API-Aufrufe (Limit 1500) im Header.

## Technik

| Schicht | Umsetzung |
|---|---|
| Frontend | React 19, TypeScript, Vite 6, Tailwind CSS 4, `react-router-dom` (HashRouter) |
| Backend | Express 4, `pg`, TypeScript, `ts-node-dev` in Entwicklung |
| Datenbank | PostgreSQL 15, Tabelle `offers` (`offer_id`, `title`, `created_at`, `data` als `JSONB`) |
| KI | Mistral, aber **nur über den eigenen Server**: `/api/ai/chat`, `/api/ai/conversations`, `/api/ai/files/{id}/content`. Der Schlüssel bleibt im Container. |
| Export / Tests | `jspdf`, `jspdf-autotable`; Vitest mit jsdom und Testing Library |
| Betrieb | Ein Image: Vite-Build + kompilierter Express-Server, Statik und `/api/*` auf Port 4466 |

Der Server verbindet sich vor `listen` mit Postgres (bis zu 25 Versuche, 2,5 s Abstand) und
legt Tabelle und Indizes per `CREATE TABLE IF NOT EXISTS` an; `GET /api/health` antwortet
erst danach. Die KI-Aufrufe laufen über `server/src/mistral.ts`: der Server hängt den
Schlüssel an und gibt die Antwort unverändert zurück. Einzeln gedrosselt wird pro
Besucher-IP (`AI_RATE_LIMIT_PER_HOUR`, Standard 120 pro Stunde).

## Projektstruktur

```
App.tsx              Routing, Generierungs- und Speicherlogik, Theme
index.tsx            React-Einstiegspunkt
types.ts             OfferCategory, TargetGroup, OfferInput, OfferData, SavedOffer
components/          Layout, OfferForm, OfferDisplay, Library, Confirm
src/components/      Toasts, Confirm.test.tsx
services/            api.ts (REST-Client), mistralService.ts, libraryAiSearch.ts
utils/               pdfGenerator.ts, seasonYear.ts, preparationFormat.ts
server/src/          index.ts (Routen), mistral.ts (KI-Proxy), db.ts (Pool/Schema), offersFilter.ts, seasonLabel.ts
Dockerfile           Stufen web-build, server-build, Runtime
docker-compose.yaml  kita-planner + postgres
nginx.conf           Legacy, wird nicht mehr gebaut
```

## Start

```bash
npm install
cp .env.example .env      # Werte eintragen
npm run dev               # Vite :3000, /api geproxyt an 127.0.0.1:5000
npm test                  # Vitest
npm run build             # Produktionsbuild nach dist/
cd server && npm run dev  # Backend separat, Port 5000 ohne KITAPL_WEB_ROOT
```

```bash
docker compose up -d --build
curl -fsS http://127.0.0.1:4466/api/health
```

Ports: App 4466 (UI und `/api` im selben Prozess). Postgres hat bewusst **keinen** Port nach
außen mehr — die Datenbank ist nur im Compose-Netz erreichbar. Das Compose-File
bindet das externe Netz `cloudflare-tunnel-net` ein; existiert es nicht, schlägt `compose`
fehl – `docker network create cloudflare-tunnel-net` ausführen oder den `cloudflare`-Eintrag
samt Netzblock entfernen.

## Konfiguration

Alle Werte in `.env` (Vorlage `.env.example`); echte Schlüssel nicht committen.

| Variable | Zweck |
|---|---|
| `VITE_API_URL` | Basis-URL der API im Browser: lokal `http://localhost:5000/api`, im Docker-Build `/api` |
| `MISTRAL_API_KEY` | Schlüssel für Text und Bilder — **nur serverseitig**, verlässt den Container nicht |
| `MISTRAL_TEXT_MODEL` | Textmodell des Servers (Vorgabe `mistral-large-latest`); Änderung braucht nur einen Neustart |
| `MISTRAL_IMAGE_CONVERSATION_MODEL` | Bildmodell (Vorgabe `mistral-medium-latest`); ebenfalls nur Neustart |
| `AI_RATE_LIMIT_PER_HOUR` | KI-Anfragen pro Besucher-IP und Stunde (Vorgabe 120) |
| `CORS_ORIGIN` | Nur setzen, wenn ein externer Dev-Server zugreift; sonst bleibt CORS zu |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Zugangsdaten und Datenbankname für Container und Server |
| `POSTGRES_HOST`, `POSTGRES_PORT` | Verbindungsziel des Servers; Compose setzt `POSTGRES_HOST=postgres` |
| `DATABASE_URL` | Alternative Verbindungszeichenfolge; `localhost` wird im Container ignoriert, Compose setzt sie leer |
| `PORT` | HTTP-Port (Compose 4466, lokal ohne `KITAPL_WEB_ROOT` 5000) |
| `KITAPL_WEB_ROOT` | Verzeichnis der gebauten SPA, die Express ausliefert (im Image `/app/web`) |
| `NODE_ENV` | `production` im Container, steuert u. a. das Cache-Alter statischer Dateien |

## Hinweise

- **Kein Schlüssel im Browser.** Die KI läuft über `/api/ai/*`; im ausgelieferten JavaScript steht nichts Geheimes. Ein Rate-Limit pro IP verhindert, dass ein Besucher das Kontingent leerzieht.
- **Keine Anmeldung.** Wer die Adresse kennt, kann Angebote anlegen und löschen. Für eine öffentliche Instanz gehört ein Cloudflare-Access davor oder ein Passwort-Gate (noch nicht eingebaut).
- **Startreihenfolge.** Der Port öffnet erst nach DB-Verbindung; auf langsamen NAS liefert `/api/health` ein bis zwei Minuten nichts. Der Client wiederholt 503 bis 10-mal, 502/504 bis 5-mal.
- **`nginx.conf` ist Legacy.** Das Produktions-Image liefert Statik und `/api` über Express — die Datei kann weg, sobald niemand mehr den alten Nginx-Weg baut.
- **Gemischte Ordner.** Kleine Komponenten unter `components/`, Toasts und Test unter `src/components/`; `App.tsx` importiert beide Pfade.
- **Testabdeckung.** Vitest ist auf `src/**/*.test.tsx` konfiguriert, vorhanden ist nur `Confirm.test.tsx`; Angebots- und PDF-Logik sind ungetestet.
- **Bilder erneuern.** `scripts/shot-config.json` beschreibt die Fälle (Route, Breite, Theme);
  `tools/shots.cjs` fotografiert sie. Der Weg über das Docker-Netz funktioniert auch dann, wenn
  die öffentliche Adresse gerade nicht erreichbar ist (`basis` in der Konfiguration tauschen
  gegen `https://demo-kita.nas-timgreen.com`):

  ```bash
  docker run --rm --network host \
    -v "$PWD:/app" -v shots_node_modules:/nm -v /volume1/opencode/tools:/tools \
    -e CONFIG=/app/scripts/shot-config.json -e NODE_PATH=/nm/node_modules \
    mcr.microsoft.com/playwright:v1.60.0-jammy node /tools/shots.cjs
  ```

  Der erste Aufruf nach einem Deploy bricht sonst, weil der Service Worker die Seite einmal
  neu lädt — `shots.cjs` fängt das seit 12.12.2026 mit einem zweiten Anlauf ab.
- Die Git-Historie beginnt mit einem Import aus Google Drive.
