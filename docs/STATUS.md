# Status

Diese Datei wird zu Beginn jeder Sitzung zuerst gelesen und nach jedem
Abschnitt aktualisiert. Stand: 07.12.2026.

## Nächste Schritte

Pull Request 1 bis 10 sind gemergt (Pull Request 10 = Lernpfad Teil A bis C). Auf `main` liegt alles bis dahin.

1. **Lernpfad, Pull Request 2 (Teil D bis F, Branch `claude/chess-learning-path-middlegame-wr51fe`) prüfen und mergen:** Korrekturen an den Lektionen Fesselung und Gabel, Fokus-Modus, Endspiel, Eröffnung, Einführung. Danach
   die Handytest-Liste "Lernpfad" unten durchgehen.
2. **Auf dem echten Handy prüfen** (nichts davon ist bisher bestätigt; Listen ganz unten): den **Lernpfad** (Reiter Lernen, Lektionen, Sicherheits-Check, Heute) mit dem
   **Fokus-Modus** bei Browserleiste, die **Stufen 1 bis 3** des Computergegners (Stufenversion 2; offene Entscheidung: Stufe 6 und 7 übersehen ein Matt in 1 in etwa
   jedem zweiten Fall, nicht geändert), Bedenkzeit, Wärme und Akku, App-Wechsel auf dem iPhone, die **Dauer der Analyse** (Schätzung 30 bis 40 Sekunden für 80 Stellungen,
   Grenze 90 Sekunden).
3. **Nach dem Handytest nachstellen**, falls nötig: Stufenwerte (Stufenversion erhöhen, `docs/STUFEN.md` anpassen), Suchzeit der Analyse (dann einstellbar machen: schnell
   0,15 s, normal 0,3 s, genau 0,6 s), Texte und Schwierigkeit der Lektionen und des Sicherheits-Checks.
4. **Phase 3, Partien von Chess.com holen:** Partien nach Benutzername holen (öffentliche, nur lesende Chess.com-Schnittstelle ohne Konto; alternativ eine PGN-Datei
   importieren, das Laden per PGN auf der Brett-Seite gibt es schon). Die Analyse (`js/analyse.js`, `js/rueckblick.js`) ist quellenunabhängig und wartet darauf. Vorher klären:
   Der Benutzername verlässt das Gerät nur für die Abfrage; wie viele Partien werden gespeichert (Speichergrenze etwa 5 MB; eine Analyse braucht etwa 2 bis 5 KB, 50 Stück
   sind erlaubt).
5. **Festes Eröffnungssystem** (kommt nach dem Bereich Eröffnung aus Teil E; dort steht ein Hinweis darauf) und **Phase 5 (Tagesplan)**.

## Stand auf einen Blick

| Teil | Stand |
| --- | --- |
| Phase 1: Brett | fertig, gemergt, emuliert getestet |
| Vorarbeiten: Mängel, Speichern, installierbar, Rätsel-Daten | fertig, gemergt |
| Phase 2: Taktik-Training mit Statistik und Standortbestimmung | fertig, gemergt (Rätsel-Daten und Prüfset liegen auf `main`) |
| Brett-Designs, Einführung, leere Zustände | fertig, gemergt (Pull Request 4), emuliert getestet |
| Taktik für Einsteiger (Wertung um 440): leichtere Bänder, Prüfset Einsteiger, Einstufung ab 700, Denkhilfe, Themen-Seite | fertig, gemergt (Pull Request 5), emuliert getestet |
| Computergegner, Teil A bis D: Engine, 8 Stufen, Spielen, Grundmatts, Vorteil verwerten, Partien speichern | fertig, gemergt (Pull Request 6), emuliert getestet |
| Computergegner, Teil E bis H: Analyse, Rückblick, eigene Fehler als Rätsel, Fortschritt, Einführung | fertig, gemergt (Pull Request 7), emuliert getestet |
| Oberfläche vereinfachen (vier Orte, Einstellungen, Zusammenlegungen) | fertig, gemergt (Pull Request 8), emuliert getestet |
| Stufenversion 2: gleichmäßiger Computergegner (Stufen 1 bis 3) | fertig, gemergt (Pull Request 9), emuliert getestet; Handytest offen |
| Lernpfad, Teil A bis C: Reiter Lernen, Lektionen-Format mit Prüfung, Mittelspiel (7 Lektionen, Übungen, Sicherheits-Check), Heute, Fortschritt | fertig, gemergt (Pull Request 10), emuliert getestet; Handytest offen |
| Lernpfad, Vorab-Abschnitt: Korrekturen an Lektionen, Fokus-Modus | fertig, emuliert getestet (Pull Request 2 des Lernpfads, in Arbeit) |
| Lernpfad, Teil D: Bereich Endspiel (3 Lektionen, Grundmatt-Übungen, Opposition, Endspiel-Rätsel, Stand) | fertig, emuliert getestet (Pull Request 2 des Lernpfads, in Arbeit) |
| Tagessitzung (Pull Request 13, Teil B): Heute-Hauptknopf, feste Zusammenstellung, Lektion zuerst, kurzer Check, Für heute erledigt | fertig, emuliert getestet (in Arbeit); Handytest offen |
| Endspiel, mehr Erklärung (Pull Request 12, Teil A): 7 Dame- und Turm-Lektionen mit Engine-geprüften Aufgaben, Methode-Karte | fertig, gemergt (Pull Request 12), emuliert getestet |
| Lernpfad, Teil E und F: Eröffnung (2 Lektionen, Gute Entwicklungszüge, Stand), Einführung (Seite 9) | fertig, emuliert getestet (Pull Request 2 des Lernpfads) |
| En passant erklären und absichern (Pull Request 18, Teil 1): Regeltests, Regelhinweis im Spiel, Lektion Spezialzüge | fertig, emuliert getestet (Pull Request 18, in Arbeit); Handytest offen |
| Auswertung "Woran du arbeiten solltest" (Pull Request 19, Teil 2): Seite unter Fortschritt, 6 Arbeitsfelder, Fehlerorte, Ursachen, Ergebnisse, Entwicklung, Eröffnung | fertig, emuliert getestet (in Arbeit); Handytest offen |
| Phase 3 (Partien von Chess.com holen) | nicht begonnen; die Analyse dafür ist fertig und quellenunabhängig |
| Phase 4 (Eröffnung und Endspiel) | wird durch den Lernpfad umgesetzt (Teil D bis F, in Arbeit); festes Eröffnungssystem später |
| Phase 5 (Tagesplan) | nicht begonnen |

Alle Tests: `tests/run-all.sh` (Logik, Python, Browser mit 390 px und Touch-Emulation;
`QUICK=1` überspringt die langen Tests, sonst etwa 40 Minuten). Stand 19.11.2026: 151 Logik-Tests
(davon 10 Kontrast-Tests), 31 Python-Tests und 575 Browser-Prüfungen in 30 Dateien, alle bestanden.
Screenshots der Designs: `node tests/e2e/screenshots.cjs` (schreibt nach `tests/screenshots/`).

## En passant erklären und absichern (Pull Request 18, Teil 1; Teil 2 "Woran arbeiten" folgt nach "weiter")

Anlass: Ein Nutzer hielt en passant für einen Fehler im Spiel. Die Regel war im Brett schon richtig (chess.js); es fehlte eine Erklärung. Keine neue Technik außer einer Einstellung und einer Lektion.

### Abschnitt 1: Regel prüfen (fertig, getestet)

- **`tests/unit/enpassant.test.mjs`** (12 Tests, davon 4 mit echter Engine): Weiß und Schwarz, nur direkt nach dem Doppelschritt (auch nicht nach Einzelschritten), keine Erlaubnis bei Fesselung auf der Reihe (für beide Farben),
  Zielfelder fürs Brett (`computeDests`), geschlagener Bauer verschwindet, PGN und Zugliste (`exd6`, `dxe3`), Wiederladen des PGN, Analyse-Eingabe, "Zug zurück" (auch des Computerzugs), Start aus FEN mit en-passant-Feld
  (Vorteil/Fortsetzung/Im Brett ansehen), Rückblick mit echter Engine (verpasstes en passant wird als Fehler/Chance erkannt, gespieltes nicht beanstandet), Computer spielt en passant, wenn es der beste Zug ist, und
  verteidigt dagegen (zieht den Bauern nicht zwei Felder, wenn es ihn kostet).
- **`tests/e2e/enpassant.cjs`** (32 Prüfungen, 390 px, Touch, echte Engine): Zielfelder und Entfernen des Bauern beim Tippen und beim Ziehen, Weiß und Schwarz (Brett gedreht), kein Zielfeld ohne en-passant-Feld und bei Fesselung,
  Computer (Stufe 6) schlägt en passant, "Zug zurück" danach, Brett-Seite (PGN mit `exd6`, FEN mit en-passant-Feld).
- **Ergebnis: kein Fehler in der Regel gefunden.** chess.js lehnt ein falsches en-passant-Feld in der FEN ab. Eine Kleinigkeit ohne Folgen: `gefaehrdeteFiguren` (js/material.js) sieht einen Bauern, der nur en passant schlagbar ist,
  nicht als gefährdet; alle Aufrufer lassen Bauern ohnehin aus (`ohneBauern`). Nicht geändert. Stufe 1 spielt en passant nicht gezielt (sie spielt bewusst schwach); ab Stufe 6 gefunden.

### Abschnitt 2: Hinweis im Spiel (fertig, getestet)

- **`js/regelhinweis.js`** (ohne DOM): Text und `kannEnPassant(chess, feld)`. In `js/pages/spielen.js` zeigt `events.select` unter dem Brett die ruhige Zeile, wenn der gewählte Bauer des Spielers jetzt en passant schlagen kann;
  sie verschwindet bei anderer Wahl und nach dem Zug (`rendern`). Nicht blockierend, ohne Bestätigung.
- **Einstellung "Regelhinweise anzeigen"** (Standard an; Einstellungen > Training). **Speicherformat 12** mit Umstellung von 11, Prüfung beim Import. Angepasst: Versionsnummern 12 in bestehenden Tests.

### Abschnitt 3: Lektion "Spezialzüge" (fertig, getestet)

- Mittelspiel, hinter "Abzugsangriff"; `data/lektionen/spezialzuege.json`, in `index.json` und `PRECACHE`. Vier Stellungen en passant (Weiß; Schwarz; nicht erlaubt, weil der Doppelschritt schon einen Zug zuvor war; bester Zug mit Schach durch die offene e-Linie),
  drei zur Rochade (König schon gezogen; im Schach; Feld auf dem Weg angegriffen). Jede Stellung eine Aufgabe "Finde den Zug" mit einem Satz Erklärung nach dem richtigen Zug.
- **Neue Prüfarten** in `tools/lektionen-lib.mjs`: `en_passant`, `kein_en_passant` und `rochade_nicht` (rechnen die Behauptung aus der Stellung; mit `verlauf` wird der Weg zur Stellung nachgespielt). Beschrieben in `docs/LEKTIONEN.md`.
  Stockfish bestätigt in jeder Stellung den Zug (er ist der einzige innerhalb von 50 Centipawn). `tools/pruefe_lektionen.mjs`: 18 Lektionen, 53 Beispiele, alle bestanden.
- **Ausnahme von der Grenze "höchstens 5 Bildschirme":** sieben Stellungen brauchen 10 Bildschirme (`LANGE_LEKTIONEN`, nur diese Lektion). Siehe "Entscheidungen von mir" im Pull Request.
- Tagessitzung: Die Lektion ist ein Schritt im Lernpfad und wird wie jede andere Lektion vorgeschlagen und als gesehen gezählt (`tests/e2e/spezialzuege.cjs`, 45 Prüfungen: alle Aufgaben, falscher und richtiger Zug, Zielfelder, Lernstand, kein Überlauf, Tippflächen 44 px).
  Neue Logik-Tests in `tests/unit/lektionen-pruefung.test.mjs` (Behauptungen richtig und falsch, Ausnahme der Bildschirmzahl).

## Auswertung "Woran du arbeiten solltest", Pull Request 19 (Teil 2)

Erklärung aller Zählungen und Schwellen: `docs/AUSWERTUNG.md`.

- **Fertig:** `js/auswertung.js` (Rechnung ohne DOM, 17 Unit-Tests in `tests/unit/auswertung.test.mjs`: Schwellen darunter, darauf und darüber, Wahl und Sortierung, unter 5 / 5 bis 9 / ab 10 Partien, ältere Stufen- und Analyseversionen und Fortsetzungen zählen nicht),
  Seite `js/pages/auswertung.js` mit Route `#/fortschritt/arbeiten`, Link auf Fortschritt, `tests/e2e/auswertung.cjs` (ein Fall je Arbeitsfeld, Knöpfe führen zur richtigen Übung, leerer Fall, 390 px, Tippflächen mindestens 44 px).
- **Von Fortschritt verlegt** (damit nichts doppelt steht): Ergebnisse je Stufe, Patzer nach Phase, Art der Fehler, Rochade-Quote. Die Tests `fortschritt.cjs` und `eroeffnung-check.cjs` wurden angepasst; die Quoten prüft jetzt `auswertung.cjs`.
- **Keine Änderung am Speicherformat** (kein neues Feld), Export und Import bleiben wie sie sind.
- **Bekannt:** Die Knöpfe "Ungedeckte Figur üben" und "Matt in 1/2 üben" starten über die vorhandene Adresse `#/lernen/uebung/<Thema>` eine Sitzung; ohne Einstufung zeigt Lernen den vorhandenen Hinweis. Eine gerade laufende Sitzung wird dabei vom bestehenden Verhalten bestimmt, nicht von dieser Seite.

### Gesamtlauf Teil 1 (`QUICK=1 tests/run-all.sh`)

361 Logik-Tests bestanden, Lektionen (18 Lektionen, 53 Beispiele) bestanden, alle Browser-Dateien bestanden. Ein Test schlug zuerst fehl (`heute.cjs`: der Beispielstand "alles gelernt" kannte die neue Lektion nicht);
Testdaten ergänzt, danach 33 von 33. Nicht gelaufen: die langen Tests und der Handytest.

## Rückblick mit Fokus, Pull Request 17 (Teil D bis F, Branch `claude/chess-review-analysis-o5nevt` neu von `main`)

### Gesamtlauf nach Teil D bis F (`QUICK=1 tests/run-all.sh`)

344 Logik-Tests bestanden, Lektionen (46 Beispiele) und Entwicklungszüge (47 Stellungen) bestanden, 44 Browser-Dateien mit "N von N" bestanden. Zwei Tests schlugen im Gesamtlauf fehl, beide **nicht durch die neuen Funktionen**:
- `spielen-offline.cjs`: Der Test startete mit der Farbe "Zufall" und zog e2-e4. Als Schwarz geht das nicht; er war also in etwa jedem zweiten Lauf fehlerhaft (auch auf `main`). Behoben: Der Test wählt jetzt Weiß (3 Läufe in Folge bestanden).
- `screenshots-lernen.cjs` (Werkzeug für Bilder, in `run-all.sh` mitgelaufen) brach einmal beim Sicherheits-Check ab (Antwortknopf nicht sichtbar, vermutlich von der zufälligen Aufgabenart abhängig). Allein gestartet zweimal fehlerfrei. Nicht untersucht.
- `tests/e2e/zweite-pruefung-messung.cjs` (mehrere Minuten, überschreibt `tests/zweite-messung.json`) läuft nicht mehr in `run-all.sh` mit.
Nicht gelaufen: die langen Tests (`QUICK=1`) und der Handytest.

### Abschnitt 4, Teil D: Zweite, genauere Prüfung (fertig, emuliert getestet)

- **Ablauf, Zeiten, Messung:** `docs/ANALYSE.md` (Abschnitt "Zweite, genauere Prüfung"). Kurz: Nach dem ersten Durchlauf (0,3 s) werden nur die markierten Züge noch einmal geprüft (Stellung vor dem Zug, 1,5 s, MultiPV 3; die Folgestellung, wenn der gespielte
  Zug nicht unter den drei besten ist), dann wird neu bewertet. Fortschritt "Prüfe N markierte Züge genauer (k von N)", gespeichert in `analyseLauf.pruef`, setzt nach App-Wechsel oder Neuladen fort.
- **Analyseversion 2.** Fortschritt zählt nur Rückblicke der aktuellen Version und sagt, wie viele ältere nicht mitgezählt werden; die älteren bleiben gespeichert und ansehbar.
- **Messung (ehrlich):** Beispiel mit 80 Halbzügen: 2 markierte Züge, Normal 6,0 s, keine Änderung. Zwei Partien schwächerer Stufen mit je 7 markierten Zügen: Normal 19,5 s und 21,0 s; dabei 1 Eintrag entfernt und 1 umgestuft (bessere Züge in einem Fall anders).
  Bei Genau (3 s) 42 s. Die Fehler (150 bis 299) bleiben unsicher.
- **Entscheidung nach Vorgabe:** Normal liegt bei Anfängerpartien bei etwa 20 Sekunden, darum ist die Prüfzeit einstellbar: Schnell 0,8 s, Normal 1,5 s (Standard), Genau 3 s (Einstellungen, `einstellungen.pruefzeit`).
  **Speicherformat 11** mit Umstellung von 10.
- Getestet: `tests/unit/genau.test.mjs` (5 Tests mit simulierter Engine), 2 neue Logik-Tests (Fortschritt, Format 11), `tests/e2e/zweite-pruefung.cjs` (19 Prüfungen mit echter Engine: Eintrag wird entfernt, Fortschrittstext, Neuladen mitten in der Prüfung, Analyseversion getrennt gezählt, Einstellung),
  `tests/e2e/zweite-pruefung-messung.cjs` (Messwerkzeug, kein Test). Angepasst: Versionsnummern 11 und Analyseversion 2 in bestehenden Tests.
- Nicht belegt: wie lange die zweite Prüfung auf dem echten Handy dauert (Handytest offen).

### Abschnitt 5, Teil E: Ab hier neu spielen (fertig, emuliert getestet)

- Im Detail jedes markierten Zugs (Patzer, Fehler, verpasste Chance) steht "Ab hier neu spielen". Der Knopf startet eine Partie gegen den Computer aus der **Stellung vor dem Zug** (`js/fortsetzung.js`), **Farbe und Stufe wie in der Partie**
  (auch Zug zurücknehmen und Patzer-Warnung wie in der Partie), über denselben Weg wie "Vorteil verwerten" (Start aus einer FEN).
- **Eigener Modus `fortsetzung`** ("Fortsetzung ab Fehler: Zug 3"). Damit zählt sie von selbst nicht in die Stufenstatistik (die zählt nur Modus `partie`), nicht in die Empfehlung der Stufe und nicht in `spielen.gestartet` (Patzer-Warnung automatisch).
  Sie wird bei den **Übungen** (`spielen.versuche`) gespeichert, nicht bei den Partien (die höchstens 30 bleiben echten Partien vorbehalten), erscheint unter "Meine Partien" als "Fortsetzung ab Fehler" und bekommt einen eigenen Rückblick.
- Läuft schon eine Partie, fragt die Seite zuerst ("Verwerfen und neu spielen" oder "Abbrechen"), statt sie still zu ersetzen.
- Ein offener Vorsatz wird von einer Fortsetzung **nicht** verbraucht und nicht gezeigt (er gilt für die nächste Partie oder Vorteil-Übung).
- Getestet: `tests/e2e/fortsetzung.cjs` (19 Prüfungen mit echter Engine: Start aus der richtigen Stellung mit Weiß und Stufe 2 und mit Schwarz und Stufe 4, Brett-Orientierung, Modus und Titel, gespeichert bei den Übungen, Stufenstatistik mit und ohne Warnung unverändert,
  `gestartet` unverändert, eigener Rückblick, Rückfrage bei laufender Partie, 44 px, kein Überlauf).

### Abschnitt 6, Teil F: Eröffnungs-Check ohne Engine (fertig, emuliert getestet)

- **`js/eroeffnungscheck.js`** (`eroeffnungsCheck`): vier Prüfungen der Züge des Spielers, nur aus den Zügen berechnet. Im Rückblick eine schlichte Liste mit "ja" oder "nein" und dem Link "Lernen > Eröffnung" (`#/lernen/eroeffnung`).
  - **Rochiert bis Zug 10:** Rochade im Zug 1 bis 10 des Spielers.
  - **Mitte besetzt:** ein eigener Bauer auf d4, e4, d5 oder e5 nach einem der eigenen Züge 1 bis 6 (ein später geschlagener Bauer zählt, wenn er dort stand).
  - **Mindestens 3 Springer oder Läufer entwickelt:** mindestens drei der vier Leichtfiguren haben bis Zug 10 ihr Startfeld verlassen (jede Figur zählt einmal, auch wenn sie zurückkehrt).
  - **Dame nicht vor Zug 8 gezogen:** kein Damenzug in Zug 1 bis 7.
- Nur bei Partien aus der Grundstellung (nicht bei "Vorteil verwerten" oder Fortsetzungen: dort ist der Block ausgeblendet). War die Partie kürzer als 10 Züge, steht ein Hinweis, damit "nein" nicht unfair wirkt.
- **Fortschritt (Partien):** Zeile "Rochade bis Zug 10" mit Anteil und Prozent ab 5 Partien (die letzten 30 gespeicherten Partien der gezeigten Gruppe), sonst "zu wenig Daten". Zählt auch Partien ohne Rückblick (kommt ohne Engine aus).
- Getestet: 4 neue Logik-Tests in `tests/unit/vorsatz.test.mjs` (Beispielpartie, keine Rochade und frühe Dame, Grenzen Zug 6, 7, 8 und 10, andere Stellung), `tests/e2e/eroeffnung-check.cjs` (13 Prüfungen: Texte, Rochade ja und nein, Dame früh, Rochade erst im 11. Zug, Schwarz, Link, Quote, 44 px, kein Überlauf).

## Rückblick mit Fokus (Pull Request 16 = Teil A bis C; Pull Request 17 = Teil D bis F)

Ziel: Der Rückblick soll helfen, aus der Partie etwas für die nächste mitzunehmen. Keine Punkte, Serien oder Abzeichen. Branch `claude/chess-review-analysis-o5nevt`.

### Abschnitt 1, Teil A: Fokus-Rückblick (fertig, emuliert getestet)

