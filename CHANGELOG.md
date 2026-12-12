# Änderungen Kita Planner

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach
[SemVer](https://semver.org/lang/de/).

## [Unreleased]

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
