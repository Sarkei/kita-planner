import path from 'path';
import fs from 'fs';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { connectDatabase, query, logPoolTarget } from './db';
import { seasonPeriodFromOfferData } from './seasonLabel';
import { buildOfferFilters } from './offersFilter';
import { aiRouter } from './ai';

const webRoot = (process.env.KITAPL_WEB_ROOT || process.env.STATIC_ROOT || '').trim();
const port: number = (() => {
  const p = parseInt(String(process.env.PORT ?? ''), 10);
  if (!Number.isNaN(p) && p > 0) return p;
  return webRoot ? 4466 : 5000;
})();

const app = express();

/**
 * Die SPA läuft im selben Prozess wie die API — CORS braucht es nur, wenn ein
 * separater Dev-Server zugreift. Deshalb nur auf ausdrückliche Freigabe öffnen.
 */
const corsOrigin = (process.env.CORS_ORIGIN || '').trim();
if (corsOrigin) {
  app.use(cors({ origin: corsOrigin.split(',').map((o) => o.trim()) }));
}

app.disable('x-powered-by');

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '1mb', extended: true }));

/**
 * Demo-Modus: Ansehen ja, aendern nein.
 *
 * Die Instanz haengt ohne Anmeldung im offenen Netz (demo-kita). Bis 2026-12-12
 * konnte dort jeder Angebote anlegen und loeschen, und die KI-Routen waren fuer
 * jeden offen (Kosten pro Aufruf). Mit KITA_DEMO=1 beantwortet der Server jeden
 * schreibenden Aufruf mit 403 — Lesen und die Oberflaeche bleiben unveraendert.
 */
const demoModus = (process.env.KITA_DEMO || '').trim() === '1';
if (demoModus) {
  app.use('/api', (req: Request, res: Response, next: () => void) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
    res.status(403).json({
      demo: true,
      error:
        'Demo: Diese Instanz ist zum Ansehen gedacht. Anlegen, Loeschen und KI-Funktionen sind gesperrt.',
    });
  });
}

/**
 * KI-Proxy: eigener Body-Limit, weil hier nur Text und kleine Steuerdaten laufen.
 * Die Schlüssel bleiben ausschließlich im Container.
 */
app.use('/api/ai', express.json({ limit: '2mb' }), aiRouter);

app.get('/api/health', (_req: Request, res: Response) => {
  /** Sobald der Server antwortet, ist die DB verbunden (connectDatabase vor listen). */
  res.status(200).json({ status: 'ok' });
});