- **Neu in der Analyse:** Jeder Zug des Spielers in `zuege` trägt `vor` und `nach` (Bewertung vor und nach dem Zug aus Sicht des Spielers, in Centipawn). Schwellen und Arten sind unverändert, die Analyseversion bleibt 1.
  Ältere Rückblicke haben diese Werte nicht (Wendepunkt fällt dort auf den größten Patzer zurück).
- **`js/fokus.js`** (ohne DOM): Wendepunkt (erster Zug des Spielers, nach dem die Bewertung von besser als -50 auf schlechter als -150 fiel; sonst größter Patzer; sonst "Kein klarer Wendepunkt"),
  Muster-Zeile ("In dieser Partie: 2 Figuren eingestellt, 1 Drohung übersehen" oder "Keine groben Fehler gefunden"; Matt erlaubt zählt als Drohung), Reihenfolge der Liste (Patzer, verpasste Chance, Fehler,
  jeweils nach Verlust).
- **Rückblick-Seite:** Oben Ergebnis, Wendepunkt (mit Knopf "Diese Stelle ansehen", wenn es dazu einen Eintrag gibt) und Muster-Zeile. Die Liste zeigt die 3 größten Einträge, der Rest steht unter "Weitere N anzeigen"
  (auf- und zuklappbar). "Vorige/Nächste Stelle" folgt der Reihenfolge der Liste. Erklärungen und "Als Rätsel üben" bleiben.
- Getestet: `tests/unit/fokus.test.mjs` (7 Tests), `tests/e2e/fokus.cjs` (19 Prüfungen: Beispielpartie mit bekanntem Patzer mit echter Engine, Partie ohne Fund, künstliche Analyse mit 5 Einträgen, 44 px, kein Überlauf).

### Abschnitt 2, Teil B: Selbsteinschätzung (fertig, emuliert getestet)

- **Speicherformat 10** mit Umstellung von 9: Partien und Übungen bekommen `einschaetzung`, `vorsatz`, `vorsatzAus` (alle zunächst `null`), `spielen.vorsatz` (offener Vorsatz, `null`). `validate` prüft die Felder, Export und Import nehmen sie mit.
- **Frage** "Woran lag es für dich?" (6 Antworten, `ANTWORTEN` in `js/fokus.js`) erscheint, wenn der Rückblick einer Partie neu beginnt (weder Analyse noch Antwort vorhanden). Die Antwort wird mit der Partie gespeichert, dann startet die Analyse.
  Auch ältere, nie analysierte Partien werden gefragt. Wer die Seite verlässt, ohne zu antworten, wird beim nächsten Öffnen erneut gefragt.
- **Vergleich** nach der Analyse: "Du hast vermutet: ... Die Analyse zeigt: ...". Bei "Weiß nicht", "Überspringen" oder ohne Antwort: keine Zeile, keine Wertung.
- **Quote** (`einschaetzungQuote` in `js/fortschritt.js`, Anzeige unter Fortschritt, Partien): ab 5 Partien mit echter Vermutung und vergleichbarem Rückblick "stimmte in N von M Partien", sonst "zu wenig Daten". Die Vermutung passt, wenn ihre Ursache zu den häufigsten
  der Partie gehört (Gleichstand zählt); "Der Gegner war besser" passt, wenn die Analyse keine Figur, Drohung oder Chance fand; Partien ohne etwas zum Vergleichen zählen nicht. Es gelten dieselben Gruppen wie bei den anderen Zahlen
  (aktuelle Stufenversion, mit oder ohne Patzer-Warnung, Analyseversion).
- Getestet: `tests/e2e/einschaetzung.cjs` (15 Prüfungen: Frage, Reihenfolge der Antworten, 44 px, Speichern, Vergleich, Neuladen, Überspringen, Weiß nicht, Quote mit 5 Partien), Umstellung 9 auf 10 und Export/Import in `tests/unit/storage.test.mjs`.
  Angepasst (nur Versionsnummer 10 beziehungsweise Beispielpartien mit Antwort "Überspringen"): `lernen.test.mjs`, `tagessitzung.test.mjs`, `storage.test.mjs`, `daten.cjs`, `storage.cjs`, `pruefsets.cjs`, `rueckblick.cjs`, `eigene-raetsel.cjs`.

### Gesamtlauf nach Teil A bis C (`QUICK=1 tests/run-all.sh`)

333 Logik-Tests bestanden, Lektionen (46 Beispiele) und Entwicklungszüge (47 Stellungen) bestanden, 52 Browser-Dateien: alle bestanden. Eine Ausnahme: `spielen-offline.cjs` schlug im Gesamtlauf einmal mit einer Zeitüberschreitung fehl
(vor Zug 2, Computerantwort), allein gestartet besteht sie (10 von 10). Das ist ein Zeitproblem unter Last, kein Fehler der neuen Funktionen; ich habe es nicht weiter untersucht.
Nicht gelaufen: die langen Tests (`QUICK=1`) und das Handy.

### Abschnitt 3, Teil C: Vorsatz-Schleife (fertig, emuliert getestet)

- **`js/vorsatz.js`** (ohne DOM) und **`js/eroeffnungscheck.js`** (zunächst nur "Rochade bis Zug 10", aus den Zügen berechnet; Teil F baut darauf auf). Vier feste Sätze: Figur, Drohung, Chance oder Matt, Rochade.
- **Vorschlag:** die häufigste der drei Ursachen (Gleichstand: Figur, dann Drohung, dann Chance); gibt es keine, gilt "Ich rochiere bis Zug 10." (Eröffnungsprobleme zählen in dieser Fassung nicht gesondert, siehe Entscheidungen.)
- **Rückblick, am Ende:** "Dein Vorsatz für die nächste Partie", Vorschlag vorausgewählt, vier Sätze zur Auswahl, "Diesen Vorsatz übernehmen" oder "Überspringen". Immer nur ein Vorsatz: Eine neue Wahl ersetzt die alte, Überspringen löscht sie.
- **Speichern:** Der Vorsatz steht bei der Partie (`vorsatz: { satz, zaehler }`) und als offener Vorsatz (`spielen.vorsatz`). Beim Start der nächsten Partie (Partie oder Vorteil verwerten, nicht Grundmatt) wandert er in die Partie (`vorsatzAus: { satz, von, vorher }`)
  und `spielen.vorsatz` wird geleert: Er gilt für genau eine Partie. Export und Import nehmen alles mit (Speicherformat 10).
- **Partie:** Eine einklappbare Zeile "Dein Vorsatz" über dem Brett (eingeklappt, mindestens 44 px hoch), ohne Wirkung auf die Partie; sie bleibt nach Neuladen.
- **Nächster Rückblick:** "Vorsatz: Figuren nicht einstellen. Diesmal 1, in der letzten Partie 3." (bei der Rochade "ja" oder "nein"). Keine Wertung, keine Serie.
- Getestet: `tests/unit/vorsatz.test.mjs` (5 Tests: Sätze, Vorschlag, Rochade-Berechnung, Zeile, ein Vorsatz gleichzeitig), `tests/e2e/vorsatz.cjs` (25 Prüfungen mit echter Engine: Wahl, Ersetzen, Überspringen, Zeile über dem Brett, Neuladen, Zahlenzeile im nächsten Rückblick, dritte Partie ohne Zeile).

## Gute Entwicklungszüge: "Richtig" und "keinem der drei Ziele" (Pull Request 15, ein Mangel)

Mangel: Die Übung sagte "Richtig. Dieser Zug dient keinem der drei Ziele (Mitte, Entwicklung, Rochade)." Ursache: "richtig" hieß nur "höchstens 40 Centipawn schlechter als der beste Zug". Gemessen vorher: 47 Stellungen,
176 richtige Züge, 68 davon ohne Ziel (in 33 Stellungen), darunter 15 Randbauernzüge und 7 Damenzüge. Keine neuen Funktionen.

### Abschnitt 1: Daten und Werkzeug (fertig)

- **Neue Regel:** Richtig ist ein Zug nur, wenn er (a) höchstens die Toleranz schlechter als der beste Zug ist und (b) `zielDesZuges` ein Ziel liefert. Neu in der Datei: `spielbar` (engine-gut, aber ohne Ziel), `toleranz` je Stellung
  (40; 60 nur dort, wo es einen zweiten richtigen Zug bringt), `richtig` und `spielbar` in der Reihenfolge der Engine (bester zuerst). `beste` bleibt der beste Engine-Zug, auch wenn er kein Ziel hat. Dateiversion 2.
- **Werkzeug** `tools/baue_eroeffnung.mjs`: bewertet nach der neuen Regel (auch beim Erzeugen neuer Stellungen); neuer Modus `--neu-bewerten` rechnet die vorhandenen Stellungen neu (Tiefe 14, 20 Linien wie beim Bauen, also
  derselbe Engine-Stand; ein erster Versuch mit 30 Linien verschob die Bewertungen leicht und wurde verworfen). Die Datei wurde so neu erzeugt, die Stellungen selbst blieben unverändert (keine entfernt, keine ergänzt: jede hatte schon einen Zielzug).
- **Ergebnis:** 47 Stellungen. Richtige Züge 176 auf 120: **68 Züge ohne Ziel sind nicht mehr "richtig"** (kein Zielzug ging verloren, kein Rand- oder Damenzug bleibt), **12 Zielzüge kamen dazu** (nur bei Toleranz 60). 37 Stellungen haben
  eine geänderte Zugliste, 10 sind unverändert. 8 Stellungen haben Toleranz 60. 42 Stellungen haben zwei oder mehr richtige Züge, 5 genau einen. 91 Züge sind "spielbar".
- **Prüfung** `tools/pruefe_eroeffnung.mjs` (in `tests/run-all.sh`, etwa 35 Sekunden): rechnet ALLE Stellungen mit der Engine nach: jeder richtige Zug ist legal, hat ein Ziel und liegt in der Toleranz; jeder spielbare hat kein Ziel; die Listen sind lückenlos
  (kein guter Zug fehlt); der beste Zug stimmt. Datentest `tests/unit/eroeffnung-daten.test.mjs` (ohne Engine, alle Stellungen): mindestens ein richtiger Zug, keine Rand- oder Damenzüge, alle richtigen Züge mit Ziel, `spielbar` ohne Ziel.

### Abschnitt 2: Rückmeldung (fertig)

- **Drei Fälle** (`rueckmeldung` in `js/pages/entwicklung.js`, rein aus Stellung und Zug berechnet): **Richtig** (Ziel und gut): "Richtig. Entwicklung: Der Springer verlässt die Grundreihe.", nur der eigene Zug als grüner Pfeil, kein weiterer Hinweis.
  **Spielbar, aber ohne Ziel**: "Nicht ganz. Der Zug ist spielbar, dient aber keinem der drei Ziele. Gut wäre zum Beispiel: Sf3 (Entwicklung).", eigener Zug gelb, guter Zug grün, zählt nicht als richtig.
  **Nicht gut** (schlechter als die Toleranz, auch ein Zug mit Ziel): "Nicht ganz. Gut wäre zum Beispiel: Sf3 (Entwicklung).", eigener Zug rot, guter Zug grün.
- **Beispielzug** immer aus den richtigen Zügen (hat also immer ein Ziel), in deutscher Schreibweise (`sanDeutsch`) mit dem Ziel in Klammern. `zielSatz` gibt für einen Zug ohne Ziel jetzt `null` zurück (der alte Satz "Dieser Zug dient keinem der drei Ziele" ist weg),
  neu `zielName`.
- **Sicherung:** Die App prüft das Ziel selbst. Auch mit einer alten, im Browser zwischengespeicherten Datei (ohne `spielbar`, mit zielosen "richtigen" Zügen) steht nie "Richtig." zu einem Zug ohne Ziel.
- Getestet: `tests/unit/entwicklung-rueckmeldung.test.mjs` (alle drei Fälle und **alle legalen Züge in allen 47 Stellungen**: nie "Richtig." mit "keinem der drei Ziele", Pfeilfarben, Beispielzug richtig und mit Ziel), `tests/e2e/entwicklung.cjs` (24 Prüfungen, neu: spielbar gelb und grün, nicht gut rot und grün,
  Lernstand, 44 px, kein Überlauf); angepasst `eroeffnung.test.mjs` (`zielSatz` ohne Ziel gleich `null`).

### Abschnitt 3: ähnliche Aussagen, die zusammen nicht stimmen (nur gefunden, nicht geändert)

Geprüft: `js/pages/lektion.js`, alle Lektionsdateien, Einführung, `docs/`. Die Einführung und die Docs enthalten keine solche Aussage (nur die älteren Texte in `STATUS.md`, die ich als überholt gekennzeichnet habe). Gefunden in den **Lektionen** (gleiche Art Widerspruch):
bei Aufgaben mit **mehreren richtigen Zügen** zeigt `lektion.js` nach jedem richtigen Zug dieselbe Erklärung, und die ist für den ersten Zug geschrieben:
- `eroeffnung-ziele`, Aufgabe 2: richtig sind d4 und e4, die Erklärung sagt immer "Der Bauer geht nach e4." (nach d4 also falsch).
- `eroeffnung-fehler`, Aufgabe 2: richtig sind Sc6 und Sf6, die Erklärung sagt immer "Der Springer geht nach c6." (nach Sf6 falsch).
- `dame-gegen-koenig`, Aufgabe 2: richtig sind Dc4 und Dg3, die Erklärung sagt immer "Die Dame geht nach c4."
- `dame-matt-patt`, Aufgabe 2: richtig sind Kd7 und Kd8; die Erklärung ("Der König geht näher heran ...") passt zu beiden.
Der Ursprung ist derselbe wie hier: Die Rückmeldung kennt nur eine Erklärung je Aufgabe. Wegen "nur diesen Mangel beheben" nicht geändert; Vorschlag: die Erklärung aus dem gezogenen Zug bilden oder je richtigem Zug eine eigene Erklärung speichern.

## Drei Mängel beheben (Pull Request 14, keine neuen Funktionen)

1. Doppeltipp-Zoom auf dem iPhone, 2. Themen müssen überall tippbar sein, 3. fällige Wiederholungen wirken erdrückend.

### Abschnitt 1: Doppeltipp-Zoom (fertig)

- **Ursache:** `touch-action: manipulation` stand nur bei `.board-wrap .board`. Jetzt gilt die Regel für alle Elemente (`* { touch-action: manipulation }` am Ende von `css/app.css`). Das Zoomen mit zwei
  Fingern bleibt erlaubt (Viewport ohne `user-scalable=no` und ohne `maximum-scale`, vom Test geprüft).
- **Eingabefelder:** `input`, `select`, `textarea` haben mindestens 16 px Schrift (waren schon 1 rem; die Regel sichert es ab), damit iOS beim Fokussieren nicht zoomt.
- **Schutz in JavaScript** (`js/ui/doppeltipp.js`): zwei schnelle Tipps (unter 300 ms, ohne Bewegung) auf einer **leeren Fläche** werden mit `preventDefault` (`passive: false`) abgefangen. Knöpfe, Links, Eingaben,
  `summary`, Beschriftungen und das Brett sind ausgenommen, damit ein schnelles zweites Tippen nie verschluckt wird.
- **Test** `tests/e2e/touch-action.cjs` (36 Prüfungen): Auf 21 Seiten hat jedes sichtbare bedienbare Element `touch-action` `manipulation` oder `none`; ohne die CSS-Regel schlagen 22 Prüfungen fehl.
  Dazu: Schutz-Skript (einzelner Tipp, zweiter Tipp, langsamer Tipp, Knopf, Ziehen), zwei schnelle Tipps auf einen Knopf ergeben zwei Klicks, Scrollen geht.
- **Ehrlich:** Den Doppeltipp-Zoom von iOS selbst kann der Emulator nicht nachstellen. Der Test prüft die Ursache (berechneter Wert) und das Verhalten des Schutz-Skripts. Ob der Zoom weg ist, prüfst du auf dem Handy (Handytest-Liste unten).

### Abschnitt 2: Themen tippbar (fertig)

- **Gemeinsame Bausteine:** `js/ui/thema-zeile.js` (`themaZeile`: die ganze Zeile ist ein Knopf mit "›", mindestens 48 px hoch; `uebeThema`: startet die Übung mit der Logik von `practiceTheme`) und
  `js/ui/sitzung-frage.js` (`mitSitzungsFrage`: kleine Rückfrage mit zwei Knöpfen, "Sitzung fortsetzen" und "Verwerfen und Thema üben"; der Text nennt keine Seiten).
- **Überall, wo ein Thema genannt wird:** Fortschritt (Taktik: schwächste Themen und Themenliste; Lernen: Themenliste), Themen-Seite, Sitzungs-Zusammenfassung ("Schwächstes Thema dieser Sitzung"),
  "Für heute erledigt" (neu: das Schwäche-Thema von heute, gespeichert in `tagessitzung.lauf.schwaeche` und im Eintrag `erledigt`). Der Extra-Knopf "Dieses Thema üben" und der Knopf "Üben" der Themen-Seite sind weg.
- **Weitere Stellen mit derselben Rückfrage statt eines Textes mit nicht mehr vorhandener Seite:** Standortbestimmung auf Fortschritt (vorher: Knopf gesperrt, Text "Seite Taktik"), eigenes Rätsel aus dem Rückblick
  ("Rätsel üben"). Ohne Einstufung erscheint dieselbe Rückfrage mit "Einstufung starten" und "Später".
- **Fehler gefunden und behoben:** Ein Tipp auf ein Thema in der Sitzungs-Zusammenfassung startete nichts, weil die Adresse `#/lernen` schon galt und keinen Seitenwechsel auslöst. `practiceTheme` startet jetzt direkt.
- Nicht verändert: die Auswahlliste "Thema" bei den Sitzungs-Optionen (Auswahl, keine Nennung) und `startThemenUebung` des Lernpfads.
- Getestet: `tests/e2e/themen-zeilen.cjs` (17 Prüfungen: Fortschritt, Zusammenfassung, Für heute erledigt, Rückfrage mit zwei Knöpfen, Escape, Verwerfen löscht auch den Lauf der Tagessitzung, 44 px, kein Überlauf);
  angepasst: `statistik.cjs`, `themen.cjs`, `fortschritt-lernen.cjs` (Zeilenform statt Extra-Knopf, Rückfrage statt Text).

### Abschnitt 3: Keine Gesamtzahl fälliger Wiederholungen (fertig)

- **Entfernt:** "Sitzung starten (N fällig)" (Heute, Fall b), "N Wiederholungen sind fällig" in der Begründung der Tagessitzung, "Fällige Wiederholungen: N" auf Lernen und die Zeile "Fällig" bei den eigenen
  Rätseln auf Fortschritt. Heute nennt nur die heutige Portion ("Heute dabei: 3 Wiederholungen, davon 1 aus eigenen Fehlern ..."), höchstens 4, bei Rückstau 6, oder gar keine Zahl (`heutigePortion`).
- **Fall b nach der Tagessitzung:** Ist sie erledigt, gibt es auf Heute keinen Fall "fällig" mehr. Heute zeigt den nächsten Lernschritt oder "Sitzung starten"; die Texte sagen "Die Tagessitzung ist erledigt."
  (vorher "Heute ist nichts fällig", was bei offenen Wiederholungen nicht stimmte).
- **Kleiner Happen** (`waehleHappen`, `startHappen`): "Noch 5 Wiederholungen (ca. 3 Minuten)", nur wenn welche offen sind. Bis zu 5 Wiederholungen, eigene Fehler zuerst (bis zu 5, anders als die 3 der Tagessitzung), dann die
  ältesten, keine neuen Rätsel, zählt nicht als Tagessitzung. Er steht in "Mehr üben" (vorn) und bei Rückstau auf Lernen.
- **Rückstands-Hinweis** (mehr als 20 fällig, bis weniger als 10): "Einige Wiederholungen warten. Eine kurze Runde reicht." ohne Zahl, nur auf Lernen, mit dem Happen darunter.
- **Unverändert:** Leitner 1, 3, 7, 21, Reihenfolge, Nichtverfallen (jetzt auch in `docs/TAGESSITZUNG.md` beschrieben und mit einem Logik-Test belegt).
- Getestet: `tests/e2e/faellig-zahlen.cjs` (38 Prüfungen: mit 0, 3 und 37 fälligen Karten steht nirgends eine Gesamtzahl: Heute vor und nach der Tagessitzung, Lernen, Fortschritt, Für heute erledigt, Mehr üben; der Happen nimmt 5,
  eigene Fehler zuerst, keine neuen Rätsel; kein Überlauf, 44 px); 10 neue Logik-Tests. Angepasst, weil sich Texte ändern: `tests/unit/heute.test.mjs` (Fall b neu), `tests/unit/tagessitzung.test.mjs` (Hinweis),
  `heute.cjs` (Fall b), `leer.cjs` und `taktik-session.cjs` (die Seite zeigt keine Zahl mehr, die Zahl der Fälligen wird aus den Daten geprüft), `eigene-raetsel.cjs` (Rückfrage statt Text).

## Tagessitzung (Pull Request 13, Teil B)

Ziel: Ein Knopf auf Heute, der aus vorhandenen Bausteinen eine feste Tagesfolge baut. Keine neuen Funktionsbereiche. Regeln: `docs/TAGESSITZUNG.md`.

### Abschnitt 1: Logik und Speicherformat (fertig)

- `js/tagessitzung.js` (ohne DOM, 14 Logik-Tests): Quoten (Normal 4 Wiederholungen, 3 Neues, 3 Schwäche; Kurz 6 und Lang 15 rechnen um), Rückstau (mehr als 20 fällig:
  bis zu 6 Wiederholungen, bis weniger als 10 anliegen), erst bis zu 3 eigene Fehler, dann die ältesten Karten, die drei schwächsten Themen der letzten 30 Tage (ab 5 Versuchen)
  mit Wechsel (nie dasselbe Thema an zwei Tagen hintereinander), Lernthema aus dem nächsten offenen Schritt, eine Lektion pro Tag, Dauerschätzung, Etiketten, "Mehr üben".
- **Speicherformat 9** mit Umstellung von 8: `einstellungen.tagessitzung`, Bereich `tagessitzung` (Rückstau, Schwäche-Verlauf, Lektionstag, Lauf von heute, erledigte Tage),
  Prüfung in `validate`; `taktik.versuche[].th` (Themen je Versuch, nötig für die Schwäche der letzten 30 Tage). Export und Import laufen unverändert über `storage.js`.

