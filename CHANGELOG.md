# Änderungen Kita Planner

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach
[SemVer](https://semver.org/lang/de/).

## [Unreleased]

## [1.0.3] — 12.12.2026

### Geändert
- Neues App-Symbol: ein Drachen in zwei Tönen, gezeichnet aus einer Quelle
  (`scripts/icons-bauen.py`) für Favicon, PWA und Apple.
- `index.html` nannte bisher kein einziges Symbol — jetzt Favicon, 32 px, Apple-Touch
  und Manifest.
- Eigenes `scripts/deploy.sh`: baut das Image aus diesem Repo; der Compose-Ordner
  enthält eine alte Code-Kopie, aus der vorher gebaut wurde.


### Geändert
- **Demo-Instanz ist schreibgeschützt.** Ohne Anmeldung im offenen Netz konnte jeder
  Angebote anlegen und löschen, und die KI-Routen standen jedem offen (Kosten pro
  Aufruf). Mit `KITA_DEMO=1` beantwortet der Server jeden schreibenden Aufruf
  (`POST`/`PUT`/`PATCH`/`DELETE` unter `/api`) mit `403` und einer deutschen
  Meldung; Lesen, Bibliothek und Oberfläche bleiben unverändert.
### Geändert
- Dokumentation auf den gemeinsamen Standard umgestellt (STAND.md, CHANGELOG.md,
  CONTRIBUTING.md).

## [0.1.0] — 03.12.2026

### Hinzugefügt
- Stand dokumentiert: was läuft, bekannte Fehler, nächste Schritte, Deploy-Weg.