app.get('/api/offers/meta', async (_req: Request, res: Response) => {
  try {
    const countResult = await query('SELECT COUNT(*)::int AS c FROM offers');
    const total = countResult.rows[0].c as number;

    const rows = await query(
      'SELECT created_at FROM offers ORDER BY created_at DESC LIMIT 1500',
    );
    const periods = new Set<string>();
    for (const row of rows.rows as Array<{ created_at: Date | string }>) {
      periods.add(seasonPeriodFromOfferData({}, new Date(row.created_at)));
    }

    res.json({
      total,
      periods: Array.from(periods).sort(),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * Angebot ohne eingebettete Bilder.
 *
 * Ersetzt jedes Base64-Bild durch `null`, damit die Liste klein bleibt. Alles
 * andere (Titel, Ziele, Material, Schritte, Prompts) bleibt — die Karten in der
 * Bibliothek brauchen es.
 *
 * Ein echtes `http(s)`-Bild bleibt stehen: das ist nur eine URL.
 */
function ohneBilder(offer: Record<string, unknown>): Record<string, unknown> {
  const istEingebettet = (v: unknown): boolean =>
    typeof v === 'string' && v.startsWith('data:') && v.includes(';base64,');

  const kopie: Record<string, unknown> = { ...offer };
  if (Array.isArray(kopie.steps)) {
    kopie.steps = (kopie.steps as Array<Record<string, unknown>>).map((s) =>
      istEingebettet(s?.imageUrl) ? { ...s, imageUrl: null } : s,
    );
  }
  if (Array.isArray(kopie.kamishibaiScenes)) {
    kopie.kamishibaiScenes = (kopie.kamishibaiScenes as Array<Record<string, unknown>>).map((s) =>
      istEingebettet(s?.imageUrl) ? { ...s, imageUrl: null } : s,
    );
  }
  return kopie;
}

app.get('/api/offers', async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page), 10) || 1);
    let limit = parseInt(String(req.query.limit), 10) || 24;
    limit = Math.min(200, Math.max(1, limit));
    const offset = (page - 1) * limit;

    const { whereSql, params } = buildOfferFilters(req);
    const lim = params.length + 1;
    const off = params.length + 2;

    const countQuery = `SELECT COUNT(*)::int AS c FROM offers ${whereSql}`;
    const dataQuery = `SELECT data FROM offers ${whereSql} ORDER BY created_at DESC LIMIT $${lim} OFFSET $${off}`;

    const [countResult, dataResult] = await Promise.all([
      query(countQuery, params),
      query(dataQuery, [...params, limit, offset]),
    ]);

    const total = countResult.rows[0].c as number;
    /*
     * Bilder NICHT mitliefern.
     *
     * Die Angebote tragen ihre Bilder als Base64 im Feld (`imageUrl` in den
     * Schritten und Szenen). Ein Angebot kommt damit auf 2–7 MB; bei 24
     * Eintraegen pro Seite waren das 14 MB und ueber 5 Sekunden Ladezeit fuer
     * eine Liste, die nur Titel und Datum zeigt.
     *
     * Die Liste bekommt deshalb nur, was sie anzeigt. Das vollstaendige Angebot
     * holt die App ueber `/api/offers/:id`, sobald jemand es oeffnet.
     */
    const offers = (dataResult.rows as Array<{ data: unknown }>).map((row) =>
      ohneBilder(row.data as Record<string, unknown>),
    );

    res.json({
      offers,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/** Ein Angebot vollstaendig — inklusive der eingebetteten Bilder. */
app.get('/api/offers/:id', async (req: Request, res: Response) => {
  try {
    const result = await query('SELECT data FROM offers WHERE offer_id = $1', [req.params.id]);
    if (!result.rows.length) {
      res.status(404).json({ error: 'Angebot nicht gefunden' });
      return;
    }
    res.json(result.rows[0].data);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/offers', async (req: Request, res: Response) => {
  try {
    const offer = req.body;
    console.log('Saving offer:', offer?.id, offer?.title);
    const { id, title } = offer ?? {};

    if (!id || !title) {
      console.error('Missing id or title');
      return res.status(400).json({ error: 'Missing id or title' });
    }
    // Ohne `input` fehlen Kategorie/Zielgruppe/Dauer — solche Angebote würden die
    // Bibliothek beim Anzeigen zerlegen.
    if (typeof offer.input !== 'object' || offer.input === null) {
      return res.status(400).json({ error: 'Missing input' });
    }

    // Ein Statement statt SELECT+INSERT: keine Dubletten, wenn zwei Saves gleichzeitig kommen.
    await query(
      `INSERT INTO offers (offer_id, title, data) VALUES ($1, $2, $3)
       ON CONFLICT (offer_id) DO UPDATE SET title = EXCLUDED.title, data = EXCLUDED.data`,
      [id, title, offer],
    );

    res.status(201).json(offer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.delete('/api/offers/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await query('DELETE FROM offers WHERE offer_id = $1', [id]);
    res.status(200).json({ message: 'Deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

if (webRoot) {
  const root = path.resolve(webRoot);
  if (fs.existsSync(path.join(root, 'index.html'))) {
    /*
     * Domain-Verifikation fuer die Android-App (TWA). Vor dem Catch-all,
     * sonst liefert er index.html und Chrome zeigt die Adressleiste.
     */
    app.get('/.well-known/assetlinks.json', (_req, res) => {
      res.type('application/json');
      res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      res.sendFile(path.join(root, '.well-known', 'assetlinks.json'));
    });

    /*
     * Cache-Regeln, die alte Staende aussperren.
     *
     * `index.html` und `sw.js` duerfen NIE aus dem Cache kommen — sonst zeigt
     * der Browser nach einem Deploy weiter die alte Fassung (genau das war
     * passiert: Zaehler und Route aus einer Wochen alten Version). Die Dateien
     * mit Hash im Namen (`index-fSy_2FZX.js`) duerfen dagegen lange liegen:
     * ihr Name aendert sich mit jedem Build.
     */
    app.use(
      express.static(root, {
        index: false,
        setHeaders: (res, pfad) => {
          const name = path.basename(pfad);
          /*
           * Vite haengt einen Hash aus Buchstaben und Ziffern an
           * (`index-4enoHvda.js`), nicht Hex. Wer nur Hex prueft, laesst auch
           * die gehashten Buendel ohne Cache — dann laedt jeder Aufruf alles
           * neu. Das Muster deckt beide Formen ab.
           */
          const gehasht = /[-.][A-Za-z0-9_-]{8,}\.(js|css)$/.test(name);
          /*
           * Schrift und Symbole tragen keinen Hash, aendern sich aber praktisch
           * nie. Ohne Cache lud jeder Aufruf die 82-KB-Schrift neu. 30 Tage sind
           * der Kompromiss: schnell, und ein neues Symbol ist spaetestens nach
           * einem Monat ueberall da.
           */
          const dauerhaft = pfad.split(path.sep).includes('fonts') || /\.(png|webp|svg|ico)$/i.test(name);
          const ohneCache =
            name === 'index.html' ||
            name === 'sw.js' ||
            name.endsWith('.webmanifest') ||
            (!gehasht && !dauerhaft); // weder Hash noch dauerhaft -> nicht cachen

          if (ohneCache) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (!gehasht) {
            res.setHeader('Cache-Control', 'public, max-age=2592000');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          }
        },
      }),
    );
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      // Die App-Huelle nie cachen — sie verweist auf das aktuelle Buendel.
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.sendFile(path.join(root, 'index.html'), (err) => {
        if (err) next(err);
      });
    });
  } else {
    console.warn('[kita] KITAPL_WEB_ROOT ohne index.html:', root);
  }
}

async function start(): Promise<void> {
  logPoolTarget();
  await connectDatabase();

  await new Promise<void>((resolve, reject) => {
    const srv = app.listen(port, '0.0.0.0', () => {
      console.log(`Server listening on port ${port} (DB bereit).`);
      resolve();
    });
    srv.on('error', reject);
  });
}

void start().catch((err) => {
  console.error('Serverstart fehlgeschlagen:', err);
  process.exit(1);
});