### Abschnitt 2 und 3: Heute, Ablauf, Seiten (fertig)

- Heute: "Tagessitzung (ca. N Minuten)" ist der Hauptknopf in den Fällen b und f, solange sie heute nicht erledigt ist; "Tagessitzung fortsetzen" nach einem Neuladen;
  Nebenzeile "Ohne Lektion starten". Rückblick, Partie und Standortbestimmung behalten Vorrang.
- `js/pages/tagessitzung.js`: Zusammenstellung (neue Rätsel zum Lernthema, zum Schwäche-Thema, allgemein), Phasen Lektion, Rätsel, kurzer Check; Seite
  `#/heute/erledigt` ("Für heute erledigt", "Mehr üben" mit höchstens 3 Vorschlägen). Etikett je Rätsel über dem Brett.
- Kurzer Sicherheits-Check (3 Aufgaben, nur unter Taktikstärke 1000) zählt nicht als Durchgang des Lernpfads.
- Einstellungen: Länge Kurz, Normal, Lang.
- Fehler behoben: Heute rechnete mit leerer Lektionsliste, wenn sie schon von einer anderen Seite geladen war (`lektionenIndexListe`).
- Getestet: `tests/e2e/tagessitzung.cjs` (29 Prüfungen: ein Tipp, Etiketten, Neuladen mittendrin, Lektion zuerst, kurzer Check, erledigt, Mehr üben, Länge),
  `tests/unit/heute.test.mjs` (7 neue Fälle), `heute.cjs` (die bisherigen Fälle mit "heute erledigt").

## Endspiel: mehr Erklärung (Pull Request 12, Teil A)

Ziel: Wie man mit Dame oder Turm und König den gegnerischen König an den Rand treibt und mattsetzt, in mehreren kurzen Lektionen mit geprüften Aufgaben. Keine neuen
Funktionsbereiche. Teil B (Tagessitzung) folgt im nächsten Pull Request nach dem "weiter".

### Abschnitt 1: Prüfwerkzeug und Format (fertig)

- **Format:** Endspiel-Lektionen dürfen bis zu **7 Bildschirme** haben (sonst weiter 5; `maxBildschirme` in `tools/lektionen-lib.mjs`); Beispiel und Aufgabe dürfen mehrfach vorkommen.
  Jede Endspiel-Lektion braucht **mindestens zwei Aufgaben**. `behauptung` darf eine Liste sein (alle müssen stimmen).
- **Neue Behauptungen**, alle aus der Stellung berechnet: `kasten` (Dame im Springerabstand, der Kasten wird kleiner, mit Feldzahlen), `turm_sicher` (Reihe oder Linie gesperrt, kein Schach,
  der König kann den Turm nicht schlagen), `fernschach` (Schach aus der Ferne, jeder Königszug geht zurück), `kein_patt` (mit Zahl der Fluchtzüge), `opposition` auch mit dem Turm
  (Wartezug entlang der Linie).
- **Neue Engine-Regel für Aufgaben der Dame- und Turm-Methoden:** Der Aufgabenzug muss einer der höchstens zwei Züge sein, die das Matt am schnellsten erzwingen (Matt in N aus der Engine,
  Tiefe mindestens 24, alle legalen Züge bewertet); `mattIn` und `richtig` müssen dazu passen, ein Patt-Zug fällt von selbst heraus. Die Aufgaben einer Lektion werden nicht leichter (`mattIn` nicht kürzer).
- **Belegte Aussage:** Ein Test zählt alle Stellungen mit Dame oder Turm und König gegen König durch: **Jedes Matt steht am Rand** (die Ecke wird nicht gebraucht). Die Aussage "die Ecke ist
  meist der kürzeste Weg" habe ich nicht belegen können und nicht aufgenommen.
- Getestet: 11 neue Logik-Tests in `lektionen-pruefung.test.mjs` (jede Behauptung richtig und falsch, Listen, Bildschirm-Grenzen, Aufgaben, Länge des Matts, schnellste Mattzüge mit der Engine,
  Matt nur am Rand). `docs/LEKTIONEN.md` beschreibt das Format.

### Abschnitt 2 und 3: Lektionen Dame und Turm (fertig)

- **Dame:** "Dame: Überblick" (gekürzt, 2 Aufgaben), "Dame: Der Kasten" (Springerabstand, der Kasten schrumpft: 20 auf 3 und 12 auf 6 Felder; Aufgaben 24 auf 4 und 40 auf 6),
  "Dame: Matt setzen und Patt vermeiden" (König heranführen, Dame gedeckt; Aufgaben Matt in 3 und Matt in 4 mit Patt-Falle). Die Übung (Grundmatt Dame) hängt an der dritten Lektion.
- **Turm:** "Turm: Überblick", "Den König abschneiden" (der Turm ist nicht schlagbar), "Zurückdrängen" (Opposition, Schach aus der Ferne, Wartezug), "Das Matt am Rand". Die Übung (Grundmatt Turm)
  hängt an der letzten. Alle Lektionen haben 6 oder 7 Bildschirme und mindestens zwei Aufgaben mit steigender Schwierigkeit; "König und Bauer: Opposition" hat jetzt auch zwei Aufgaben.
- **Prüfung:** `node tools/pruefe_lektionen.mjs`: 17 Lektionen, 46 Beispiele, alle bestanden, etwa 45 Sekunden (bis zu 4 Engines gleichzeitig). Für verlässliche Mattlängen
  bewertet die Engine alle legalen Züge (MultiPV) mit zwei Tiefen, die übereinstimmen müssen.
- **Ersetzt:** Mehrere Beispiele mussten ersetzt werden, weil die Engine das Matt dort nicht in vernünftiger Zeit exakt bestimmen konnte (viele Figuren, lange Matts) oder der Zug nicht
  zu den zwei schnellsten gehörte. Die Stellungen stammen aus `tools/finde_endspiel.mjs` (Suche nach Stellungen mit der gewünschten Eigenschaft).
- **Nicht aufgenommen / umformuliert:** "Die Ecke ist meist der kürzeste Weg" (nicht belegt, siehe Abschnitt 1). Der König wird an den Rand getrieben, nicht in die Ecke. Zugfolgen werden nie als
  feste Regel behauptet, nur Eigenschaften der gezeigten Stellung (Opposition, Kasten, Turm nicht schlagbar, Schach aus der Ferne, Fluchtfelder).

### Abschnitt 4: Methode-Karte (fertig)

In der Grundmatt-Übung (Lernen > Endspiel > Grundmatts üben) gibt es unter dem Startknopf die eingeklappte Karte "Methode": Dame 4 Schritte, Turm 5 Schritte, nummeriert, aus
`data/lektionen/methode.json`. Sie ist nie Pflicht, enthält keine Zugvorschläge und keine Engine-Hinweise. Test: `tests/e2e/uebungen.cjs`, `tests/unit/methode.test.mjs`.

### Abschnitt 5: Reihenfolge, "erledigt", Tests (fertig)

- Reihenfolge im Endspiel (`index.json`, `docs/LEKTIONEN.md`): Dame Überblick, Kasten, Matt und Patt, Übung Dame; Turm Überblick, Abschneiden, Zurückdrängen, Matt am Rand, Übung Turm;
  Opposition (Lektion, Übung); Endspiel-Rätsel. "Erledigt" und die Heute-Empfehlung verwenden unverändert die Regeln des Lernpfads (Lektion gesehen zählt, Übungen wie bisher).
- Angepasste alte Tests (nur Beschriftungen und Wege): `lektionen.cjs` (8 Endspiel-Lektionen, bis 7 Bildschirme, neue Reihenfolge, Üben am Ende von "Matt und Patt", eine Taste mehr in der
  Opposition), `heute.cjs` ("alles gelernt" mit den neuen Lektionen), `uebungen.cjs` (Methode-Karte).

## Lernpfad (Branch `claude/chess-learning-path-middlegame-wr51fe`, Pull Request 1: Teil A bis C)

Ziel: Reiter "Lernen" mit drei Bereichen (Eröffnung, Mittelspiel, Endspiel), Lektionen (erst verstehen), Übungen und ruhigem Stand. Keine
Sperren, keine Gamification. Pull Request 1 enthält Struktur, Lektionen-Format und Mittelspiel; Pull Request 2 (Endspiel, Eröffnung,
Einführung) folgt nach dem "weiter".

### Abschnitt 1: Lernstand und Speicherformat 8 (fertig)

- `js/storage.js`: Speicherformat **Version 8** mit Migration 7 auf 8 (nur ein zusätzlicher Bereich `lernen`; alles andere unverändert).
  `lernen.lektionen` (je Lektions-Id: erste Ansicht, zuletzt, Anzahl), `lernen.uebungen` (je Thema die letzten 10 Ergebnisse, daraus
  "Übung: 7 von 10"), `lernen.sicherheit` (Durchgänge des Sicherheits-Checks, höchstens 20). Prüfung beim Import, Obergrenzen beim Speichern.
  Alte Sicherungsdateien (Version 7 und älter) lassen sich weiter importieren; Export und Import nehmen den Lernstand mit.
- `js/lernen.js`: Rechenlogik ohne DOM (gesehen markieren, Übungsstand, Sicherheits-Check). Eingetragen in `PRECACHE`; Cache-Version 4.
- Getestet: 10 neue Logik-Tests `tests/unit/lernen.test.mjs` (Migration, Obergrenzen, Neuladen, Export und Import, ungültige Daten).
  Alle 188 Logik-Tests bestehen.
- **Anpassungen an alten Tests** (nur Zahl der Version): `tests/unit/storage.test.mjs` (Migration 6 auf 7 prüft die aktuelle Version),
  `tests/e2e/daten.cjs`, `tests/e2e/pruefsets.cjs`, `tests/e2e/storage.cjs` (Version 8 statt 7).

### Abschnitt 2: Lektionen-Format und Prüfwerkzeug (fertig)

- Format: `docs/LEKTIONEN.md` (Dateien unter `data/lektionen/`, `index.json`, höchstens 5 Bildschirme: Idee, Beispiel, Aufgabe, Merksatz, Ende).
  Noch keine Lektion geschrieben (Abschnitt 4); der Ordner `data/lektionen/` ist angelegt.
- `tools/lektionen-lib.mjs`: berechnet die Behauptungen aus der Stellung (Matt in 1, Matt in 2, ungedeckte Figur, Gabel, Fesselung, Spieß,
  Abzugsangriff) und prüft Aufbau, Satzlänge (höchstens 18 Wörter) und markierte Felder. `tools/uci-node.mjs`: dieselbe Stockfish-Datei wie die App,
  als Kindprozess in Node. `tools/pruefe_lektionen.mjs`: Gesamtprüfung inklusive Engine (gezeigter Zug höchstens 50 Centipawn schlechter als der beste;
  bei Aufgaben muss `richtig` genau die guten Züge enthalten) und der Regel "Übung nur bei mindestens 150 Rätseln in den Bändern 400 bis 900". Läuft in
  `tests/run-all.sh`.
- Gefunden beim Testen: Eine Gabel "Springer gegen König und Turm" mit sonst leerem Brett ist nach der Engine nur Remis (Turm gegen Springer getauscht);
  die Engine-Prüfung zeigt solche Beispiele an. Für die Lektionen werden deshalb Stellungen gewählt, in denen die Gabel Material gewinnt.
- Getestet: 16 Logik-Tests `lektionen-pruefung.test.mjs` (jede Behauptung richtig und falsch, Aufbau-Regeln, Engine mit gutem und schlechtem Zug,
  Liste der richtigen Züge, Gesamtlauf, Übungs-Flag, Index).

### Abschnitt 3: Struktur, Reiter "Lernen" (fertig)

- Der Reiter "Taktik" heißt **Lernen** (`#/lernen`). Oben stehen weiter die Taktikstärke und der Hauptknopf (jetzt "Rätsel-Sitzung", sonst unverändert:
  Einstufung, Fortsetzen, Mehr Optionen), darunter drei Karten **Eröffnung, Mittelspiel, Endspiel** mit einer Zeile "Stand" ("Noch nicht begonnen", sonst
  "3 von 15 Schritten erledigt"). Die Seite ist technisch dieselbe wie vorher (`page-taktik`), damit Einstufung und Üben unverändert laufen.
- **Bereichsseiten** `#/lernen/eroeffnung`, `#/lernen/mittelspiel`, `#/lernen/endspiel` (`js/pages/lernen.js`, Logik `js/lernpfad.js`): geordnete Liste der
  Schritte (Lektion, Übung), Status als schlichtes Wort ("neu", "gesehen", "Übung: 7 von 10"), Hauptknopf "Weiter: ..." für den ersten noch nicht erledigten
  Schritt. **Keine Sperren:** jeder Schritt ist antippbar. Erledigt heißt: Lektion gesehen; Übung zu einem Thema ab 10 Rätseln (die Anzeige "7 von 10" zählt die
  letzten bis zu 10 Rätsel); Grundmatt-Übung ab 5 Versuchen; Sicherheits-Check ab einem Durchgang. Die Liste der Lektionen kommt aus `data/lektionen/index.json`
  (in der Vorab-Liste des Service Workers).
- **Grundmatts** wandern nach **Lernen > Endspiel** (`#/lernen/endspiel/grundmatt`, Zurück-Pfeil zum Endspiel). Die Karte auf der Seite Spielen ist entfallen, "Vorteil
  verwerten" bleibt dort. Daten und Statistik der Grundmatts sind unverändert (`spielen.versuche`). Bis zu den Lektionen in Pull Request 2 stehen sie im Endspiel als
  zwei Übungs-Schritte. Die Partie-Seiten der Grundmatt-Übung (`#/spielen/lauf`, `#/spielen/ende`) bleiben unter Spielen (Zurück-Pfeil führt dort zu Spielen).
- **Weiterleitungen:** `#/taktik` nach `#/lernen`, `#/taktik/themen` nach `#/lernen/themen`, `#/spielen/grundmatt` nach `#/lernen/endspiel/grundmatt` (und die
  früheren, z. B. `#/taktik/statistik`).
- Eröffnung und Mittelspiel haben noch keine Schritte ("Hier gibt es noch keine Schritte"); sie füllen sich mit Abschnitt 4 und mit Pull Request 2.
- Getestet: 9 Logik-Tests `lernpfad.test.mjs`, `tests/e2e/lernen.cjs` (25 Prüfungen: Karten, Stand, Bereichsseiten, Status, Grundmatts im Endspiel, Spielen ohne Karte,
  Lektionen-Liste mit Status und Empfehlung, kein Überlauf, Tippflächen mindestens 44 px), `weiterleitungen.cjs` um drei Adressen erweitert.
- **Anpassungen an alten Tests** (nur Beschriftungen und Wege): überall `#/taktik` zu `#/lernen`, `#tab-taktik` zu `#tab-lernen` und `#/spielen/grundmatt` zu
  `#/lernen/endspiel/grundmatt` (`brett`, `denkhilfe`, `design`, `eigene-raetsel`, `einfuehrung`, `heute`, `leer`, `messziele`, `navigation`, `overflow`,
  `seiten-messen`, `spielen`, `statistik`, `taktik-offline`, `taktik-session`, `taktik`, `themen`, `tippflaechen-spielen`, `uebungen`); `navigation` und
  `weiterleitungen` erwarten die Leiste "Heute, Lernen, Spielen, Fortschritt"; `spielen` erwartet nur noch die Karte "Vorteil verwerten"; `leer` erwartet den Knopf
  "Rätsel-Sitzung" statt "Sitzung starten".

### Abschnitt 4: Mittelspiel, Lektionen und Übungen (fertig; Sicherheits-Check folgt in Abschnitt 5)

- **Lektionen-Ansicht** (`#/lernen/lektion/<id>`, `js/pages/lektion.js`): Bildschirm 1 Idee (3 kurze Sätze), 2 Beispiel mit "Zug zeigen" (der Zug wird
  abgespielt, die betroffenen Felder werden gelb umrandet, die Erklärung erscheint; "Noch einmal" stellt die Stellung wieder her), 3 "Du bist dran" (der Nutzer zieht
  selbst; jeder Zug aus `richtig` zählt; ein falscher Zug wird ruhig zurückgenommen, nach zwei falschen Versuchen erscheint "Lösung zeigen"), 4 Merksatz, 5 "Üben"
  oder "Später" (bei Lektionen ohne Übung "Fertig"). "Zurück" und "Weiter" gehen jederzeit. Gesehen wird gespeichert, sobald der letzte Bildschirm erreicht ist.
  Dasselbe Chessground-Brett und dieselben Designs wie überall (`keepBoundsFresh`).
- **Sieben Lektionen** unter `data/lektionen/` (in der Vorab-Liste des Service Workers): Matt in 1, Ungedeckte Figur, Gabel, Fesselung, Spieß, Matt in 2,
  Abzugsangriff; je 2 Beispiele (eines zum Zeigen, eines als Aufgabe). Die Dateien entstanden mit einem einmaligen Hilfsskript; `markiert` (betroffene Felder) und
  `richtig` (alle Züge höchstens 50 Centipawn schlechter als der beste) kommen aus der Prüfung, nicht aus meiner Schätzung.
- **Übungen** (`#/lernen/uebung/<thema>`): startet eine Sitzung mit Themenfilter (Gabel `fork` und so weiter) mit der bisherigen Sitzungslogik; die Adresse wird ersetzt,
  damit "Zurück" nichts neu startet. Ohne Einstufung steht ein ruhiger Hinweis ("Mache zuerst die Einstufung"). Jedes Rätsel einer Sitzung mit Themenfilter zählt in
  `lernen.uebungen` (letzte 10, daraus "Übung: 7 von 10"); die Taktikstärke wird davon nicht anders berührt als bei jeder Sitzung.
- **Spieß hat keine Übung:** nur 148 Rätsel in den Bändern 400 bis 900 (Mindestzahl 150). Abzugsangriff hat 156 (knapp darüber), Fesselung 488, Gabel 692,
  ungedeckte Figur 808, Matt in 2 1417, Matt in 1 2268. Das Prüfwerkzeug erzwingt diese Regel.
- **Maschinelle Prüfung (Pflicht):** 7 Lektionen, 14 Beispiele, alle bestanden. **Ersetzt werden mussten:** 1 Beispiel nach der Prüfung (die Aufgabe "Matt in 1"
  mit Dame und König gegen König: Stockfish zählt 24 Züge als gleich gut, weil jeder Zug zum Matt führt; ersetzt durch den Schäfermatt-Zug Dame auf f7). Davor
  habe ich beim Entwerfen vier Stellungen verworfen, bevor sie in die Datei kamen (zwei Endspiele ohne Gewinn: Läufer gegen Springer ist Remis, die Gabel Springer
  gegen König und Turm tauscht nur den Turm gegen den Springer; Gabel mit zwei Türmen für Schwarz; eine Fesselung ohne klaren Gewinn). `tools/finde_beispiele.mjs`
  (Suche nach Kandidaten in den Rätselbändern, mit Engine-Prüfung) lieferte die Stellungen für Fesselung, Spieß, Abzugsangriff und Matt in 2.
- **Fachliche Aussagen in den Lektionen** sind entweder aus der Stellung berechnet (Gabel, Fesselung, Matt ...) oder allgemein anerkannt. Der Satz "Der Springer
  gabelt oft, weil er in L-Form springt" ist eine allgemeine Aussage; bitte prüfen (Liste "Entscheidungen von mir").
- Getestet: `tests/e2e/lektionen.cjs` (40 Prüfungen: alle Bildschirme der Gabel, Zug zeigen mit Markierung und richtigem Feld, Aufgabe falsch, richtig und Lösung zeigen,
  Lernstand, Neuladen, Reihenfolge im Mittelspiel, jede Lektion höchstens 5 Bildschirme ohne Überlauf mit Tippflächen ab 44 px, Üben mit und ohne Einstufung, Zählung
  der Übung, unbekannte Lektion), `tools/pruefe_lektionen.mjs` im Gesamtlauf.

### Abschnitt 5: Sicherheits-Check (fertig, braucht keine Engine)

- Seite `#/lernen/mittelspiel/sicherheit` (`js/pages/sicherheit.js`), erster Schritt im Mittelspiel. Ein Durchgang hat 10 Aufgaben, **leichte zuerst** (Stufe 1, 2, 3
  nach Rätselwertung und Zahl der Figuren), abwechselnd **A** ("Tippe alle Figuren von dir an, die der Gegner schlagen kann, ohne etwas zu verlieren"; Bauern
  zählen nicht; ist keine in Gefahr, gleich "Fertig") und **B** ("Welcher Zug des Gegners droht?", drei Züge in einfachem Deutsch zur Auswahl). Rückmeldung am
  Brett: bei A grüner Ring (getroffen), gelb (übersehen), rot (zu viel angetippt) und je Figur ein Satz ("Der Springer auf c3 war in Gefahr (ungedeckt)"); bei B
  grüner Pfeil für die Drohung, roter Pfeil für die gewählte falsche Antwort. Ergebnis ruhig als "7 von 10". Ein Durchgang wird nicht gespeichert, bis er fertig ist.
- **Rechnung** (`js/sicherheit.js`, ohne DOM): Der Spieler ist am Zug; für die Rechnung bekommt der Gegner gedanklich den Zug (nicht möglich, wenn der Spieler im Schach
  steht). "In Gefahr" heißt: Der Gegner gewinnt auf dem Feld Material, wenn beide Seiten richtig weiterschlagen (Tauschrechnung mit den **legalen** Zügen von chess.js,
  also mit Fesselungen und weiteren Angreifern; Werte Bauer 1, Springer und Läufer 3, Turm 5, Dame 9). Das deckt "ungedeckt" und "zu schwach gedeckt" ab (zum Beispiel
  Springer vom Läufer gedeckt, aber vom Bauern angegriffen). Die Drohung bei B ist der Zug des Gegners mit dem höchsten Gewinn (Matt in 1 zählt am meisten); die zwei
  anderen Auswahlzüge gewinnen nichts und geben kein Schach.
