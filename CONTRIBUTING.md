# Mitmachen — Kita Planner

## Einrichten

```bash
git clone https://github.com/Sarkei/kita-planner.git
cd kita-planner
```

`npm run build` (Vite)

Werte aus `.env` (Vorlage: `.env.example`). Die `.env` wird nie committet.

## Arbeiten

- **Ein Commit pro Gedanke.** Nachricht: was und warum, nicht „fix".
- **Vor dem Push:** Build muss grün sein.
- **Farben nie direkt im Code** — alles über die Tokens aus `design/`, erzeugt aus
  `knowledge/design-system/kit/paletten.json`.
- **Datenbankänderung?** Immer als Migration, nie von Hand.
- **Neue Abhängigkeit?** Erst prüfen, ob es ohne geht.

## Deploy

`docker cp dist/. kita-planner:/app/web/` — **nicht `/app/dist/`**

Rollback: Image-Tag `kita_planner-kita-planner:rollback-20261203`
