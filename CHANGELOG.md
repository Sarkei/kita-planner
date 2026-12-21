# Änderungen Kita Planner

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach
[SemVer](https://semver.org/lang/de/).

## [1.1.0] — 21.12.2026

### Geändert
- **Hell ist der Startzustand**, dunkel bleibt über die Einstellungen wählbar und dauerhaft
  gespeichert (Design-Regel von Tim, einheitlich über alle Apps; vorher dunkel als Standard).

### Entfernt
- push-keys.env aus dem Repository genommen: Die Datei wird von dieser App nirgends
  referenziert (Template-Rest) und enthielt VAPID-Schlüssel. Das verwendete Exemplar
  liegt weiterhin sicher im Budget-Stack (Rechte 600); der Eintrag bleibt in der
  Git-Historie dieses privaten Repos erreichbar.

## [Unreleased]

## [1.0.7] — 13.12.2026

### Geändert
- Untere Leiste am Handy auf die schwebende Pille umgestellt (12 px Randabstand,
  Glasfläche, 1-px-Kante, weicher Schatten, aktiver Bereich als weiche Fläche über die
  ganze Zelle) — dasselbe Bild wie in Fitness, Meal und Eishockey. Der Inhalt bekommt
  entsprechend mehr Fußraum, die Fußzeile endet weiter über der Leiste.

### Hinzugefügt
- **Windows-App:** Installer und Portable-EXE werden jetzt bei jedem Tag gebaut und ans
  Release gehängt (`Kita-…`). Vorher gab es nur die APK.

## [1.0.5] — 13.12.2026

### Behoben
- Der APK-Bau signiert jetzt mit dem gemeinsamen Release-Schlüssel (Secret fehlte im Repo);
  dadurch sind Updates über die alte Installation möglich.
- Die Version im APK stand auf 1.0.0, weil die CI den Versionsnamen im Kommentar der
  Gradle-Datei ersetzte statt in der Zuweisung. Behoben und mit Prüfung abgesichert.

## [1.0.4] — 13.12.2026

### Behoben
- APK-Bau in der CI auf Gradle umgestellt (wie ScoreTab): das Android-Projekt in `twa/` ist
  eingecheckt, die CI baut nur noch und signiert mit dem gemeinsamen Release-Schlüssel.
  `bubblewrap` fragte im Lauf interaktiv nach dem Projekt und brach ab — deshalb blieben die
  Releases seit 1.0.3 stehen und die Download-Seite lieferte die alte Fassung.
- Die App prüft jetzt selbst auf GitHub nach einer neueren Fassung (`kita://update`)
  und meldet sie.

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