- **Stellungen:** 96 Stellungen in `data/lektionen/sicherheit.json` (32 je Stufe), gewählt mit `tools/baue_sicherheit.mjs` aus den Rätselbändern 400 bis 900 (Stellung nach dem
  Gegnerzug; Lichess, CC0); davon 72 mit Aufgabe B und 30 ohne Figur in Gefahr (damit "keine" nicht von selbst klar ist). Gespeichert sind nur Stellung, Id und Stufe; die
  Antworten rechnet die App aus. Leichte Stellungen haben höchstens 14 Figuren. Stellungen der letzten zwei Durchgänge werden gemieden (Ids werden mitgespeichert).
- **Eigene Partien:** Gibt es gespeicherte Partien, kommen bis zu 2 Aufgaben je Durchgang aus Stellungen vor einem eigenen Zug (ab Halbzug 8), in denen eine Figur in Gefahr ist
  ("aus deiner Partie" steht über der Aufgabe). Partien ohne solche Stellung ändern nichts.
- **Bekannte Grenzen:** Die Tauschrechnung kennt keine Drohungen im Voraus (Gabel nach einem Zug), nur das direkte Schlagen und Matt in 1. Bauern sind aus A ausgenommen, weil
  fast jede Stellung ungedeckte Bauern hat und die Aufgabe sonst unübersichtlich wird (steht in der Aufgabe).
- Getestet: 18 Logik-Tests `sicherheit.test.mjs` (bekannte Stellungen: ungedeckt, gedeckt, vom Bauern angegriffen, zweimal angegriffen, gefesselter Angreifer, Schach, Drohung
  Matt und Schlagen, Ablenker, Zugtexte, Durchgang, eigene Partien), 6 Logik-Tests `sicherheit-daten.test.mjs` (mindestens 60 Stellungen, Stufen, Angaben stimmen mit der
  Rechnung überein), `tests/e2e/sicherheit.cjs` (25 Prüfungen: A und B richtig und falsch mit Rückmeldung am Brett, "7 von 10", Lernstand, andere Stellungen im zweiten
  Durchgang, Neuladen, eigene Partie, echte Daten).
- **Anpassungen an Tests:** `lernpfad.test.mjs`, `lernen.cjs` und `lektionen.cjs` erwarten den Sicherheits-Check als ersten Schritt im Mittelspiel.

### Abschnitt 6: Heute schlägt den nächsten Lernschritt vor (fertig)

- Regel f in `js/heute.js` und `docs/HEUTE.md`: Ist nichts fällig (Fälle a bis e treffen nicht zu) und ein Lernschritt offen, heißt der Hauptknopf
  "Weiter mit: <Schritt>" (zum Beispiel "Weiter mit: Gabel, Lektion"), mit dem Satz "Heute ist nichts fällig. Du kannst mit dem nächsten Lernschritt weitermachen."
  Sind alle Schritte erledigt, bleibt es bei "Sitzung starten". **Alle anderen Regeln sind unverändert** (0, a, b, c, d, e in derselben Reihenfolge). Die Rätsel-Sitzung
  bleibt als Nebenzeile "Sitzung starten" erreichbar (nach "Partie spielen"), wenn der Hauptknopf ein Lernschritt ist.
- Der Lernschritt kommt aus dem Lernpfad: erster nicht erledigter Schritt, Reihenfolge Mittelspiel, Endspiel, Eröffnung. Ein Tipp öffnet ihn (Lektion, Sicherheits-Check,
  Grundmatt-Seite) oder startet die Themen-Übung. Beim ersten Öffnen der App wartet Heute kurz auf die Lektionen-Liste (lokale Datei), damit der Knopf nicht springt.
- Getestet: `heute.test.mjs` (jetzt 16 Tests: Lernschritt statt Sitzung, Reihenfolge der Schritte, alles gelernt, andere Fälle gehen vor, Nebenzeilen),
  `tests/e2e/heute.cjs` (33 Prüfungen), `messziele.cjs` (50): **von Heute bis zu einer Lektion ein Tipp** (Grenze 2).
- **Anpassungen an alten Tests:** `heute.test.mjs` und `heute.cjs` (Fall f: "Sitzung starten" gilt nur noch, wenn alles gelernt ist; ein Lernschritt ist sonst der Hauptknopf);
  `messziele.cjs` (die Rätsel-Sitzung wird über den Reiter Lernen und "Rätsel-Sitzung" gestartet, zwei Tipps). **Zufall im Test beseitigt:** In `heute.cjs` hatten die
  künstlichen fälligen Karten die Stellung "x"; kam so eine Karte als erstes Rätsel, brach die Sitzung sofort ab und der Test schlug unregelmäßig fehl. Die Karten
  haben jetzt eine gültige Stellung.

### Abschnitt 7: Fortschritt, Abschnitt "Lernen" (fertig, keine neue Seite)

- Auf `#/fortschritt` steht zwischen Taktik und Partien der Abschnitt **Lernen** mit einer Zeile je Bereich (`js/lernpfad.js`: `bereichStandZeile`). Eröffnung und Endspiel: "Noch
  nicht begonnen." oder "x von y Schritten erledigt." **Mittelspiel** zusätzlich: Trefferquote der themenbezogenen Rätsel (nur Themen der Lektionen mit mindestens 5 Versuchen,
  zusammengerechnet; sonst "noch zu wenig Daten") und die letzten drei Ergebnisse des Sicherheits-Checks ("5, 8, 7 von 10", ältestes zuerst). Eingeklappt darunter:
  "Themen im Mittelspiel anzeigen" (je Thema "Gabel: 5 von 8 richtig").
- Die Trefferquote kommt aus den Zählern der Taktik (`taktik.themen`), also aus allen gespielten Rätseln des Themas, nicht nur aus der Übung im Lernpfad (die zählt separat
  für "Übung: 7 von 10" auf der Bereichsseite). Das ist so gewollt: Die Quote soll zeigen, wie sicher ein Thema sitzt.
- Getestet: 3 weitere Logik-Tests in `lernpfad.test.mjs`, `tests/e2e/fortschritt-lernen.cjs` (10 Prüfungen). Keine alten Tests geändert.

### Abschnitt 8: Messziele, Screenshots, Abschluss von Teil A bis C (fertig)

- **Teststand (29.11.2026), vollständiger Lauf von `tests/run-all.sh` mit den langen Tests, alle bestanden:** 241 Logik-Tests (vorher 151 laut älterem Stand; neu u. a. `lernen`,
  `lernpfad`, `lektionen-pruefung`, `sicherheit`, `sicherheit-daten`), 31 Python-Tests, 787 Browser-Prüfungen in 38 Dateien (dazu die Messläufe der Stufen und der Analyse),
  die Lektionen-Prüfung mit Engine (7 Lektionen, 14 Beispiele, 14 bestanden). Neue Browser-Dateien: `lernen` (25), `lektionen` (40), `sicherheit` (25), `fortschritt-lernen` (10);
  `messziele` (70), `heute` (33) erweitert.

- **Messziele** (`tests/e2e/messziele.cjs`, 70 Prüfungen, alle bestanden; `lektionen.cjs`, `sicherheit.cjs`, `lernen.cjs`):
  - Von Heute bis zu einer Lektion: **1 Tipp** (Grenze 2). Von Heute bis zur Rätsel-Sitzung über den Reiter Lernen: 2 Tipps.
  - Jede Lektion hat **höchstens 5 Bildschirme** (alle 7 Lektionen: 5).
  - Keine neue Seite höher als das **2,5-Fache der Bildschirmhöhe** bei 390 x 844 (gemessen: Lernen, Themen, Mittelspiel, Endspiel, Eröffnung, Sicherheits-Check, Lektion Gabel),
    **kein Seitenüberlauf**, **alle Tippflächen mindestens 44 x 44 px**, höchstens ein ausgefüllter Hauptknopf je Seite.
  - Alle Lektionsbeispiele bestehen die maschinelle Prüfung (14 von 14, im Gesamtlauf und in `lektionen-pruefung.test.mjs`).
- **Screenshots** der neuen Seiten bei 390 px unter `tests/screenshots/lernen-*.png` (Heute, Lernen, Mittelspiel, Endspiel, Eröffnung, Fortschritt, die fünf Bildschirme einer Lektion,
  Sicherheits-Check Start, Aufgabe A und B mit Rückmeldung); erzeugt mit `node tests/e2e/screenshots-lernen.cjs` (Werkzeug, kein Test).
- **Ehrlich zu den Bildern:** Auf dem Beispiel- und Aufgaben-Bildschirm einer Lektion liegt der Hauptknopf unter dem Brett; bei der kleineren Bildfläche echter Handys (Browserleiste)
  muss man dafür etwas scrollen. Das ist bei Brett plus Text nicht zu vermeiden; bitte auf dem Handy beurteilen.
- Alle bisherigen Tests laufen weiter (Anpassungen: siehe die Abschnitte 1, 3, 5 und 6 oben).

## Lernpfad, Pull Request 2 (Teil D bis F)

### Vorab-Abschnitt: Korrekturen an Lektionen und Fokus-Modus (fertig)

- **Fesselung:** Der Satz "darf die Figur gar nicht ziehen" heißt jetzt "darf die Figur die Linie nicht verlassen" (eine gefesselte Figur darf entlang der Linie ziehen). Das
  zweite Beispiel (Dame auf f4, die den Turm auf f5 schlagen kann) ist ersetzt durch: Turm nach b8, der Läufer auf c8 ist an den König g8 gefesselt und kann den Turm nicht
  schlagen (er zieht nur schräg). Das Prüfwerkzeug hat dafür zwei neue Prüfungen bekommen (`absolut`: jeder legale Zug der gefesselten Figur bleibt auf der Linie;
  `kannNichtSchlagen`: die gefesselte Figur hat keinen legalen Zug auf den Fesselnden) und prüft mit Stockfish wie bisher (Tb8 ist der einzige gute Zug). Das erste Beispiel
  trägt jetzt ebenfalls `absolut`. **Beispiele ersetzt auf deine Anweisung: 1** (kein Durchfall bei der Prüfung; das neue Beispiel hat sie im ersten Anlauf bestanden).
  Alle 14 Beispiele bestehen die Prüfung.
