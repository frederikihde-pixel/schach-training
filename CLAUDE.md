# CLAUDE.md

Diese Datei gilt für alle Arbeiten in diesem Repository.

## Was das ist

Eine Schach-Trainings-App für einen kleinen Freundeskreis. Statische
Webseite ohne Server und ohne Build-Schritt, gehostet über GitHub Pages.

## Feste Regeln

- **Oberfläche auf Deutsch.** Alle Texte, Beschriftungen und Hinweise in
  der App sind deutsch.
- **Mobile-first.** Zielgerät ist das Smartphone (390 px Breite). Alle
  Tippflächen sind mindestens 44×44 px groß.
- **Ruhiger, dunkler Stil.** Kein grelles Design, keine Animationen ohne
  Funktion, keine Werbung, keine Tracker.
- **Keine Emojis** in der App und in Commit-Nachrichten.
- **Keine Gamification.** Keine Punkte, Abzeichen, Serien ("Streaks"),
  Konfetti, Bestenlisten oder ähnliche Mechaniken.
- **Daten nur lokal im Browser** (z. B. `localStorage`). Es gibt keinen
  Server, keine Datenbank, kein Backend, keine Analytics.
- **Kein Build-Schritt.** Die App läuft direkt aus statischen
  HTML/CSS/JS-Dateien. Bibliotheken werden mit fester Version als Datei
  ins Repository kopiert (`vendor/`), nicht per CDN oder npm-Build
  eingebunden.

## Lizenz

Das Repository steht unter der GPL-3.0, weil die Brett-Bibliothek
Chessground GPL-lizenziert ist. Mitgelieferte Bibliotheken behalten ihre
eigene Lizenz (siehe `vendor/*/LICENSE`).

## Technik

- Reines HTML, CSS und JavaScript (ES-Module), keine Frameworks.
- `chess.js` liefert die Schachregeln und den Spielzustand.
- `chessground` zeigt das Brett an und nimmt Eingaben entgegen; es kennt
  selbst keine Schachregeln.
- Seiten laufen über Hash-Routen (`#/brett`, `#/taktik`, `#/spielen/...`, `#/mehr/...`), siehe
  `js/router.js` (Routen mit `prefix: true` nehmen auch Pfade mit Parameter an, z. B.
  `#/spielen/rueckblick/<id>`); eine Seite pro `<div class="page">` in `index.html`.
- Der Computergegner ist Stockfish.js (`vendor/stockfish/`, Hülle `js/engine.js`). Die Engine
  lädt erst beim ersten Gebrauch und steht bewusst nicht in `PRECACHE` (der Service Worker legt
  sie beim ersten Gebrauch ab). Die Stärkestufen in `js/stufen.js` sind fest und versioniert:
  Wer sie ändert, erhöht `STUFENVERSION` und passt `docs/STUFEN.md` an. Statistiken zählen nur
  Partien der aktuellen Stufenversion, Partien mit Patzer-Warnung getrennt.
- Die Analyse (`js/analyse.js`, Steuerung `js/rueckblick.js`) ist quellenunabhängig (PGN oder
  Züge plus Farbe des Spielers); Schwellen und Genauigkeit stehen in `docs/ANALYSE.md`. Eigene
  Fehler als Rätsel (`js/eigene.js`) laufen im Leitner-System und ändern die Taktikstärke nie.
- Der Lernpfad (Reiter "Lernen", Adressen `#/lernen/...`) hat drei Bereiche (Eröffnung, Mittelspiel, Endspiel) mit Schrittlisten (`js/lernpfad.js`, Seiten
  `js/pages/lernen.js`, `lektion.js`, `sicherheit.js`). Lektionen sind JSON-Dateien unter `data/lektionen/` (Format: `docs/LEKTIONEN.md`, Liste in `index.json`); jede Lektion
  hat höchstens 5 Bildschirme. **Jedes Lektionsbeispiel muss `tools/pruefe_lektionen.mjs` bestehen** (Behauptung aus der Stellung berechnet, Stockfish bestätigt den Zug; läuft in
  `tests/run-all.sh`). Schachaussagen in Lektionen nur, wenn sie so geprüft oder allgemein anerkannt sind. Lernstand (gesehen, Übungen, Sicherheits-Check) liegt im Bereich
  `lernen` von `js/storage.js`; neue Lektionen und Daten gehören in die `PRECACHE`-Liste in `sw.js`. Das Eröffnungsziel eines Zuges (Mitte, Entwicklung, Rochade) rechnet
  `js/eroeffnung.js` aus dem Zug; die Stellungen der Übung "Gute Entwicklungszüge" erzeugt `tools/baue_eroeffnung.mjs` mit der Engine.
- Alle gespeicherten Daten gehen ausschließlich über `js/storage.js` (ein
  Schlüssel mit Versionsnummer und Migration). Kein direktes `localStorage`
  anderswo. Neue Felder: Standardwerte in `defaults()` ergänzen, bei Formatänderung
  `SCHEMA_VERSION` erhöhen und eine Migration schreiben.
- Neue App-Dateien in die `PRECACHE`-Liste in `sw.js` eintragen
  (`tests/unit/sw.test.mjs` prüft das).
- Rätsel-Daten (`data/puzzles/`) entstehen mit `tools/build_puzzles.py`
  (Lichess, CC0); der erste Zug in `zuege` ist der Gegnerzug. `pruefset.json`
  (20 feste Rätsel für die Standortbestimmung) bleibt bei Neubauten unverändert.
- Die App liest `data/puzzles/index.json` (vorhandene Bänder, Prüfsets); Prüfsets stehen in `js/pruefsets.js`, ihre
  Ergebnisse werden getrennt gespeichert (`standort[].pruefset`) und nie vermischt.
- Jedes Chessground-Brett braucht `keepBoundsFresh(...)` (`js/ui/board-util.js`),
  sonst trifft ein Tipp nach einer Layout-Verschiebung das falsche Feld.
- Rechenlogik (Elo, Leitner, Auswahl, Statistik) bleibt ohne DOM in eigenen
  Modulen und wird mit `node --test` geprüft; Oberfläche in `js/pages/`.

## Arbeitsweise

- Vor jeder Sitzung zuerst `docs/STATUS.md` lesen.
- Ein Abschnitt nach dem anderen umsetzen, nach jedem Abschnitt committen.
- `docs/STATUS.md` nach jedem Abschnitt aktualisieren: fertig, getestet,
  offen, bekannte Mängel.
- Änderungen an der Bedienung mit Touch-Emulation bei 390 px Breite testen.
  Alle Tests: `tests/run-all.sh` (Logik, Python, Browser). Jede Seite darf bei
  390 px nicht seitlich überlaufen (`tests/e2e/overflow.cjs`).
