# Stand Kita Planner — 03.12.2026

## Läuft

- Angebot aus Thema, Kategorie, Zielgruppe und Dauer generieren (Mistral), optional zweisprachig und mit Illustration.
- Bibliothek mit Suche über alle gespeicherten Angebote.
- PDF-Export.
- Malvorlagen: Lern-PDFs für Buchstaben, Zahlen, Rechnen und typische Kindergarten-Motive.

## Zuletzt geändert

- 03.12.2026 — Kontrastkorrektur und Doku auf den neuen Standard umgestellt

## Bekannte Fehler

- Keine bekannt (Stand 03.12.2026).

## Nächste Schritte

- [ ] Vorlagen-Vorschau im Browser vor dem PDF-Export
- [ ] Eigene Illustrationen je Kita-Team
- [ ] Export als Wochenplan (mehrere Angebote in einer Datei)

## Deploy

| Was | Wert |
|---|---|
| Container | `kita-planner` |
| Domain | `kita.nas-timgreen.com` |
| Datenbank | PostgreSQL im Container `kita-planner-db` (Volume-Name `kita_planner_*`!) |
| Build | `npm run build` (Vite) |
| Deploy | `docker cp dist/. kita-planner:/app/web/` — **nicht `/app/dist/`** |
| Rollback | Image-Tag `kita_planner-kita-planner:rollback-20261203` |

## Fallstricke

- **Projektname beim Compose-Aufruf ist `kita_planner`** — sonst legt Docker ein neues Volume an und die App startet mit leerer DB.
- **Die App liefert aus `/app/web/`**, nicht aus `/app/dist/`.
- **Farben kommen aus dem Design-Kit** (Himmelblau `#6fb3d4`), die Alt-Orange-Klassen sind entfernt.
- **Alt-Bundles im Container verwechselten das aktive CSS** — beim Aufräumen nur `index-*.js` verschieben, CSS separat prüfen.