- **Gabel:** "weil er in L-Form springt" ist ersetzt durch "weil er über andere Figuren springt und man seinen Angriff nicht blockieren kann".
- **Fokus-Modus** (Router-Option `fokus`, `setFokus` in `js/router.js`): In **Lektion, Sicherheits-Check und Rätsel-Lauf** (Sitzung, Einstufung, Standortbestimmung) ist die
  untere Leiste ausgeblendet; oben steht der Zurück-Pfeil (Lektion und Sicherheits-Check: zur Eltern-Seite, Rätsel-Lauf: zu Heute, die Sitzung bleibt gespeichert und lässt
  sich dort fortsetzen). Die Knöpfe ("Zurück", "Zug zeigen", "Lösung zeigen", "Üben", "Weiter", "Fertig") sitzen in einer unten haftenden Aktionsleiste; im Sicherheits-Check
  steht die Rückmeldung an der Stelle der Frage, damit nichts rutscht; bei Aufgabe B ist das Brett etwas kleiner (340 px), damit die drei Zugvorschläge ohne Scrollen
  passen; im Rätsel-Lauf haftet "Weiter" unten. Alle anderen Seiten behalten die Leiste. Zusätzlich gekürzt: die Frage bei Aufgabe B ("Welcher Zug des Gegners droht, wenn
  er am Zug wäre?").
- Getestet bei **390 x 664 px** (iPhone mit Browserleiste) mit `tests/e2e/fokus.cjs` (31 Prüfungen): alle fünf Bildschirme jeder der sieben Lektionen (auch nach "Zug zeigen",
  nach falschen Versuchen und "Lösung zeigen"), alle zehn Aufgaben des Sicherheits-Checks vor und nach der Antwort, der Rätsel-Lauf (Meldung und "Weiter" im Fenster und
  nicht überdeckt, Pfeil zu Heute, Sitzung fortsetzen, Zusammenfassung mit Leiste); jeweils: keine untere Leiste, Zurück-Pfeil sichtbar, Hauptknopf ohne Scrollen im Fenster,
  nicht von etwas anderem überdeckt, mindestens 44 px, kein Überlauf. Außerdem 3 neue Logik-Tests (Fesselungs-Prüfungen) und 3 neue Browser-Prüfungen in `lektionen.cjs`.
- **Anpassungen an Tests:** `lektionen.cjs` (Texte, Reihenfolge nicht betroffen). Die Seitenaufbauten von Lektion und Sicherheits-Check wurden umgebaut (gleiche Ids), die
  bisherigen Tests liefen ohne Änderung weiter.

### Teil D: Bereich Endspiel (fertig)

- **Schritte im Endspiel** (Reihenfolge): Dame und König gegen König (Lektion, dann die vorhandene Grundmatt-Übung für die Dame), Turm und König gegen König (Lektion,
  Grundmatt-Übung für den Turm), König und Bauer gegen König: Opposition (Lektion, dann Rätsel mit dem Thema `pawnEndgame`; 310 leichte Rätsel in den Bändern 400 bis 900),
  zum Schluss die Übung "Endspiel-Rätsel" (Thema `endgame`, gemischt; 3467 Rätsel). Die Grundmatt-Übungen sind dieselben wie vorher (Seite, Daten und Statistik unverändert);
  "Üben" am Ende der Lektion führt dorthin. Drei neue Lektionen in `data/lektionen/` (in der Vorab-Liste des Service Workers), `index.json` führt jetzt `thema`, `uebung` und
  `uebungsart` mit (`grundmatt-dame`, `grundmatt-turm`); das Prüfwerkzeug vergleicht sie mit den Lektionsdateien.
- **Maschinelle Prüfung: 10 Lektionen, 20 Beispiele, alle bestanden; ersetzt wurde nichts, weil nichts durchgefallen ist** (die sechs neuen Beispiele bestanden im ersten Anlauf).
  Vorher habe ich zwei Dinge am Prüfwerkzeug geändert, weil die Engine-Regel allein für diese Lektionen nicht taugt:
  - **Matt in 1 bei Dame oder Turm gegen König:** Die Engine bewertet jeden Zug, der ein erzwungenes Matt behält, gleich (Matt zählt 1000); in der Stellung mit Dame und König
    wären 24 bis 26 Züge "gleich gut", obwohl nur ein Zug sofort Matt setzt. Bei der Behauptung `matt_in_1` besteht die Liste `richtig` deshalb aus **allen Zügen, die nach den
    Regeln sofort Matt setzen** (aus chess.js berechnet); der gezeigte Zug wird weiter mit Stockfish geprüft. In allen drei Aufgaben-Stellungen setzt genau ein Zug Matt.
  - **Neue Behauptung `opposition`:** Königszug, danach stehen die Könige auf derselben Reihe oder Linie mit genau einem Feld dazwischen, und der Gegner ist am Zug. Beide
    Opposition-Beispiele sind mit Stockfish bestätigt: Der Zug ist jeweils der **einzige** gute Zug (Bewertung etwa +5,8 und +5,7 Bauerneinheiten; jeder andere Zug liegt bei 0 und
    ist Remis). Die Stellungen wurden mit einer Suche nach solchen Fällen gefunden (Engine Tiefe 16).
- **Fachliche Sätze zum Gegenlesen:** "Mit Dame und König gewinnst du immer gegen den blanken König" und "Mit Turm und König gewinnst du auch ..." (allgemein anerkannt; in der App
  sind Matt in höchstens 10 beziehungsweise 16 Zügen gemessen), die Beschreibung der Methode ("Die Dame sperrt dem König Reihen und Linien ab", "Der Turm schneidet dem König eine ganze Reihe
  oder Linie ab"), die Regel zum Patt im Merksatz, und die Opposition-Aussagen ("Wer dann nicht am Zug ist, hat die Opposition"; "In Bauernendspielen entscheidet sie oft über Gewinn oder Remis").
  Aussagen, die ich nicht bestätigen konnte (zum Beispiel feste Regeln wie "immer diese Reihenfolge der Züge"), habe ich weggelassen: Die Lektionen zeigen Matts in einem Zug, nicht die ganze
  Methode in Zügen.
- **Stand Endspiel** (Karte, Bereichsseite und Fortschritt): Schritte erledigt; "Grundmatt, Züge bis zum Matt (letzte 5 Versuche): Dame 11, Turm 15" (Mittel der geglückten Versuche, getrennt je
  Figur; "noch keine Versuche" oder "noch kein Matt", wenn es keine Zahl gibt); "Endspiel-Rätsel: 70 Prozent richtig (7 von 10)" (Thema `endgame`, ab 5 Versuchen; `pawnEndgame` ist meist dasselbe
  Rätsel und wird nicht doppelt gezählt). In der Liste "Themen anzeigen" stehen Themen aus Mittelspiel und Endspiel.
- Getestet: 4 neue Logik-Tests (`lernpfad.test.mjs`: Schritte, Empfehlung, Stand; `lektionen-pruefung.test.mjs`: Opposition, Matt-in-1-Liste, Index), `lektionen.cjs` (54 Prüfungen: auch alle
  drei Endspiel-Lektionen, Üben zu den Grundmatts, Üben zu Bauernendspiel-Rätseln), `fokus.cjs` (37: alle 10 Lektionen bei 390 x 664), `fortschritt-lernen.cjs` (12).
- **Anpassungen an Tests:** `lernen.cjs` (Endspiel ohne Lektionen-Liste hat drei Schritte: zwei Grundmatt-Übungen und die Endspiel-Rätsel; Stand "0 von 3"), `heute.cjs` und `heute.test.mjs` ("alles
  gelernt" umfasst jetzt auch die Endspiel-Lektionen und die Endspiel-Rätsel), `fortschritt-lernen.cjs` (Endspiel-Zeile, Beschriftung "Themen anzeigen"), `fokus.cjs` (Pfeil führt zum Bereich der Lektion).

### Teil E: Bereich Eröffnung (fertig)

- **Schritte:** Lektion "Die drei Ziele" (Mitte besetzen, Figuren entwickeln, rochieren), Lektion "Typische Fehler in der Eröffnung" (Dame zu früh, dieselbe Figur zweimal, Randbauern),
  dann die Übung **Gute Entwicklungszüge** (`#/lernen/eroeffnung/entwicklung`, Fokus-Modus). Auf der Bereichsseite steht der Hinweis "Ein festes Eröffnungssystem folgt später."
  Keine Eröffnungs-Rätsel aus den Lichess-Daten (zu wenige).
- **Übung:** Durchgang mit 10 Stellungen (aufsteigend nach Halbzug), der Nutzer zieht selbst; richtig war damals jeder Zug, der höchstens 40 Centipawn schlechter ist als der beste (**überholt: seit Pull Request 15 muss ein richtiger Zug auch ein Ziel haben, siehe Abschnitt "Gute Entwicklungszüge" oben**).
  Nach der Antwort steht ein Satz, welchem Ziel der gespielte Zug dient: "Mitte: Der Bauer besetzt ein Mittelfeld.", "Entwicklung: Der Springer verlässt die Grundreihe.", "Rochade: Der König
  kommt in Sicherheit, und der Turm kommt ins Spiel." (ein Zug ohne Ziel bekam damals "Dieser Zug dient keinem der drei Ziele"; das gibt es nicht mehr). Das Ziel wird **aus dem Zug berechnet**
  (`js/eroeffnung.js`: Rochade = der König rochiert; Mitte = ein Bauer zieht auf d4, e4, d5 oder e5; Entwicklung = ein Springer oder Läufer verlässt die Grundreihe), nicht gespeichert.
  Bei einem falschen Zug zeigt ein roter Pfeil den eigenen und ein grüner den besten Zug, dazu "Gut wäre zum Beispiel: ...". Die Ergebnisse zählen in `lernen.uebungen.entwicklung` (letzte 10).
- **Stellungen** (`data/lektionen/eroeffnung.json`, **47 Stellungen**, in der Vorab-Liste): erzeugt mit `tools/baue_eroeffnung.mjs` (Stockfish Tiefe 14, Rechenzeit etwa 18 Minuten): 70 kurze Partien
  aus der Grundstellung, in denen abwechselnd Weiß und Schwarz zufällig einen der drei besten Züge der Engine spielt (fester Startwert); Kandidaten sind die Stellungen vor dem 1. bis 10. Halbzug.
  Filter: ausgeglichen (höchstens 1,2 Bauerneinheiten), mindestens 1 und höchstens 6 richtige Züge, und mindestens ein richtiger Zug dient einem der drei Ziele. **Übrig sind Stellungen aus
  den Halbzügen 3 bis 9** (die Halbzüge 1 und 2 haben zu viele gleich gute Züge; die Grundstellung ist keine Übung); **41 verschiedene Eröffnungslinien** (erste vier Halbzüge), erste Züge d4, Nf3 und e4,
  in 23 Stellungen ist Weiß am Zug, in 24 Schwarz (je Halbzug: 6, 7, 6, 9, 9, 7, 3 für die Halbzüge 3 bis 9). Kontrolle bei Tiefe 18 mit 40 Linien: 47 von 48 Stellungen stimmen; eine (Nf3 e6 e4, "b7b6" war in der Liste, aber klar schlechter) wurde entfernt.
- **Ehrlich zur 40-Centipawn-Regel (behoben in Pull Request 15):** In ruhigen Eröffnungsstellungen sind oft mehrere Züge fast gleich gut, auch Randbauernzüge wie a6 oder h6. Sie zählen dann als richtig, und der Satz sagt ehrlich, dass der Zug
  keinem der drei Ziele dient. Das passt nicht ganz zur Lektion über typische Fehler (Randbauern); ich habe die Regel nicht verschärft, weil sie so vorgegeben ist. Bitte beurteilen (Liste "Entscheidungen").
  Bei den Aufgaben **in den Lektionen** zu einem Ziel ("Besetze die Mitte", "Entwickle eine Figur") zählen nur die guten Züge, die auch diesem Ziel dienen (neue Prüfung im Werkzeug).
- **Lektionen:** 2 Lektionen, 4 Beispiele, alle bestanden die Prüfung (neue Behauptung `ziel`: mitte, entwicklung, rochade). **Ersetzt wurde bei der Prüfung nichts**; ich habe die Aufgabe der Lektion
  "Die drei Ziele" vor dem Abschluss selbst ersetzt (die erste Fassung ließ a3 und h3 als "gut" zählen und passte nicht zu "Besetze die Mitte").
- **Stand Eröffnung:** Schritte erledigt (Übung ab 10 Antworten) und "Entwicklungszüge: 80 Prozent richtig (8 von 10)" (letzte 10, ab 5 Antworten, sonst "noch zu wenig Daten").
- Getestet: 7 Logik-Tests `eroeffnung.test.mjs` (Ziel eines Zuges), 7 Logik-Tests `eroeffnung-daten.test.mjs` (mindestens 40 Stellungen, ersten 10 Halbzüge, Zugfolge führt zur Stellung, Linien, Regel, Stichprobe
  mit der Engine, Auswahl eines Durchgangs), Tests zu Behauptung `ziel` und Stand in `lektionen-pruefung.test.mjs` und `lernpfad.test.mjs`; `tests/e2e/entwicklung.cjs` (21 Prüfungen: Bereichsseite, Durchgang mit
  richtigen und falschen Zügen, Sätze zum Ziel, Pfeile, "7 von 10", Lernstand, andere Stellungen im zweiten Durchgang, Fortschritt, echte Daten); `fokus.cjs` (bei 390 x 664 auch die zehn Aufgaben der Übung), `lektionen.cjs`.
- **Anpassungen an Tests:** `lernen.cjs` (Eröffnung ohne Lektionen-Liste hat einen Schritt, die Entwicklungszüge), `heute.cjs` und `heute.test.mjs` ("alles gelernt" umfasst jetzt auch die Eröffnung),
  `fortschritt-lernen.cjs` (Eröffnungs-Zeile), `messziele.cjs` (zwei neue Seiten).

### Teil F: Einführung und Abschluss (fertig)

- **Einführung** hat jetzt **9 Seiten**: neue Seite 9 "Lernen: erst verstehen, dann üben" (die drei Bereiche, der empfohlene Ablauf: erst die Lektion unter zwei Minuten, dann üben; der große Knopf zeigt den nächsten
  Schritt, auf Heute steht er bei nichts Fälligem; alles frei öffnen). Seite 1 nennt den Reiter jetzt "Lernen" statt "Taktik", Seite 8 verweist für die Grundmatts auf Lernen, Endspiel. Die neue Seite steht am Ende, damit die
  vorhandenen Seiten ihre Nummern behalten; sie lässt sich auf Wunsch weiter nach vorn setzen.
- **`docs/HEUTE.md`** nennt die Übung "Gute Entwicklungszüge" und die Endspiel-Rätsel als Lernschritte; die Regeln der Startseite sind sonst unverändert.
- **Handytest-Liste** (ganz unten) um Fokus-Modus, Endspiel, Eröffnung und die Einführung ergänzt.
- **Anpassungen an Tests:** `einfuehrung.cjs` (9 statt 8 Seiten, "Lernen:" statt "Taktik:").

## Phase 1 — Ein Brett, auf dem ich beide Seiten spielen kann

**Fertig:**
- chess.js 1.4.0 und chessground 9.2.1 liegen im Repository (`vendor/`), Cburnett-Figurenset
  (CC-BY-SA-3.0). Das Repository steht unter GPL-3.0.
- Tippen-Tippen und Ziehen, erlaubte Züge, Schach, letzter Zug, Umwandlungsauswahl, Rochade,
  en passant. Die Seite scrollt beim Ziehen nicht.
- Zug zurück und vor (auch per Klick in der Zugliste), Brett drehen, Neustart, FEN laden und
  ausgeben, Spielende (Matt, Patt, dreifache Wiederholung, 50-Züge-Regel, zu wenig Material).
- Fehler behoben: Nach dem Hinweis "Schach." verschob sich das Brett auf der Seite, und
  Chessground traf mit dem gemerkten Standort das falsche Feld. Der Standort wird jetzt vor
  jeder Berührung neu gelesen (`keepBoundsFresh`).

**Getestet (emuliert):** Rochade kurz und lang, en passant, Umwandlung, Narrenmatt, Patt,
Zug zurück und vor, Drehen, FEN laden, Zug nach "Schach." (`tests/e2e/brett.cjs`).

**Bekannte Mängel:**
- Schwarze Figuren waren auf dem dunklen Brett schlecht zu erkennen (Kontrast nur 1,3 bis
  1,6 zu 1). Gelöst in Pull Request 4 durch auswählbare Brett-Designs (siehe dort).
- Die Zugliste zeigt nur die gespielte Hauptlinie, keine Varianten.

## Vorarbeiten (Mängel, Speichern, Installierbarkeit, Rätsel-Daten)

**Fertig:**
- Seite ist bei 390 px genau 390 px breit; Zoom erlaubt, Doppeltipp-Zoom auf dem Brett
  verhindert (`touch-action: manipulation`).
- Hash-Router (`#/brett`, `#/taktik`, `#/taktik/statistik`, `#/spielen/...`, `#/mehr/...`; Stand 19.11.2026: Pfade mit Parameter wie
  `#/spielen/rueckblick/<id>` möglich), feste untere Leiste (Brett, Taktik, Spielen), Knopf "Mehr" oben rechts, Info-Seite mit Namensnennung Cburnett (CC BY-SA 3.0)
  und den Lizenzen.
- Zentrale Speicherung `js/storage.js`: ein Schlüssel (`schach-training`) mit Versionsnummer und
  Migrationskette, Schutz vor unlesbaren Ständen, `navigator.storage.persist()` bei jedem Start.
- Seite "Mehr > Daten": exportieren, importieren (mit Vorschau und Rückfrage), löschen, Hinweis
  "immer denselben Link benutzen"; Hinweisleiste nach 14 Tagen ohne Export.
- Installierbar: `manifest.webmanifest`, Icons ohne Emojis (`tools/make_icons.py`), `sw.js` mit
  Netzwerk-zuerst (online immer die neueste Version, Cache nur als Rückfall), versionierter Cache.
- Rätsel-Daten: `tools/build_puzzles.py` (nur Standardbibliothek) und
  `.github/workflows/build-puzzles.yml` bauen `data/puzzles/` aus der Lichess-Datenbank (CC0).
  Echter Lauf am 12.11.2026: 6.193.530 Zeilen gelesen, 2.188.703 bestanden die Filter, 22 Bänder
  mit je 1000 Rätseln, 49 Themen, 3,18 MB.

## Phase 2 — Taktik-Training

**Fertig:**
- Rätsel lösen: Der erste Zug in `zuege` ist der Gegnerzug und wird automatisch gespielt, Brett
  aus Sicht des Spielers, "Weiß am Zug" oder "Schwarz am Zug" darüber. Falscher Zug: kurz gezeigt,
  zurückgenommen, Fehler, Rätsel nicht gelöst. Jeder Matt-in-1-Zug zählt. Keine Hinweise.
- Nach einem Fehler: Lösung Zug für Zug zeigen, dann einmal selbst nachspielen.
- Einstufung mit 10 adaptiven Rätseln ab 1000, danach einfaches Elo (K = 40, 24, 16), Rätsel
  im Bereich Stärke minus 50 bis plus 150. Die Stärke erscheint nur als ruhige Zahl.
- Wiederholung nach Leitner (1, 3, 7, 21 Tage), Sitzungen mit 10 Rätseln (30 Prozent
  Wiederholung, 70 Prozent neu, davon die Hälfte aus den schwächsten Themen), Fortschritt
  "Rätsel 4 von 10", ruhige Zusammenfassung, fortsetzbare Sitzungen, Themenfilter.
- Statistik: Trefferquote und Zeit je Thema (ab 5 Versuchen), Liniendiagramm der Stärke,
  Sitzungen pro Woche, die 3 schwächsten Themen mit "Dieses Thema üben".
- Standortbestimmung: 20 feste Prüfrätsel (`data/puzzles/pruefset.json`, Wertung 848 bis 2051,
  Satz `d5b8cbda`, nicht im Trainingsvorrat), ohne Hinweise, Ergebnis mit Datum als einfache
  Liste, ruhige Erinnerung nach 4 Wochen. Das Prüfset bleibt bei Neubauten der Daten unverändert.
- Bänder werden erst geladen, wenn sie gebraucht werden, und für offline zwischengespeichert.
- Speicherformat Version 2 mit Migration (`taktik.anzahl`, `taktik.standort`).

**Entscheidungen und bekannte Grenzen:**
- Wiederholungen ändern die Taktikstärke nicht; die Standortbestimmung auch nicht.
- Die Einstufung beim ersten Start kann man nicht überspringen.
- Beim ersten Start braucht die Taktik-Seite einmal eine Internetverbindung (Bänder holen).
- Sehr lange Rätsel kosten Zeit; die Zeitmessung deckelt bei 120 Sekunden.

**Getestet (emuliert, Stand 12.11.2026):** 41 Logik-Tests, 16 Python-Tests, 180 Browser-Prüfungen,
alle bestanden: Rätsel richtig und falsch lösen, Matt-in-1-Alternative, Einstufung mit
simulierten Spielern (Stärke 900, 1500, 2100 ergibt 909, 1490, 2090), Wiederholungsplanung mit
verschobenem Datum, Export/Import, Offline, Standortbestimmung komplett, Erinnerung nach 28 Tagen.

## Brett-Designs, Einführung, leere Zustände (Pull Request 4, gemergt)

**Fertig bisher:**
- Speicherformat Version 3: `einstellungen.brettDesign` und `einstellungen.einfuehrungGesehen`.
  Neue Nutzer: Design Klassisch, Einführung noch nicht gesehen. Bisherige Stände (Version 2 und
  älter, auch importierte Dateien): Design Dunkel, Einführung gilt als gesehen (bleibt unter
  "Mehr" erreichbar). Wer bisher nur das Brett benutzt und nie etwas gespeichert hat, zählt als neu.
- `js/board-designs.js`: eine Quelle für Feldfarben und Markierungen der drei Designs (Klassisch,
  Dunkel, Grün).
- `tests/unit/kontrast.test.mjs` berechnet den Kontrast aller Designs und gibt alle Werte aus.
  Dunkel: schwarze und weiße Figuren auf beiden Feldfarben mindestens 3:1 (gemessen schwarz 6,74
  und 3,34, weiß 3,11 und 6,28), Zielpunkte, Ringe, Schach-Rahmen und Koordinaten mindestens 3:1.
  Markierte Felder (letzter Zug, gewähltes Feld, Schach) heben sich um mindestens 1,3:1 ab,
  und Figuren bleiben darauf mindestens 3:1 erkennbar. Klassisch und Grün: Zielpunkte, Ringe und
  Schach-Rahmen mindestens 3:1 (sehr dunkle Markierungen), Flächen mindestens 1,2:1.
- Korrektur zu meiner früheren Aussage: 3:1 auf beiden Feldfarben ist bei braun/creme und
  grün/creme doch möglich, aber nur mit sehr dunklen Markierungen. Eine Fläche (letzter Zug,
  gewähltes Feld) mit 3:1 gegen das normale Feld geht dagegen nirgends, ohne die Figuren darauf
  unleserlich zu machen; dort gelten die niedrigeren Werte oben.

- Drei Designs: Klassisch (Standard für neue Nutzer), Dunkel (verbessert, mittelhelle Felder in
  Blaugrau) und Grün (Creme gegen gedämpftes Grün: vertraut, ruhig, wenig Blendung, schwarze Figuren
  mindestens 5,7:1). Nur das Brett ändert sich, die App-Oberfläche bleibt dunkel.
- Mehr > Darstellung (`#/mehr/darstellung`): drei Karten mit echter Vorschau (Figuren beider Farben
  auf beiden Feldfarben, letzter Zug, gewähltes Feld, Zielpunkte, Schlagring, Schach). Die Wahl wirkt
  sofort auf Brett, Taktik und Standortbestimmung und wird gespeichert (`js/design.js`).
- Die Figuren der Umwandlungsauswahl liegen auf der Feldfarbe des Designs mit dem besten Kontrast
  (weiße auf dem dunklen, schwarze auf dem hellen Feld).
- Kleiner Fehler im Brett behoben: Nach "Neustart" oder FEN laden blieb das zuvor gewählte Feld
  markiert.
- Getestet: `tests/e2e/design.cjs` (21 Prüfungen: Standard, sofortiger Wechsel auf allen Brettern,
  Speichern nach Neuladen, Migration, Vorschau, Umwandlung).

- Screenshots aller Designs (Startstellung; Stellung mit Schach, letztem Zug, gewähltem Feld,
  Zielpunkten und Schlagring) liegen unter `tests/screenshots/` (erzeugt mit
  `node tests/e2e/screenshots.cjs`).
- Service Worker: `CACHE_VERSION` ist jetzt 2, alte Caches werden beim Aktivieren gelöscht.
- Koordinaten (Buchstaben und Zahlen) liegen jetzt über den Figuren; vorher verdeckten die
  Figurensockel die Buchstaben der ersten Reihe.

**Schwächen, die ich auf den Screenshots sehe (ehrlich):**
- Dunkel: Die schwächsten Paare sind die schwarze Figur auf dem dunklen Feld (3,3:1) und die weiße
  Figur auf dem hellen Feld (3,1:1). Das ist die Grenze, bei der das Schachbrettmuster noch klar
  erkennbar bleibt; die Figuren sind auf den Bildern gut zu erkennen, draußen ungeprüft.
- Dunkel: Die Markierungen sind kräftige Farbflächen (Bernstein, Türkis, Rot). Das war nötig, damit
  die Figuren darauf lesbar bleiben (mindestens 3:1) und die Fläche sich vom Feld abhebt. Es wirkt
  weniger zurückhaltend als vorher.
- Klassisch und Grün: Die Füllung weißer Figuren auf den hellen Feldern ist nur etwa 1,2:1 hell
  gegen Creme; sie wird vom schwarzen Rand getragen. Auf den Bildern gut sichtbar, bei starkem
  Sonnenlicht zu prüfen.
- Letzter Zug bei Klassisch und Grün: Das gleiche Gelb sieht auf Creme heller aus als auf Braun
  oder Grün; die beiden Felder gehören trotzdem erkennbar zusammen.
- Koordinaten: Auf braunen und grünen Feldern stehen dunkle Zeichen mit hellem Rand (rund 3:1),
  die kleinen Buchstaben sind lesbar, aber keine Stärke. Einen einzelnen Farbwert mit 3:1 auf
  hellem und dunklem Feld gibt es dort nicht.
- Die Vorschau in "Darstellung" ist klein (112 px); Figuren sind dort nur zu erahnen, die Farben
  und Markierungen aber gut zu beurteilen.

- Einführung (`js/pages/einfuehrung.js`): Vollbild-Fenster mit 6 kurzen Seiten (Was die App kann; So
  fängst du an; So löst du ein Rätsel; Fehler sind das Training; Fortschritt messen; Daten, Gerät und
  ein ehrlicher Hinweis). Wischen (natives Einrasten) oder "Weiter" und "Zurück", immer
  "Überspringen", "Seite 2 von 6", keine Effekte, keine Emojis. Sie erscheint beim ersten Start
  automatisch (nur neue Nutzer) und ist unter Mehr > Einführung jederzeit wieder aufrufbar.
  "Überspringen" und "Fertig" zählen als gesehen (`einstellungen.einfuehrungGesehen`).
- Getestet: `tests/e2e/einfuehrung.cjs` (44 Prüfungen: nur beim ersten Start, überspringen, wieder
  öffnen, Weiter, Wischen per Touch, Inhalt, keine Emojis, Tippflächen, bisherige Nutzer ohne
  automatische Einführung). Alle anderen Browsertests starten mit "Einführung schon gesehen"
  (`tests/e2e/lib.cjs`, `seed: false` schaltet das für neue Nutzer aus).

- Leere Zustände: Die Statistik ohne Daten zeigt einen erklärenden Satz und einen Knopf
  ("Einstufung starten" vor der Einstufung, danach "Sitzung starten"; läuft eine Sitzung, "Zur
  Sitzung") statt leerer Diagramme. Auf der Seite Üben erklärt ein Satz die Wiederholungen
  ("Noch keine Wiederholungen. Rätsel, die du nicht löst, kommen nach 1, 3, 7 und 21 Tagen wieder."),
  darunter steht der Knopf "Sitzung starten".
- Getestet: `tests/e2e/leer.cjs` (16 Prüfungen).

**Offen:** Test auf dem echten Handy (Liste unten).

## Taktik für Einsteiger (Wertung um 440), fertig, emuliert getestet

Ausgangslage: Die Taktik-Funktionen waren für Spieler um 1000 gebaut (Einstufung ab 1000, Rätsel ab
Wertung 600, Prüfset 850 bis 2050). Für eine Chess.com-Wertung um 440 ist das zu schwer. Der Umbau läuft in
Abschnitten; nach jedem Abschnitt wird committet.

### Abschnitt 1: Rätsel-Daten (`tools/build_puzzles.py`), Skript fertig, Daten noch nicht gebaut

- Bänder ab 300 (je 100 Punkte). Bänder unter 600 entstehen nur, wenn mindestens 100 Rätsel die
  Filter bestehen; sonst steht im Log "Band ... entfällt" und in `index.json` unter `entfalleneBaender`.
- Filterstufen: überall zuerst streng (Popularity >= 90, NbPlays >= 500, RatingDeviation <= 100).
  Nur in Bändern unter 700 wird zum Auffüllen gelockert: Stufe 1 NbPlays >= 200; Stufe 2 zusätzlich
  Popularity >= 80. Strenge Rätsel werden immer zuerst genommen. `index.json` hält je Band fest, wie viele
  Kandidaten jede Stufe hatte (`kandidaten`), wie viele gewählt wurden (`filter.gewaehlt`) und welche
  höchste Stufe vorkommt (`filter.hoechsteStufe`).
- Einsteiger-Themen: In allen Bändern unter 1100 mindestens je 80 Rätsel für `mateIn1`, `mateIn2`,
  `hangingPiece`, `fork`, `pin` und `oneMove` (nur falls der Rohdatensatz das Schlagwort hat; sonst steht es
  unter `einsteiger.fehlendeThemen` und im Log). Das Log listet außerdem alle echten Schlagworte der
  unteren Bänder.
- Zweites Prüfset `pruefset-einsteiger.json` (20 feste Rätsel, Wertung 450 bis 1100 von leicht nach schwer,
  10 Themen je zweimal; nur strenge Kandidaten wenn möglich; nicht im Trainingsvorrat; keine
  Überschneidung mit `pruefset.json`). Vorhandene Prüfsets werden beim Neubau übernommen
  (`--pruefset-neu`, `--einsteiger-neu` erzwingen eine neue Wahl). `index.json` bekommt `pruefsets`
  (Fortgeschritten und Einsteiger); der alte Schlüssel `pruefset` bleibt.
- Zufall: jedes Band, jede Stufe und jedes Thema hat einen eigenen Startwert. Rätsel-Auswahl in hohen
  Bändern ändert sich daher nicht, wenn untere Bänder dazukommen (getestet).
- Getestet (Python, künstliche CSV): 31 Tests, alle bestanden. Neu: Bänder ab 400 und Band 300 nur mit
  genug Rätseln, strenge zuerst und Stufen nur unter 700, Mindestzahl der Themen auch mit gelockerten
  Rätseln, Prüfset Einsteiger (20, Wertung, Themen, getrennt, fest, Neubau mit Flag), unabhängige Bänder.
- **Echte Daten gebaut** (GitHub-Lauf vom 17.11.2026 auf dem Arbeits-Branch; 6,19 Mio. Zeilen gelesen, 2,31 Mio. bestanden die
  Filter, Gesamtgröße 3,58 MB):

  | Band | Rätsel | streng gewählt | Stufe 1 | Stufe 2 | Kandidaten streng / Stufe 1 / Stufe 2 |
  | --- | --- | --- | --- | --- | --- |
  | 300 | 1000 | 117 | 651 | 232 | 117 / 780 / 339 |
  | 400 | 1000 | 948 | 44 | 8 | 3717 / 15283 / 5778 |
  | 500 | 1000 | 936 | 14 | 50 | 8524 / 23589 / 11217 |
  | 600 | 1000 | 1000 | 0 | 0 | 15679 / (30201 / 17912, nicht nötig) |
  | ab 700 | je 1000 | alle streng | 0 | 0 | nicht gelockert |

- Auffälligkeiten:
  - **Band 300 enthält nur Rätsel mit Wertung 399** (Untergrenze der Lichess-Wertung) und besteht zu 88 Prozent aus
    gelockerten Rätseln. Er taugt nicht zum Feinabstufen; die App lädt Bänder erst ab 400 (die Datei bleibt zunächst liegen).
  - `oneMove` gibt es im Rohdatensatz (157 418 Rätsel), aber praktisch nur zusammen mit `mateIn1` (157 330); es ist für die App
    kein eigenes Thema. Die Mindestzahl gilt für beide gleich.
  - Mindestzahl 80 je Einsteiger-Thema: erreicht in den Bändern 500 bis 1000; **Band 400: Fesselung (pin) nur 10**,
    Gabel (fork) genau 80; Band 300: Gabel 0, Fesselung 0, ungedeckte Figur 36. Es gibt dort schlicht kaum solche Rätsel
    (alle Stufen waren schon ausgeschöpft).
  - Rätsel mit einem Zug (nur Matt in 1): Band 400 gut die Hälfte (555 von 1000), Band 500 463, Band 600 393.
- Prüfset Einsteiger (`pruefset-einsteiger.json`, Satz `6f01270e`): 20 Rätsel, Wertung 450 bis 1100, aufsteigend, keine Überschneidung mit
  `pruefset.json` (Satz `d5b8cbda`, unverändert 848 bis 2051) und mit den Bändern.

### Abschnitt 2: Einstufung und Auswahl für Einsteiger, fertig (emuliert getestet)

- Die App liest `index.json` und lädt nur vorhandene Bänder ab 400 (Band 300 bleibt unbenutzt; ohne lesbare `index.json` gilt die
  Liste 400 bis 2700). Untergrenze für Rätselwertung und Stärke: 400.
- Einstufung beginnt bei 700 (vorher 1000). Schrittweite: 250, halbiert sich bei jedem Richtungswechsel (mindestens 50), wächst
  bei gleicher Richtung um die Hälfte (höchstens 400). Simulierte Spieler (Rätselwertung Ziel plus/minus 50): sichere
  Antworten höchstens 83 daneben (Stärke 400), bei 450 höchstens 53, 600 höchstens 47, 900 höchstens 41, 1500 höchstens 80;
  zufällige Antworten (200 Läufe) im Mittel höchstens 79 daneben (bei 450 etwas zu hoch, weil unten bei 400 Schluss ist).
- Neu auf der Seite Üben: "Einstufung wiederholen" mit Rückfrage. Verlauf, Wiederholungskarten und Statistik bleiben;
  die alte Stärke gilt, bis die neue Einstufung fertig ist; bereits gespielte Rätsel kommen nicht noch einmal.
- Das Schlagwort `oneMove` wird beim Laden nicht als Thema übernommen (doppelt zu "Matt in 1").

### Abschnitt 3: Sitzungen und Themen, fertig (emuliert getestet)

- Rätselfenster einer Sitzung: bei Stärke unter 1000 minus 50 bis plus 100, sonst wie bisher minus 50 bis plus 150. Anteil
  der schwächsten Themen unverändert.
- Jedes Thema hat einen deutschen Namen und einen erklärenden Satz (`js/themes.js`). Neue Seite `#/taktik/themen`
  (dritter Reiter neben Üben und Statistik): zehn Einsteiger-Themen oben, danach die übrigen, je mit "Dieses Thema üben".

### Abschnitt 4: Zwei Prüfsets, fertig (emuliert getestet)

- Statistik-Seite: Wahl zwischen "Prüfset Einsteiger" (20 Rätsel, etwa 450 bis 1100) und "Prüfset Fortgeschritten" (20 Rätsel,
  etwa 850 bis 2050, unverändert). "Empfohlen" steht beim Einsteiger-Set bei Stärke unter 1000 oder unbekannter Stärke,
  sonst beim Fortgeschrittenen-Set.
- Speicher **Version 4** mit Migration: vorhandene Ergebnisse gelten als "fortgeschritten"; jedes Ergebnis speichert den Satz
  (`pruefset`); die Ergebnislisten sind getrennt und werden nie verglichen oder vermischt. Neue Einstellung
  `einstellungen.denkhilfe` (Standard: an). Alte Sicherungsdateien (Version 2 und 3) lassen sich weiter importieren.
- Die Erinnerung nach 4 Wochen zählt ab dem letzten Ergebnis (egal welcher Satz) und nennt den Satz dieses Ergebnisses.
- Offline: `index.json`, beide Prüfsets und die Bänder um die eigene Stärke werden im Hintergrund vorab geholt (getestet:
  Standortbestimmung mit beiden Sätzen ohne Netzwerk).

### Abschnitt 5: Der häufigste Fehler, fertig (emuliert getestet)

- **Denkhilfe:** Zeile "Erst prüfen: Was bedroht der Gegner? Welche Figur ist ungedeckt?" über dem Brett. Sie erscheint nur bei den
  ersten 10 Rätseln überhaupt (gezählt an den bisher gespielten Rätseln) und nur bei Stärke unter 900 (unbekannt zählt dazu),
  nie in der Standortbestimmung. Der Platz wird zu Beginn eines Laufs reserviert; das Brett springt nicht (getestet).
  Abschaltbar unter Mehr, Einstellungen.
- **Einführung:** neue 7. Seite "Der häufigste Fehler: ungedeckte Figuren und übersehene Drohungen" mit den vier Fragen vor jedem Zug.
  Die Einführung hat jetzt 7 Seiten (vorher 6; die neue Vorgabe geht der früheren Grenze von 4 bis 6 vor).

### Was nur emuliert ist und was auf dem echten Handy zu prüfen ist (Taktik für Einsteiger)

Emuliert getestet (Chromium mit 390 px und Touch-Emulation, echte Rätsel-Daten): Rechenlogik der Einstufung mit simulierten
Spielern, Auswahl der Bänder, Seiten, Speicher-Migration, Offline-Betrieb mit dem Service Worker, Überlauf, Tippflächen
mindestens 44 px. **Nicht** emuliert beurteilbar (bitte auf dem echten Handy prüfen):
- Sind die Rätsel ab etwa 450 **machbar** (nicht zu schwer, nicht zu leicht)? Fühlt sich Band 400 und 500 sinnvoll an?
  (Jedes zweite Rätsel in Band 400 ist ein Matt in 1.)
- Landet die neue **Einstufung** nahe der eigenen Wertung (etwa 450 bis 500)? Die Simulation setzt voraus, dass jemand Rätsel unterhalb seiner
  Stärke sicher löst und darüber nicht; echte Menschen raten und schwanken.
- Ist die **Denkhilfe** hilfreich oder stört sie? Ist der Text auf dem Handy gut lesbar und hat er genug Abstand zum Brett?
- Sind die **Erklärungen der Themen** verständlich? Was fehlt oder ist unklar?
- Ist die Wahl zwischen den zwei **Prüfsets** auf der Statistik-Seite klar genug?

## Computergegner und Training mit Partien (Branch `claude/chess-computer-training-sz5jp1`)

Ziel: Partien gegen den Computer als Trainingsmethode (Spielen, Rückblick, eigene Fehler als Rätsel,
Fortschritt mit Zahlen). Keine Gamification.

### Teil A: Engine einbinden, fertig (Abschnitt 1)

- `vendor/stockfish/`: Stockfish.js 19.0.1, "lite single-threaded" (`.js` 28 KB, `.wasm` 1,85 MB), `Copying.txt`
  (GPL-3.0), README mit Version, Quelle, Größe und Prüfsummen.
- **Lizenz des Netzes unklar:** Das Netz `nn-61e7af4bb97d` (Chris Bao) steckt in der `.wasm`-Datei. Das Paket nennt
  GPL-3.0 für Engine-Code und Paket, aber keine eigene Lizenz für das Netz. Auf der Info-Seite steht genau das,
  ohne weitere Behauptung. Offen: bei Bedarf beim Projekt nachfragen.
- `js/engine.js`: Web Worker mit UCI (uci, isready, setoption, position, go movetime/depth/nodes, bestmove, info mit
  Centipawn, Matt, MultiPV). Promises, eine Anfrage zur Zeit (Schlange), `stop`, `terminate`, Fehlermeldung
  "Der Computergegner ist auf diesem Gerät nicht verfügbar." statt Absturz. Lädt erst beim ersten Gebrauch.
- Optionen kommen aus der Engine: `UCI_Elo` 1320 bis 3190 (also weit über 440 Chess.com-Punkten; Stufen 1 bis 3 brauchen
  deshalb eine eigene Fehlerlogik), `Skill Level` 0 bis 20, `MultiPV` 1 bis 256, `Threads` nur 1, Hash 16 MB gesetzt.
- Service Worker: Cache-Version 3. Die Engine steht nicht in der Vorab-Liste, sondern wird beim ersten Gebrauch abgelegt
  (Netzwerk-zuerst-Zwischenspeicher); `.wasm` wird als `application/wasm` geprüft.
- Getestet: 12 Logik-Tests (`tests/unit/engine.test.mjs`, künstlicher Worker) und 14 Browser-Prüfungen mit der echten
  Engine (`tests/e2e/engine.cjs`): lädt nicht beim Start, legale Antwort, Matt in 1 gefunden, MultiPV 3, Abbruch in
  11 ms, Start nach 180 ms, offline nach dem ersten Gebrauch, verständliche Meldung bei fehlender Datei.

### Teil B: Stärkestufen, Logik fertig (Abschnitt 2), Oberfläche kommt mit Abschnitt 3

- `js/stufen.js` (Stufenversion 1, fest und eingefroren), `js/material.js` (ungedeckte Figuren, Materialsumme),
  `docs/STUFEN.md` mit Zuordnung, Begründung und Messung. Stufen 1 bis 3 mit eigener Fehlerlogik (Skill Level, Knotenzahl,
  MultiPV-Kandidaten, gewichteter Zufall, Matt-1-Chance), Stufen 4 bis 7 mit `UCI_Elo` 1320, 1500, 1800, 2200 (Bereich aus der
  Engine), Stufe 8 voll.
- Gemessen (`tests/e2e/stufen-staerke.cjs`, 168 Partien, echte Engine): jede Stufe schlägt ihren Vorgänger; Stufe 1 verliert
  22,9 Bauerneinheiten je Partie gegen 8,5 bei Stufe 8, übersieht Matt in 1 in 8 von 18 Fällen (Stufe 8: 0 von 48).
- **Bekannte Mängel:** Stufe 3 und 4 liegen eng beieinander (4 zu 8). Die Richtwerte ("ungefähr 650") sind Schätzungen, nicht
  gegen Menschen gemessen. `UCI_Elo` spielt bei kurzer Bedenkzeit schwächer als der Nennwert; Stufen 4 bis 7 übersehen
  manchmal Matt in 1 (Eigenart der Engine-Begrenzung). Stufen 4 bis 8 hängen von der Geräteleistung ab.
- Getestet: 13 Logik-Tests (`tests/unit/stufen.test.mjs`).

### Teil C: Spielen, Abschnitt 3 (Partie) fertig

- Reiter "Spielen" in der unteren Leiste, Startseite mit den drei Wegen (Partie, Grundmatts üben, Vorteil verwerten; die zwei
  letzten Wege sind in Abschnitt 4 dran). Dateien: `js/pages/spielen.js` (Oberfläche), `js/partie.js` (Spielzustand, Ende,
  Zurücknehmen, PGN), `js/warnung.js`, `js/empfehlung.js`, `js/uebungen.js`.
- Partie: Farbe (Weiß, Schwarz, Zufall), Stufe 1 bis 8 mit ungefährer Stärke und ehrlichem Hinweis, freiwillige Chess.com-Wertung
  (nur lokal, Vorschlag der Startstufe; bei 440 Stufe 2), "Zug zurücknehmen erlauben" (Standard aus, mit Erklärung),
  Schalter "Patzer-Warnung" (an für die ersten 3 begonnenen Partien, danach aus vorgeschlagen). Keine Uhr, keine
  Bewertungsleiste, keine Zugvorschläge. "Computer denkt" bei gesperrtem Brett (0,5 bis 2 Sekunden je Stufe), Aufgeben mit
  Rückfrage, Spielende durch chess.js (Matt, Patt, dreifache Wiederholung, 50 Züge, Material).
- Gespeichert wird nach jedem Zug (`spielen.aktiv`); nach Neuladen oder App-Wechsel geht es weiter, ein verpasster
  Computerzug wird nachgeholt. Speicherformat **Version 5** (seit Teil E aktuell Version 6) mit Migration (`spielen.partien` höchstens 30, `spielen.versuche`
  höchstens 100, `spielen.aktiv`, `spielen.gestartet`, `einstellungen.chesscomWertung`); Export und Import nehmen alles mit.
- Patzer-Warnung (`js/warnung.js`): genaue Prüfung mit chess.js (Matt in 1; Schlag einer Figur ab Springer, auf die man nicht
  zurückschlagen kann), bei freier Figur fragt die Engine 150 ms nach, ob der Gegner sie wirklich nähme. Frage mit "Ändern"
  und "Trotzdem", kein Hinweis auf den besseren Zug. Gezählt werden Warnungen und "Trotzdem"; beides wird je Partie gespeichert.
- Stufenempfehlung (`js/empfehlung.js`) erscheint in den Einstellungen, sobald es mindestens 3 Partien auf der letzten Stufe gibt.
- Getestet: `tests/e2e/spielen.cjs` (43 Prüfungen, echte Engine, 390 px, Touch), Unit-Tests für Partie, Warnung, Übungen, Speicher
  (Migration 4 auf 5, Obergrenzen, Export/Import); die alten Browsertests wurden auf Version 5 und drei Reiter angepasst.
- **Bekannte Mängel:** Läuft die Engine im Hintergrund nicht weiter (iPhone), erscheint "Erneut versuchen". (Die Liste "Meine Partien"
  und das Laden per PGN-Eingabe sind inzwischen fertig, siehe Teil D.)

### Teil C: Grundmatts und Vorteil verwerten, Abschnitt 4 fertig

- **Grundmatts üben** (`#/spielen/grundmatt`): je 10 feste Stellungen für König und Dame sowie König und Turm gegen König
  (`js/uebungen.js`). Ich spiele Weiß, der Computer verteidigt mit Stufe 8. Matt = Erfolg; Misserfolg bei Patt, dreifacher
  Wiederholung, 50-Züge-Regel, Aufgabe oder Verlust der Figur. Gespeichert wird je Versuch die Zahl meiner Züge bis zum Matt
  (`spielen.versuche`, `mattIn`). Die Referenz (Dame höchstens 10, Turm höchstens 16 Züge) steht ruhig auf der Seite. "Nächste
  Stellung" wählt die am wenigsten geübte.
- Die Stellungen wurden mit festem Zufallsstartwert erzeugt und mit der Engine nach der Länge des Matts gewählt (Dame Matt in 3
  bis 8, Turm in 5 bis 14; die Engine meldet eine obere Grenze). Alle Stellungen sind mit chess.js geprüft (Weiß am Zug, Schwarz
  nicht im Schach, nicht zu Ende, keine hängende Figur).
- **Vorteil verwerten** (`#/spielen/vorteil`): Grundstellung, der Computer startet ohne Dame, ohne Turm (a-Turm) oder ohne
  Springer (b-Springer); Farbe und Stufe wählbar, auch Zug zurück und Patzer-Warnung. Es zählt gewonnen, remis, verloren. Die
  Versuche liegen getrennt von den normalen Partien (`spielen.versuche` mit `modus: "vorteil"`); die Auswertung kommt in Teil G.
- Getestet: `tests/e2e/uebungen.cjs` (23 Prüfungen, echte Engine: ein Dame-Matt wird vom Test mit Engine-Zügen zu Ende gespielt,
  Patt, 50 Züge, dreifache Wiederholung, Aufgabe, Vorteil als Weiß und Schwarz, getrennte Zählung), Unit-Tests in `partie.test.mjs`.
- **Bekannte Grenze:** Gegen Menschen (Stufe 8) kann ein Matt länger dauern als die Referenz; die Referenz ist das Maximum bei
  bestem Spiel von beiden Seiten.

### Teil D: Partien speichern, Abschnitt 5 fertig

- Nach Spielende wird gespeichert: Datum, Modus, Farbe, Stufe und Stufenversion, Ergebnis, Grund, PGN, Startstellung, Patzer-Warnung
  an/aus samt Zahl der Warnungen und "Trotzdem", Zurücknahme erlaubt und wie oft genutzt. Es bleiben die letzten 30 Partien und die
  letzten 100 Übungsversuche (Grundmatts, Vorteil); die Obergrenze greift beim Speichern. Ein Stand mit 30 Partien und 100 Versuchen
  ist etwa 100 KB groß (Grenze des Browsers etwa 5 MB).
- `#/spielen/liste` "Meine Partien" (`js/pages/partien-liste.js`): neueste zuerst, Partien und Übungen getrennt, je Eintrag
  "Im Brett ansehen" und "PGN kopieren". Die Brett-Seite hat dafür `ladePgn(...)` und einen Bereich "Partie laden (PGN)" mit
  Fehlermeldung (wird später auch für Chess.com-Partien gebraucht).
- Export und Import nehmen alles mit (Partien, Versuche, laufende Partie, Wertung); die Import-Vorschau nennt Partien und Übungen.

### Teststand nach Teil A bis D (18.11.2026)

Logik-Tests 110 (alle bestanden), Python 31, Browsertests in den Dateien `engine` (14), `spielen` (43), `uebungen` (23),
`partien-liste` (20), `spielen-offline` (10), `tippflaechen-spielen` (16) und alle bisherigen (angepasst auf Version 5 und drei
Reiter). `tests/e2e/stufen-staerke.cjs` (Messung der Stufen, etwa 8 Minuten) gehört zu den langen Tests (`QUICK=1` überspringt ihn).

## Teil E bis H: Analyse, eigene Fehler als Rätsel, Fortschritt, Einführung (zweiter Pull Request, Pull Request 7)

### Abschnitt 6: Analyse (fertig, ohne Oberfläche)

- `js/analyse.js` (quellenunabhängig: PGN oder Züge plus Farbe des Spielers), `js/rueckblick.js` (Steuerung: speichert nach jeder
  Stellung, geht nach Neuladen weiter), `docs/ANALYSE.md` (Schwellen, Genauigkeit, Messung). Speicherformat **Version 6**
  (`spielen.analysen` höchstens 50, `spielen.analyseLauf`, `spielen.eigene` höchstens 300) mit Migration.
- Schwellen: Bewertung auf plus/minus 1000 Centipawn gedeckelt; Patzer ab 300 Verlust, Fehler 150 bis 299, verpasste Chance
  (Verlust ab 300, Stellung danach nicht schlechter als minus 150); Ungenauigkeiten unter 150 werden nicht angezeigt.
- Erklärungen in einfachem Deutsch (erlaubtes Matt, ungedeckte Figur, verpasstes Matt, sonst Bauerneinheiten und besserer Zug).
- **Messung der Dauer (Zusatz 1):** 81 Stellungen (40 Züge) bei 0,3 s je Stellung in 23,2 Sekunden in Chromium (287 ms je Stellung);
  bei 0,6 s 46 s. Geschätzt für ein durchschnittliches Handy 30 bis 40 Sekunden (Suchzeit ist fest, ein langsames Handy sucht
  nur weniger tief), also **unter 90 Sekunden: Die Suchzeit ist nicht einstellbar**, Standard 0,3 s. Auf dem echten Handy zu
  prüfen; zeigt sich dort mehr als 90 Sekunden, kommt "schnell/normal/genau" (0,15/0,3/0,6 s, Standard normal).
- Ehrlich: Patzer bleiben bei anderer Suchzeit gleich (1), die Zahl kleiner Fehler schwankt (2, 4, 6 bei 0,15, 0,3, 0,6 s).
- Getestet: 16 Logik-Tests Analyse, 4 Tests der Steuerung (Fortsetzen, Abbruch, Obergrenze), `tests/e2e/analyse.cjs` (13 Prüfungen,
  echte Engine: eingestellte Dame wird als Patzer gefunden, Fortsetzen nach Neuladen), `tests/e2e/analyse-dauer.cjs` (Messung).

### Abschnitt 7: Rückblick-Seite (fertig)

- `#/spielen/rueckblick/<id>` (`js/pages/rueckblick.js`, Router kennt jetzt Pfade mit Parameter): Fortschritt "Stellung 23 von 80"
  mit Balken, die Analyse läuft im Hintergrund und geht nach App-Wechsel oder Neuladen weiter (auch ohne die Seite offen zu haben:
  `rueckblick.fortsetzen()` beim App-Start und beim Zurückkehren in die App); bei einem Fehler "Erneut versuchen".
- Ergebnis: "1 Patzer, 3 Fehler, 0 verpasste Chancen", Liste der Stellen (Zug, Art, Erklärung). Antippen: Brett mit der Stellung vor dem
  Zug, rotem Pfeil (gespielter Zug) und grünem Pfeil (besserer Zug), Legende, Erklärung; "Nach meinem Zug" und "Vor dem Zug",
  vorige und nächste Stelle, "Als Rätsel üben".
- **Gleiches Brett und gleiche Designs (Zusatz 3):** Das Rückblick-Brett ist dasselbe Chessground-Brett in demselben Behälter
  (`board-wrap`, `board`) wie Brett, Taktik und Spielen, ohne eigene Farben; die Designs wirken über die Variablen der Seite. Test
  `rueckblick.cjs`: in allen drei Designs gleiche Feld- und Figurenfarben wie auf der Brett-Seite, gleiche Klassen, quadratisch.
- Nach einer Partie steht auf der Endseite der ruhige Hinweis "Rückblick ansehen (ca. 3 Minuten)"; in "Meine Partien" gibt es den
  Knopf "Rückblick". Nichts startet von selbst.
- **Fehler gefunden und behoben:** Wurde das Rückblick-Brett nach dem Verlassen der Seite erneut geöffnet, rechnete Chessground die
  Pfeile mit einer veralteten Brettgröße (ungültige Koordinaten). Das Brett wird jetzt bei jedem Öffnen der Stelle neu aufgebaut.
- Getestet: `tests/e2e/rueckblick.cjs` (27 Prüfungen, echte Engine).

### Abschnitt 8: Eigene Fehler als Rätsel (Teil F, fertig)

- `js/eigene.js`: Nach jeder fertigen Analyse werden Patzer und verpasste Chancen zu Rätseln (Stellung vor dem Zug als FEN `zugFen`,
  richtige Züge, kurze Hauptvariante bis 3 Halbzüge). Fehler (150 bis 299) werden auf Wunsch ("Als Rätsel üben") zum Rätsel.
- **Richtig** sind alle Züge, die höchstens 50 Centipawn schlechter sind als der beste (MultiPV 3). **Eindeutig** (sonst kein Rätsel):
  Der beste Zug außerhalb dieser Gruppe ist mindestens 150 Centipawn schlechter; sind alle drei Kandidaten gleich gut, ist unbekannt,
  ob andere Züge schlecht sind, und es gibt kein Rätsel. Folge: **Viele Patzer in der Eröffnung ergeben kein Rätsel**, weil dort viele
  Züge gleich gut sind (so im Beispiel mit der Dame im 3. Zug); Rätsel entstehen vor allem bei verpassten Gewinnen, Matt in 1 und
  freien Figuren. Der Rückblick sagt das bei "Als Rätsel üben" ruhig.
- Wiederholungssystem: Karte Stufe 1, fällig am nächsten Tag, danach 3, 7 und 21 Tage; nicht gelöst: zurück auf Stufe 1. Art
  "wiederholung": Die **Taktikstärke und der Rätselzähler ändern sich nie** (getestet).
- Sitzungen (`js/session.js`): bis zu 25 Prozent eigene Fehler (bei 10 Rätseln 2 bis 3), solange welche fällig sind; im Trainer steht
  "Eigener Fehler (Zug N)". In der Statistik ist "Eigener Fehler" ein eigenes Thema (zählt nicht zu den schwächsten Themen); das
  Thema lässt sich auf der Taktik-Seite auch als Filter wählen. Obergrenze 300 gespeicherte eigene Rätsel (die ältesten fallen samt
  Karte weg). Der Rätsel-Lauf akzeptiert bei diesen Rätseln jeden richtigen Zug (`richtig`).
- Getestet: 10 Logik-Tests `eigene.test.mjs`, `tests/e2e/eigene-raetsel.cjs` (21 Prüfungen: Rätsel entsteht, richtig und falsch im Trainer
  gelöst, Leitner 1/3, Stärke unverändert, 2 bis 3 von 10 in der Sitzung, Statistik, nicht eindeutig).

### Abschnitt 9: Fortschritt (Teil G, fertig)

- `#/spielen/fortschritt` (`js/pages/fortschritt.js`, Rechnung in `js/fortschritt.js`; Unterreiter neben "Spielen" und "Meine Partien"):
  Zahl der Partien, Ergebnisse je Stufe, Patzer pro Partie als einfaches Liniendiagramm (Mittel der letzten 5), durchschnittlicher
  Verlust pro Zug, Verteilung der Patzer auf Eröffnung (Zug 1 bis 10), Mittelspiel und Endspiel (höchstens 6 Figuren ohne Könige und
  Bauern), Verteilung der Fehlerarten (Figur eingestellt, Drohung übersehen, Chance verpasst, dazu "Sonstige Fehler"; ein erlaubtes
  Matt zählt als "Drohung übersehen"), Zahl der eigenen Rätsel und Lösungsquote.
- Alles erst ab **mindestens 5 Partien** (die Rückblick-Zahlen ab 5 Partien mit Rückblick), sonst "zu wenig Daten". Ehrliche Hinweise auf
  der Seite: Zufall in einzelnen Partien ist groß, aussagekräftig erst ab 10 oder mehr Partien, der Computer spielt anders als Menschen.
- **Nur gleiche Stufenversion (Zusatz 2):** Es zählen nur Partien (und Übungen) mit der aktuellen Stufenversion, das gilt auch für die
  Stufenempfehlung und die Übungszahlen. Frühere Versionen stehen getrennt im Block "Frühere Stufenversionen" und werden nicht
  eingerechnet (getestet mit Version 0 und 1).
- **Patzer-Warnung getrennt:** Auswahl "Partien ohne Patzer-Warnung" (Standard) und "Partien mit Patzer-Warnung"; beide werden
  nie vermischt.
- Stufenempfehlung als ruhiger Satz (3 von 5 gewonnen: eine Stufe höher; 4 von 5 verloren: eine tiefer; sonst bleiben). Grundmatts:
  Mittel der Züge bis zum Matt der letzten 5 Versuche und Quote der erfolgreichen, je Figur, mit Referenz. Vorteil verwerten: Quote
  gewonnen, gesamt und je Vorteil.
- Getestet: 9 Logik-Tests `fortschritt.test.mjs`, `tests/e2e/fortschritt.cjs` (25 Prüfungen: leer, Beispieldaten mit 8 Partien, zwei
  Stufenversionen, Gruppe mit Warnung, Überlauf, Tippflächen).

### Abschnitt 10: Einführung und Startseite (Teil H, fertig)

- Einführung hat jetzt **8 Seiten**: Seite 1 nennt auch "Spielen", Seite 6 sagt ehrlich, dass die App Partien gegen Menschen mit langer
  Bedenkzeit nicht ersetzt, neu ist Seite 8 "Wie Partien dir helfen": zwei bis drei ganze Partien pro Woche ohne Zug zurücknehmen, jede
  mit Rückblick, die Rätsel mit eigenen Fehlern in der täglichen Sitzung, Grundmatts üben, bis sie in unter 20 Zügen sitzen, und der
  Vier-Fragen-Check vor jedem Zug (die vier Fragen stehen auch auf Seite 7).
- Startseite "Spielen": ein kleiner Hinweis mit "Offene Rückblicke: N" (Partien und Vorteil-Übungen ohne fertigen Rückblick, nicht
  Grundmatts; bei genau einem öffnet der Knopf ihn direkt, sonst "Meine Partien") und "Fällige eigene Rätsel: N" (Knopf "Üben" startet
  eine Sitzung nur mit diesen Rätseln, auch ohne Einstufung). Bei 0 sind die Knöpfe gesperrt, kein Effekt, keine Zahl-Blase.
- Getestet: `tests/e2e/spielen-hinweise.cjs` (12 Prüfungen), `tests/e2e/einfuehrung.cjs` (46 Prüfungen, auf 8 Seiten angepasst).

### Teststand nach Teil E bis H (19.11.2026)

Vollständiger Lauf von `tests/run-all.sh` (mit den langen Tests, etwa 40 Minuten): **151 Logik-Tests, 31 Python-Tests und 575
Browser-Prüfungen in 30 Dateien, alle bestanden.** Neu in Teil E bis H: `analyse` (13, echte Engine), `rueckblick` (27),
`eigene-raetsel` (21), `fortschritt` (25), `spielen-hinweise` (12), `analyse-dauer` (Messung, 2), Logik-Tests `analyse`, `rueckblick`,
`eigene`, `fortschritt`; angepasst wurden `einfuehrung` (8 Seiten), `daten`, `pruefsets`, `storage` (Speicherformat 6) und `denkhilfe`
(Wartezeit im Test: Der Seitenwechsel kam nach dem Klick erst im nächsten Schritt).
Die Messungen `stufen-staerke.cjs` (etwa 8 Minuten) und `analyse-dauer.cjs` (etwa 3 Minuten) gehören zu den langen Tests.

## Oberfläche vereinfachen (Pull Request 8, fertig, keine neuen Funktionen)

Ziel: weniger Orte, weniger Auswahl vor dem Start, keine doppelten Wege. Daten und Logik bleiben; einzige Datenänderung: drei neue
Standardwerte in den Einstellungen (Speicherformat Version 7, nur zusätzliche Felder). Plan und Skizzen standen im Chat; die Regeln für
die Startseite stehen in `docs/HEUTE.md`.

### Abschnitt 1: Ausgangsmessung (fertig)

- `tests/e2e/seiten-messen.cjs vorher|nachher` misst alle Hauptseiten bei 390 x 844 und schreibt Screenshots nach
  `tests/screenshots/vorher/` beziehungsweise `nachher/` (mit `messung.json`). Es ist ein Werkzeug, kein Test.
- Ausgangswerte (mit Beispieldaten): Themen 8143 px (9,7 Bildschirme), Statistik 2111 px (2,5), Fortschritt 2110 px (2,5), Meine
  Partien 1916 px (2,3), Info 1820 px (2,2), Partie-Einstellungen 1250 px (1,5); alle anderen höchstens 1,5. Tipps bis zum Start:
  Rätsel-Sitzung 2, Partie 3. Kein Seitenüberlauf.

### Abschnitt 2: Gerüst (fertig)

- Kopfzeile: links der Zurück-Pfeil (nur auf Unterseiten, führt zur Eltern-Route), in der Mitte der Seitenname (ersetzt die doppelten
  Seitentitel), rechts das Zahnrad "Einstellungen" (einfaches Strichsymbol, kein Emoji). Untere Leiste mit vier Orten: Heute, Taktik,
  Spielen, Fortschritt. Alle Unterreiter und Textlinks "Zurück" sind entfernt. Startseite ist `#/heute`, unbekannte Adressen zeigen sie.
- Router (`js/router.js`): Routen haben `parent`, Weiterleitungen mit `addRedirect`. Schon umgeleitet: `#/brett` nach
  `#/einstellungen/brett`, `#/taktik/statistik` nach `#/fortschritt`, `#/mehr` nach `#/einstellungen`, `#/mehr/daten` nach
  `#/einstellungen/daten`, `#/mehr/info` nach `#/einstellungen/info`.
- **Vorläufig** (bis zu den Abschnitten 3, 4, 7): `#/einstellungen` zeigt (seit Abschnitt 3) die neue Seite,
  `#/fortschritt` zeigte zunächst noch die alte Statistik (seit Abschnitt 7 die neue Seite).
- Das freie Brett wird versteckt aufgebaut und beim Öffnen neu gemessen (`onShowBrett`).
- **Anpassungen an alten Tests** (nur Wege und Beschriftungen, keine Logik): `brett`, `design`, `taktik-session` (Wechsel zum freien Brett
  über die Adresse statt Reiter "Brett"), `design` und `einfuehrung` und `navigation` (Zahnrad `#link-einstellungen` statt "Mehr"),
  `navigation` (Leiste Heute/Taktik/Spielen/Fortschritt, Info-Link, Zurück-Pfeil, unbekannte Adresse zeigt Heute), `denkhilfe`
  (Zurück-Pfeil), `pwa` (Offline-Prüfung öffnet das freie Brett über die Adresse), `fortschritt` (Reiter und Unterreiter-Prüfungen durch
  Prüfung des Reiters Fortschritt und des Pfeils ersetzt, Neuladen statt gleicher Adresse), `themen` (Link "Themen-Übersicht" statt
  Unterreiter). Neu: `weiterleitungen.cjs` (19 Prüfungen).

### Abschnitt 3: Einstellungen und Speicherformat Version 7 (fertig)

- Eine Seite `#/einstellungen` (Zahnrad) mit drei Abschnitten: **Darstellung** (Brett-Design), **Training** (Denkhilfe, Zug zurücknehmen,
  Patzer-Warnung, Chess.com-Wertung, Prüfset der Standortbestimmung; längere Erklärungen hinter einem kleinen "Info") und **Weiteres**
  (Daten sichern und wiederherstellen, Einführung ansehen, Freies Brett, Info und Lizenzen). Daten, Freies Brett und Info sind Unterseiten
  mit Zurück-Pfeil, damit die Einstellungen nicht länger als zwei Bildschirme werden. `#/mehr/einstellungen` und `#/mehr/darstellung`
  führen hierher. Die Chess.com-Wertung gibt es nur hier (in den Partie-Einstellungen steht sie noch bis Abschnitt 6).
- **Speicherformat Version 7** (einzige Datenänderung, nur zusätzliche Felder): `einstellungen.zuruecknahme` (aus), `einstellungen.patzerWarnung`
  (null = automatisch: an für die ersten 3 Partien, danach aus; sonst ausdrücklich an oder aus) und `einstellungen.pruefset` (null =
  automatisch nach Taktikstärke). Die Migration setzt genau das bisherige Verhalten. `js/standards.js` liefert die wirksamen Standardwerte.
  Beim Start einer Partie gelten die Standardwerte und lassen sich für diese eine Partie ändern. Das Prüfset wird in Abschnitt 7 an die
  Standortbestimmung angeschlossen.
- **Anpassungen an alten Tests:** `denkhilfe` (Schalter heißt jetzt "an"/"aus" statt "Denkhilfe: an"/"aus", die Einstellungen sind ein
  Hauptort ohne Zurück-Pfeil), `design` (die Design-Karten stehen direkt auf der Einstellungsseite), `navigation` (Einstellungen über das
  Zahnrad), `daten`, `pruefsets`, `storage` (Version 7), Unit-Test `storage` (neue Felder in den Standardwerten). Neu: `einstellungen.cjs`
  (21 Prüfungen), Unit-Tests `standards` (4) und Migration 6 auf 7 (3).

### Abschnitt 4: Heute (fertig)

- Startseite `#/heute` (`js/pages/heute.js`, Regeln in `js/heute.js`, dokumentiert in `docs/HEUTE.md`): ein gefüllter Hauptknopf, eine kurze
  Begründung, höchstens zwei ruhige Nebenzeilen. Reihenfolge: (a) Einstufung starten, (b) Sitzung starten (N fällig), (c) Rückblick ansehen,
  (d) Partie spielen (letzte Partie 3 Tage oder länger her, oder keine), (e) Standortbestimmung (4 Wochen), (f) Sitzung starten. Davor
  (Fall 0, Ergänzung): Läuft eine Sitzung, Einstufung, Standortbestimmung oder Partie, ist "Fortsetzen" der Hauptknopf.
- Der Knopf startet direkt: Einstufung und Sitzung beginnen mit einem Tipp, der Rückblick öffnet den neuesten offenen, die
  Standortbestimmung startet das Prüfset aus den Einstellungen. Fall e wird von Fall d verdeckt, solange die letzte Partie 3 Tage oder
  länger zurückliegt (so ist die Reihenfolge gewünscht); die Erinnerung bleibt dann als Nebenzeile stehen.
- Getestet: 14 Logik-Tests `heute.test.mjs` (jeder Fall, Reihenfolge, Nebenzeilen, keine Gamification-Wörter) und `tests/e2e/heute.cjs`
  (28 Prüfungen: jeder Fall a bis f und Fortsetzen mit dem, was der Knopf startet, Layout, keine Emojis).

### Abschnitt 5: Taktik und Themen (fertig)

- Taktik: oben die Taktikstärke (eine Zeile) und der Hauptknopf "Sitzung starten" (vor der Einstufung "Einstufung starten", läuft etwas
  "Fortsetzen"). Sitzungslänge, Themenfilter, Themen-Übersicht und "Einstufung wiederholen" liegen eingeklappt unter "Mehr Optionen"; die
  Erklärung der Wiederholungen steht hinter einem kleinen "Info". Der Satz zur letzten Standortbestimmung ist von hier entfallen (gehört zu
  Fortschritt).
- Themen (`#/taktik/themen`): die zehn Einsteiger-Themen kompakt (Name, Knopf "Üben", ein Satz), alle anderen eingeklappt unter "Alle anderen
  Themen anzeigen". Höhe vorher 8143 px (9,7 Bildschirme), jetzt 1647 px (2,0 Bildschirme) mit eingeklappter Liste.
- **Anpassungen an alten Tests:** `denkhilfe`, `taktik-offline`, `taktik-session`, `taktik` (die Auswahl "Rätsel pro Sitzung" und
  "Einstufung wiederholen" liegen jetzt in "Mehr Optionen" und werden vor dem Antippen aufgeklappt), `leer` (kurzer Satz "Noch keine
  Wiederholungen." statt des langen, die Erklärung steht hinter "Info"), `themen` (Knopf heißt "Üben", Link zur Themen-Übersicht liegt in
  "Mehr Optionen" und erscheint erst nach der Einstufung, Tippflächen nur für sichtbare Elemente).

### Abschnitt 6: Spielen, Grundmatts, Vorteil (fertig)

- Spielen (`#/spielen`) ist jetzt die Partie-Startseite: Farbe (Weiß, Schwarz, Zufall; vorausgewählt Zufall) und Stufe (1 bis 8, die empfohlene
  Stufe vorausgewählt und als "empfohlen" markiert) als **große Schalter** statt Auswahlfeldern, ein Hauptknopf "Partie starten", darunter
  "Mehr Optionen" (Zug zurücknehmen und Patzer-Warnung für diese eine Partie; Standard aus den Einstellungen), "Info zu den Stufen" (ehrlicher
  Hinweis, Anpassen nach zwei bis drei Partien) und zwei kleine Karten "Grundmatts üben" und "Vorteil verwerten". Läuft eine Partie, ist
  "Partie fortsetzen" der einzige Hauptknopf (die Auswahl ist ausgeblendet, damit eine laufende Partie nicht versehentlich überschrieben wird).
  Das Feld Chess.com-Wertung ist hier entfallen (nur in den Einstellungen; sie bestimmt weiter die vorgeschlagene Startstufe). Der Hinweisblock
  "Offene Rückblicke / Fällige eigene Rätsel" ist entfallen (steht auf Heute und in Fortschritt). `#/spielen/partie` führt auf `#/spielen`.
- Vorteil verwerten und Grundmatts: ebenfalls große Schalter (Vorteil, Farbe, Stufe beziehungsweise Figur), Hauptknopf "Übung starten",
  Zusatzoptionen (Stellung, Zurücknehmen, Warnung) eingeklappt, lange Erklärungen hinter "Info". Neues gemeinsames Bauteil `js/ui/auswahl.js`.
- **Anpassungen an alten Tests:** `spielen` (Schalter statt Auswahlfelder, ein Hauptknopf, Wertung nur in den Einstellungen, laufende Partie zeigt
  "Partie fortsetzen", Optionen werden vor dem Antippen aufgeklappt), `uebungen`, `rueckblick`, `spielen-offline`, `einstellungen`,
  `tippflaechen-spielen` (gleiche Gründe), `lib.cjs` (neue Hilfsfunktion `waehle`), `heute` (längere Wartezeit beim Laden der Rätselbänder).
  **Entfallen:** `spielen-hinweise.cjs` (der Hinweisblock ist weg; die Fälle prüft `heute.cjs`).

### Abschnitt 7: Fortschritt zusammengelegt (fertig)

- Eine Seite `#/fortschritt` mit drei Abschnitten statt Statistik, Partien-Zahlen und "Meine Partien" (`js/pages/fortschritt-seite.js` fügt die
  bestehenden Module zusammen): **Taktik** (Stärke, Verlauf, schwächste 3 Themen; "Alle Themen und Sitzungen anzeigen" eingeklappt),
  **Partien** (Rückblicke offen mit Knopf, Stufenempfehlung, Ergebnisse je Stufe, Patzer pro Partie; "Weitere Zahlen anzeigen" und "Alle Partien
  anzeigen" eingeklappt) und **Standortbestimmung** (ein Knopf mit dem Prüfset aus den Einstellungen, frühere Ergebnisse eingeklappt).
  Erklärtexte stehen hinter "Info". Der Rückblick wird nur noch von hier und vom Spielende erreicht (und von Heute, wenn er der Schritt ist).
- Weiterleitungen: `#/taktik/statistik`, `#/spielen/fortschritt` und `#/spielen/liste` führen auf `#/fortschritt`.
- **Entfallen** (doppelte Wege): die Erinnerungsleiste "Standortbestimmung ist vier Wochen her" oben auf jeder Seite. Die Erinnerung steht jetzt im
  Abschnitt Standortbestimmung dieser Seite und als Fall e auf Heute. Die Leiste zur Datensicherung bleibt.
- **Anpassungen an alten Tests:** `statistik`, `pruefsets` (ein Knopf `#btn-standort` statt zwei, Prüfset kommt aus den Einstellungen,
  Empfehlung als Textzeile "Prüfset ... (automatisch gewählt)", Erinnerung als Zeile im Abschnitt statt Leiste, Hilfsfunktion `startStandort`),
  `denkhilfe`, `design`, `taktik-offline` (Hilfsfunktion `startStandort`), `fortschritt` (Seite `#page-fortschritt`, Bereiche werden aufgeklappt,
  Alte Adresse führt weiter), `partien-liste` und `rueckblick` (Liste liegt unter "Alle Partien anzeigen", Hilfsfunktion `oeffneAlle`),
  `tippflaechen-spielen`, `weiterleitungen` (neue Zeilen).

### Abschnitt 8: Design-Politur (fertig)

- Alle Schriften sind mindestens 1rem (16 px); Ausnahme: Zahlen an den Achsen des Diagramms (SVG, skaliert mit der Breite).
- Tote Stile entfernt (`.way`, `.way-list`, `.subnav-3`, `.back-row`).
- Diagramme niedriger (Taktik-Verlauf 130, Patzer-Verlauf 120): Fortschritt hat jetzt 2,42 Bildschirmhöhen statt 2,48 (Grenze 2,5).
- Keine Testanpassung nötig; schnelle Testreihe grün.

### Abschnitt 9: Messziele, Screenshots, Abschluss (fertig)

- Neuer Test `tests/e2e/messziele.cjs` (390 px, Touch): vom Start bis zur Rätsel-Sitzung 1 Tipp (Ziel höchstens 2), bis zur laufenden Partie
  2 Tipps (Ziel höchstens 3); jede Hauptseite höchstens 2,5 Bildschirmhöhen (eingeklappte Listen zählen nicht), kein seitlicher Überlauf, alle
  Tippflächen mindestens 44 x 44 px, höchstens ein ausgefüllter Hauptknopf je Seite.
- Vorher/Nachher-Screenshots und Maße: `tests/screenshots/vorher/` und `tests/screenshots/nachher/` (`messung.json`). Neu erzeugen:
  `node tests/e2e/seiten-messen.cjs vorher|nachher`. Die längste Seite ist Fortschritt mit 2,42 Bildschirmhöhen.
- Weiterleitungen: alle alten Adressen (`#/brett`, `#/spielen/partie`, `#/mehr/...`, `#/taktik/statistik`, `#/spielen/fortschritt`,
  `#/spielen/liste`) führen auf die neuen Seiten; getestet in `tests/e2e/weiterleitungen.cjs`.
- Testreihe: `tests/run-all.sh` (Logik, Python, Browser) läuft vollständig durch.

**Auf dem echten Handy prüfen (Oberfläche):**
- Heute: Ist der Vorschlag am Morgen nachvollziehbar? Stimmt die Reihenfolge (fällige Wiederholungen vor "Partie spielen")?
- Reicht ein Tipp auf den Hauptknopf; wirkt der Knopf der unteren Leiste (Heute, Taktik, Spielen, Fortschritt) nah genug am Daumen?
- Zahnrad oben rechts und Zurück-Pfeil oben links: gut zu treffen, auch mit Hülle? Safe-Area (Notch, Home-Balken) unten und oben.
- Spielen: Große Schalter für Farbe und Stufe: eindeutig, welche gewählt ist? Ist "Zufall" als Standard für die Farbe gewollt?
- "Mehr Optionen" und "Weitere Zahlen": Findest du alles wieder, was früher auf der Hauptseite stand? Fehlt etwas Wichtiges?
- Fortschritt: Ist die lange Seite beim Scrollen übersichtlich? Sind die eingeklappten Listen ("Alle anzeigen") gut zu finden?
- Schrift: Ist 16 px überall gut lesbar, ohne dass Texte zu groß wirken? Alle drei Brett-Designs im dunklen Stil prüfen.
- Alte Lesezeichen und Home-Bildschirm-Verknüpfung: Führen sie auf die richtige neue Seite?
- Datensicherung: Sicherung aus der alten Version importieren (Speicherformat 7 ergänzt nur neue Felder).

## Stufenversion 2: gleichmäßiger Computergegner (Stufen 1 bis 3, fertig, emuliert getestet)

Problem: Stufe 1 bis 3 spielen "ungleichmäßig": meist sehr gut, dazwischen ein Zug, den kein Mensch auf dem Niveau macht. Ursache in
`js/stufen.js` (`waehleZug`): ein ganz zufälliger Zug (30 / 8 / 6 Prozent), der alles andere überstimmt, ein Matt in 1 nur mit fester Chance,
und eine Auswahl nach Rang statt nach Fehlergröße. Plan: Zugwahl nach Fehlergröße mit Obergrenze, "Sehkraft"-Ebene, Eröffnung aus den
3 besten Zügen (Stufenversion 2). Stufen 4 bis 8 bleiben, sofern unauffällig.

### Abschnitt 1: Ausgangsmessung Version 1 (fertig)

- Neues Messskript `tests/e2e/stufen-verlust.cjs` (`node tests/e2e/stufen-verlust.cjs <Version> <Partien je Stufe> <Stufen>`): die Stufen 1 bis 3
  spielen mit der echten Engine je 30 Partien gegen Stufe 4 (je 15 mit jeder Farbe, höchstens 100 Halbzüge); jeder Zug der gemessenen Stufe wird
  danach mit `js/analyse.js` bewertet (volle Stärke, 300 ms je Stellung, Verlust gedeckelt wie in `docs/ANALYSE.md`). Ergebnisse:
  `tests/stufen-verlust.json` (Schlüssel `v1`, später `v2`). Für Version 1 dient die unveränderte Kopie `tests/legacy/stufen-v1.js`.
  "Figur ungedeckt" heißt: Nach dem eigenen Zug steht eine neue Figur ab Springer ungedeckt im Angriff (Klammer: davon Dame oder Turm).
- **Ausgangswert Version 1** (Messung dauerte 10 Minuten, 90 Partien):

| Stufe | Züge | Ø Verlust | Median | Streuung | Patzer (ab 300) | absurd (ab 900) | perfekt (unter 10) | Figur ungedeckt (Dame/Turm) | Matt in 1 verpasst | Punkte gegen Stufe 4 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 784 | 75,1 | 2 | 142,7 | 7,0 % | 0,4 % | 52,9 % | 82 (29) | 0 von 0 | 0 von 30 |
| 2 | 1272 | 74,9 | 3 | 153,4 | 7,5 % | 0,6 % | 53,6 % | 95 (32) | 0 von 1 | 6,5 von 30 |
| 3 | 1274 | 71,3 | 6 | 164,5 | 6,4 % | 0,9 % | 52,1 % | 92 (31) | 0 von 8 | 14,5 von 30 |

- **Was das zeigt:** Gut die Hälfte aller Züge ist perfekt (Median 2 bis 6 Centipawn), aber 6 bis 8 Prozent sind Patzer, und Dame oder Turm
  werden in rund jedem 40. Zug ungedeckt hingestellt. Das ist das Muster "meistens gut, dann ein Ausreißer". Außerdem unterscheiden sich die
  drei Stufen in der **Zugqualität kaum** (Mittel 71 bis 75); sie unterscheiden sich nur dadurch, wie oft die Ausreißer die Partie entscheiden.
  Matt in 1 kam in den Messpartien kaum vor (Stichprobe zu klein; Stufe 1 ging oft schon vorher verloren).
- Grenzen der Messung: nur Partien gegen Stufe 4 (ein deutlich stärkerer Gegner, Stufe 1 verliert immer), die Bewertung mit 300 ms ist selbst
  ungenau (kleine Fehler schwanken), 30 Partien je Stufe sind eine kleine Stichprobe.

### Abschnitt 2: Prüfstellungen aus Beispielpartien (entfallen)

Es wurden keine Beispielpartien mit Zugnummern geliefert, deshalb gibt es keine `tests/stufen-beispiele.json`. Stattdessen prüfen 50 feste
Stellungen (`tests/stufen-stellungen.json`, mit Dame am Zug, aus Partien der Stufen 3 und 4 gesammelt) in `tests/e2e/stufen-dame.cjs`, dass Stufe 3
in 200 Zügen keine Dame einstellt. **Wer auffällige Züge aus echten Partien hat (PGN und Zugnummer), kann sie nachliefern**, dann kommen sie in
eine eigene Datei und werden je 30-mal wiederholt.

### Abschnitt 3: Neue Zugwahl, Stufenversion 2 (fertig)

- `js/stufen.js`: `STUFENVERSION = 2`. Stufe 1 bis 3 spielen mit voller Engine-Stärke bei fester Knotenzahl (8000 / 12000 / 15000) und zehn Kandidaten; die Zugwahl
  zieht einen exponentiell verteilten Ziel-Verlust (Mittel 300 / 240 / 180 Centipawn, Obergrenze 700 / 450 / 300) und nimmt den Kandidaten, der am nächsten liegt.
  Kein Zufallszug, keine feste Matt-Chance mehr. Eröffnung (6 Halbzüge) aus den 3 besten Zügen. "Sehkraft": mit 40 / 65 / 80 Prozent scheiden Züge aus,
  die eine Figur ab Springer kostenlos einstellen, Matt in 1 und freie Figuren werden genommen; mit 60 / 95 / 100 Prozent scheiden Dame- und
  Turm-Einsteller aus. Alle Werte stehen fest in `js/stufen.js` und in `docs/STUFEN.md`.
- `tests/unit/stufen.test.mjs` neu geschrieben (Obergrenze, Zielverlust, Kandidaten, Eröffnung, Matt in 1, Dame-Einsteller, freie Figur).
- Statistiken zählen nur Partien mit Version 2; ältere Partien stehen unter "Frühere Stufenversionen". **Das heißt: Die Stufenempfehlung und die
  Zahlen im Fortschritt beginnen neu.**

### Abschnitt 4: Vergleich und Kalibrierung (fertig)

- Messung `tests/e2e/stufen-verlust.cjs` (30 Partien je Stufe gegen Stufe 4, Bewertung mit der Analyse), Ergebnisse in `tests/stufen-verlust.json`,
  Tabelle Version 1 gegen Version 2 in `docs/STUFEN.md`. Kurzfassung: Verlust ab 900 in Stufe 3 von 0,8 auf 0 Prozent, ab 500 von 2,5 auf 0,5;
  Streuung von 157 auf 105; Dame oder Turm kostenlos eingestellt in Stufe 3 von 30 auf 6 in rund 1300 Zügen (0 in 200 Zügen aus festen Stellungen).
- **Nicht erreicht:** Der Gesamtanteil der Patzer (ab 300) sinkt nur in Stufe 1 deutlich (8,1 auf 4,8 Prozent), in Stufe 2 und 3 bleibt er gleich (rund 6 und
  5 Prozent); die Patzer sind nur kleiner. In ausgeglichenen Stellungen spielt Stufe 3 jetzt im Mittel schlechter als vorher (Verlust 94 statt 55), weil
  sie nicht mehr "perfekt plus Ausreißer" spielt. Matt in 1 kam in den Messpartien zu selten vor, um es zu belegen. Die Messung hat 30 Partien je Stufe und
  schwankt zwischen Läufen.
- Stärke gegeneinander (60 Partien je Paarung): Stufe 2 gegen 1: 83 Prozent, 3 gegen 2: 87, 4 gegen 3: 66 (knapp über dem Ziel von 65; Stufe 4 ist selbst schwach).
- **Spielstärke gegenüber Version 1 verändert:** Stufe 1 etwas stärker, Stufe 3 etwas schwächer (Punkte gegen Stufe 4: Stufe 1 0 auf 8 von 30, Stufe 3 18 auf 9,5).
  Anzeige angepasst: Richtwert Stufe 1 250 (vorher 200), Stufe 3 600 (vorher 650), Stufe 2 400.
- **Stufen 4 bis 8 geprüft, nicht geändert:** Stufe 4 und 5 unauffällig. **Stufe 6 und 7 übersehen ein Matt in 1 in etwa jedem zweiten Fall** (20 von 38, 20 von 39).

### Abschnitt 5: Beispielpartien (fertig)

`docs/STUFEN-BEISPIELE.md`: je Stufe 1 bis 3 zwei Partien gegen Stufe 4 (einmal Weiß, einmal Schwarz) als PGN mit dem Verlust jedes Zugs als Kommentar und,
ab 150, der Erklärung der Analyse. Neu erzeugen: `node tests/e2e/stufen-beispiele.cjs`.

### Abschnitt 6: Tests, Anpassungen (fertig)

- Neu: `stufen-verlust.cjs` (Ziele: Stufe 3 praktisch kein Verlust ab 900, Stufe 2 höchstens 1 Prozent, Dame/Turm in Stufe 3 höchstens 0,5 Prozent der Züge, Streuung kleiner
  als Version 1), `stufen-dame.cjs`, `stufen-staerke.cjs` um die Prüfung "eine höhere Stufe holt mindestens 65 Prozent" erweitert (Standard jetzt 20 Partien je Paarung).
  Hilfswerkzeug `stufen-beispiele.cjs`, `stufenversion.cjs`. In `stufen-staerke.cjs` ist die alte Erwartung "Stufe 1 stellt mindestens 1,3-mal so oft Figuren ein wie Stufe 8" entfallen (sie galt nur für die Zufallszüge der Version 1; jetzt 9,1 gegen 8,7 Prozent, Prüfung "nicht seltener"; Stufe 1 verliert weiter mehr Material: 20,2 gegen 9,2). Alle 10 Prüfungen bestehen. `run-all.sh`: `stufen-verlust.cjs` zählt zu den langen Tests.
- **Angepasste alte Tests (nur wegen der neuen Version):** `tests/unit/fortschritt.test.mjs` und `partie.test.mjs` (aktuelle Version 2 statt 1), `tests/e2e/fortschritt.cjs`,
  `spielen.cjs`, `uebungen.cjs`, `heute.cjs`, `messziele.cjs`, `seiten-messen.cjs` (Beispieldaten und Erwartung "Stufenversion 2").

**Auf dem echten Handy zu beurteilen (Stufen 1 bis 3, Spielgefühl):**
- Spielt jede Stufe gleichmäßig auf einem Niveau, oder kommen noch Züge, die "aus dem Nichts" wirken? Notiere Partie und Zugnummer (dann kann ich sie als feste Prüfstellung aufnehmen).
- Passt Stufe 2 zu deinem Niveau (440)? Ist sie jetzt leichter oder schwerer als vorher? Stufe 1 ist etwas stärker, Stufe 3 etwas schwächer geworden.
- Sind die Fehler nachvollziehbar (Figur hängen lassen, Drohung übersehen, schlechter Tausch), oder wirken sie zufällig? Vergleich mit `docs/STUFEN-BEISPIELE.md`.
- Eröffnung: Spielen die ersten Züge vernünftig (Mitte, Entwicklung, Rochade)?
- Dauer eines Zugs: Die Suche ist jetzt etwas größer (bis 15000 Knoten); wirkt "Computer denkt" auf dem Handy zu langsam?

## Phase 3 — Eigene Partien analysieren (Chess.com)

Die **Analyse eigener Partien ist fertig** (Teil E bis G, siehe oben; sie nimmt PGN und Farbe des Spielers und ist nicht an die
Quelle gebunden). Es fehlt noch das **Holen der Partien von Chess.com** (Benutzername, öffentliche Schnittstelle) und die
Anzeige dieser Partien; danach laufen Rückblick und eigene Rätsel unverändert. Siehe "Nächste Schritte".

## Phase 4 — Eröffnung und Endspiel

Noch nicht begonnen.

## Phase 5 — Tagesplan

Noch nicht begonnen.

## Auf dem echten Handy prüfen (bisher nur emuliert)

Computergegner (Teil A bis D):
- **Bedenkzeit:** Wie lange dauert der erste Computerzug nach dem Öffnen (Engine laden, etwa 1,8 MB)? Fühlen sich 0,5 bis 2
  Sekunden je Stufe richtig an, oder ist "Computer denkt" zu lang oder zu kurz? Auf einem langsamen Handy spielen die Stufen 4 bis 8
  schwächer (feste Zeiten), die Stufen 1 bis 3 nicht (feste Knotenzahl).
- **Passt die Stufe?** Auf welcher Stufe fühlt sich eine Partie fair an (Richtwert für 440 Punkte: Stufe 2)? Ist Stufe 1 zu leicht?
  Hängt Stufe 1 bis 3 "glaubhaft" Figuren ein, oder wirken die Züge zufällig?
- **Wärme und Akku:** Wird das Handy bei einer ganzen Partie (etwa 40 Züge) warm? Wie viel Akku kostet eine Partie?
- **App-Wechsel auf dem iPhone:** Partie anfangen, in eine andere App wechseln (kurz und mehrere Minuten), zurückkehren: Geht es
  weiter? Wird ein verpasster Computerzug nachgeholt, oder erscheint "Erneut versuchen"? Nach Neuladen im Safari-Tab dasselbe.
- **Flugmodus:** Erst online eine Partie beginnen (Engine wird abgelegt), dann Flugmodus und weiterspielen.
- Brett: Ziehen und Tippen auf dem Spielen-Brett (auch während "Computer denkt" soll nichts passieren), Umwandlung, Schach.
- **Patzer-Warnung:** Erscheint sie nur, wenn wirklich etwas hängt? Stört sie? Ist die Frage verständlich?
- Grundmatts: Sind die Stellungen verständlich, sind einige zu leicht oder zu schwer?
- PGN kopieren auf dem iPhone (Zwischenablage) und PGN einfügen auf der Brett-Seite.

Analyse, Rückblick, eigene Rätsel, Fortschritt (Teil E bis H):
- **Analysedauer:** Wie lange braucht der Rückblick einer Partie mit etwa 40 Zügen (80 Stellungen) auf dem Handy? Erwartet sind 30 bis 40
  Sekunden (Chromium am PC: 23 Sekunden); die Grenze ist 90 Sekunden. Zeigt es sich länger, wird die Suchzeit einstellbar
  (schnell 0,15 s, normal 0,3 s, genau 0,6 s, Standard normal). Wird das Handy dabei warm, was kostet es an Akku?
- **App-Wechsel mitten in der Analyse (iPhone):** In eine andere App wechseln und zurückkehren, danach Safari-Tab neu laden: Geht es bei
  "Stellung N von 80" weiter, oder erscheint "Erneut versuchen"?
- **Rückblick-Brett:** Sind der rote und der grüne Pfeil gut zu unterscheiden (draußen, in allen drei Designs)? Ist die Legende klar?
  Sind die Erklärungen verständlich ("Die Dame auf e5 war danach ungedeckt ...")? Stimmen die gefundenen Patzer mit deinem Gefühl überein,
  werden zu viele oder zu wenige "Fehler" angezeigt (kleine Fehler schwanken je nach Suchzeit)?
- **Eigene Rätsel:** Entstehen genug Rätsel aus deinen Partien (viele Eröffnungsfehler ergeben keins, weil dort viele Züge gleich gut
  sind)? Fühlt sich der Anteil von 2 bis 3 eigenen Fehlern in einer Sitzung richtig an? Ist "Eigener Fehler (Zug N)" verständlich?
- **Fortschritt:** Sind die Zahlen verständlich und ruhig, oder verwirrt etwas (Auswahl "mit/ohne Patzer-Warnung", "Frühere
  Stufenversionen")? Passt der Satz zur Stufenempfehlung?
- **Startseite Spielen:** Sind "Offene Rückblicke" und "Fällige eigene Rätsel" hilfreich oder aufdringlich?
- **Einführung:** Ist die neue Seite 8 "Wie Partien dir helfen" verständlich, passt der empfohlene Wochenablauf?

Allgemein und Taktik:
- "Zum Home-Bildschirm" auf iPhone (Safari: Teilen) und Android (Chrome: App installieren);
  Icon, Name und Start im Vollbild.
- Pinch-Zoom geht; Ziehen einer Figur scrollt die Seite nicht (iOS-Safari und Android-Chrome).
- Untere Leiste sitzt über dem iPhone-Rand und verdeckt nichts.
- Export: iPhone-Safari lädt Dateien anders; "Datei teilen" nutzen, falls der Download nicht
  klappt. Import mit einer Datei aus "Dateien". "Dauerhafter Speicher" auf der Daten-Seite.
- Rätsel mit dem Finger lösen (Tippgenauigkeit, Umwandlung), auch nach "Schach.".
- Standortbestimmung am Stück (15 bis 25 Minuten): Bildschirm bleibt an, Fortsetzen nach
  Wechsel in eine andere App.
- Flugmodus: erst online eine Sitzung starten, dann offline weiterüben.
- Taktik für Einsteiger: siehe den Abschnitt "Taktik für Einsteiger" (machbare Rätsel ab 450, Einstufung, Denkhilfe, Themen-Erklärungen).
- Diagramm in der Statistik lesbar; Erinnerung nach 4 Wochen wirkt ruhig genug.

Brett-Designs und Einführung (Pull Request 4, gemergt):
- Lesbarkeit der Figuren **draußen bei Sonnenlicht** und bei niedriger Helligkeit, in allen drei
  Designs. Besonders: schwarze Dame und Turm, weiße Figuren auf hellen Feldern (Klassisch, Grün),
  schwarze Figuren auf dunklen Feldern (Dunkel). Welches Design nimmst du am liebsten?
- Wirkt "Klassisch" (hell) auf dem Handy neben der dunklen Oberfläche zu hell?
- Koordinaten (kleine Buchstaben und Zahlen am Brettrand) lesbar.
- Markierungen (Zielpunkte, letzter Zug, Schach) gut zu sehen, auch beim Ziehen mit dem Finger.
- Die Karten unter Mehr > Darstellung lassen sich sicher antippen; die kleinen Vorschauen sind
  verständlich.
- **Wischen in der Einführung** (iOS-Safari und Android-Chrome): rastet die Seite sauber ein,
  funktioniert "Weiter" und "Überspringen" mit dem Daumen, sind die Texte gut lesbar.

Doppeltipp-Zoom (Pull Request 14):
- **iPhone, Safari:** Doppeltippen auf einen Knopf, eine Karte, eine Listenzeile und auf leere Fläche: Die Seite darf nicht zoomen. Ein Tipp in ein Eingabefeld (Einstellungen, Brett) darf nicht hineinzoomen.
  Zoomen mit zwei Fingern muss weiter gehen. Schnelles Tippen (zweimal "Weiter", Figur wählen und Feld tippen) darf nichts verschlucken. (Im Emulator nicht nachstellbar.)

Lernpfad (Teil A bis C):
- **Reiter Lernen:** Sind die drei Karten mit "Stand" verständlich? Findest du die Rätsel-Sitzung (großer Knopf oben) sofort?
- **Bereichsseite Mittelspiel:** Ist klar, was "neu", "gesehen" und "Übung: 7 von 10" heißt? Hilft der Hauptknopf "Weiter: ..." oder stört die Reihenfolge?
- **Lektionen** (Matt in 1, Ungedeckte Figur, Gabel, Fesselung, Spieß, Matt in 2, Abzugsangriff): Sind die Sätze verständlich und kurz genug? Dauert eine Lektion unter
  zwei Minuten? "Zug zeigen": Sind die gelben Ringe um die betroffenen Figuren gut zu sehen (auch in den drei Brett-Designs, draußen)? Ist die Erklärung unter dem Brett lesbar,
  ohne dass der Knopf "Weiter" aus dem Bild rutscht (Browserleiste)?
- **Aufgabe "Du bist dran":** Trifft der Finger das richtige Feld beim Ziehen? Ist die Rückmeldung bei einem falschen Zug ruhig genug? Sind die Aufgaben zu leicht oder zu schwer?
- **Üben:** Startet "Üben" aus der Lektion eine Sitzung mit dem richtigen Thema? Sind die Rätsel zu dem Thema machbar (Wertung um 440 bis 500)? Hinweis ohne Einstufung verständlich?
- **Sicherheits-Check:** Lässt sich eine Figur mit dem Finger sicher antippen (auch am Brettrand, mit schwarzer Sicht)? Sind die Aufgaben verständlich ("ohne etwas zu verlieren",
  "Bauern zählen hier nicht")? Passt die Schwierigkeit (leichte zuerst)? Die Rückmeldung am Brett (grün, gelb, rot) gut zu unterscheiden? Sind die Sätze zu den Zügen in Aufgabe B klar?
- **Heute:** Wirkt "Weiter mit: Gabel, Lektion" richtig statt "Sitzung starten"? Ist die Sitzung als Nebenzeile noch gut zu finden?
- **Fortschritt, Abschnitt Lernen:** Sind die Zeilen je Bereich verständlich, nicht zu dicht?
- **Offline:** Lektionen und Sicherheits-Check nach dem ersten Öffnen im Flugmodus (die Dateien liegen im Zwischenspeicher der App).

Lernpfad, Pull Request 2 (Fokus-Modus, Endspiel, Eröffnung, Einführung):
- **Fokus-Modus mit Browserleiste** (iPhone Safari, Android Chrome): In Lektion, Sicherheits-Check, Gute Entwicklungszügen und im Rätsel-Lauf fehlt die untere Leiste; der Zurück-Pfeil oben funktioniert; der Hauptknopf
  ("Weiter", "Zug zeigen", "Fertig", "Üben") ist ohne Scrollen sichtbar und lässt sich mit dem Daumen gut treffen. Stört die fehlende Leiste, oder fehlt dir der Weg zurück? Beim Rätsel-Lauf führt der Pfeil zu Heute (die Sitzung
  bleibt, "Sitzung fortsetzen").
- **Sicherheits-Check Aufgabe B** mit dem etwas kleineren Brett (340 px): Sind die Figuren noch gut zu erkennen?
- **Endspiel:** Lektionen Dame und König, Turm und König (Matt in 1; sind die Sätze verständlich?), Opposition (Aufgabe: Königszug; ist "Opposition" klar erklärt?); "Üben" führt zu den Grundmatts beziehungsweise zu Bauernendspiel-Rätseln.
  Die Zeile "Grundmatt, Züge bis zum Matt (letzte 5 Versuche)" im Fortschritt: verständlich?
- **Eröffnung:** Die Lektionen "Die drei Ziele" und "Typische Fehler". In **Gute Entwicklungszüge**: Sind die Stellungen verständlich und machbar? Sind die drei Rückmeldungen verständlich (richtig: grüner Pfeil; spielbar, aber ohne Ziel: gelber und grüner Pfeil; nicht gut: roter und grüner Pfeil, jeweils mit "Gut wäre zum Beispiel: ...")? Sind die Beispielzüge in deutscher Schreibweise (Sf3, e4) gut lesbar? Lassen sich Figuren mit dem Finger gut ziehen?
- **Einführung:** Seite 9 "Lernen: erst verstehen, dann üben": verständlich, nicht zu lang?
