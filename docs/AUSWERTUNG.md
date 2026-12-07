# Auswertung: "Woran du arbeiten solltest"

Seite unter `#/fortschritt/arbeiten` (Fortschritt > Partien > "Woran du arbeiten solltest"). Die Rechnung steht ohne DOM in
`js/auswertung.js` (Unit-Tests: `tests/unit/auswertung.test.mjs`), die Seite in `js/pages/auswertung.js`. Es werden keine neuen Daten
gespeichert; alles wird aus den vorhandenen Partien und Rückblicken berechnet.

## Datenbasis

- Nur Partien im Modus "partie" (nicht "Fortsetzung ab Fehler", nicht "Vorteil verwerten"), nur die aktuelle Stufenversion, getrennt nach
  Patzer-Warnung (Auswahl auf der Seite), die letzten 30.
- Davon zählen die Partien mit einem Rückblick der aktuellen Analyseversion. Nur sie fließen in die Arbeitsfelder, Fehlerorte, Ursachen,
  Entwicklung und Eröffnung ein. Die Ergebnisse (Farbe, Stufe) nutzen alle 30 Partien, auch ohne Rückblick.
- Unter 5 Rückblicken: "Noch zu wenig Daten. Spiele noch N Partien und schau dir den Rückblick an." 5 bis 9: Zahlen mit dem Hinweis
  "noch nicht sicher". Ab 10: kein Hinweis.

## Arbeitsfelder (Schwellen in `SCHWELLEN`)

| Feld | Zählung | Erscheint, wenn | Knöpfe |
| --- | --- | --- | --- |
| Figuren eingestellt | Mittel je Partie (Ursache "Figur eingestellt") | mindestens 1,0 | Ungedeckte Figur üben, Sicherheits-Check |
| Drohungen übersehen | Mittel je Partie ("Drohung übersehen"; Matt erlaubt zählt mit) | mindestens 1,0 | Sicherheits-Check |
| Matt oder Angriff verpasst | Mittel je Partie ("Chance verpasst") | mindestens 0,5 | Matt in 1 üben, Matt in 2 üben |
| Vorteil nicht verwertet | Anteil der Partien, in denen du nach einem eigenen Zug mindestens +300 Centipawn standest, die nicht gewonnen wurden | mindestens 30 % und mindestens 2 solche Partien | Vorteil verwerten |
| Eröffnung | Rochade bis Zug 10 (nur Partien mit mindestens 10 eigenen Zügen) und Dame vor Zug 8 gezogen (aus `js/eroeffnungscheck.js`) | Rochade in weniger als 60 % oder Dame früh in mehr als 30 % der Partien, bei mindestens 5 Partien | Lernen > Eröffnung |
| Endspiel | Patzer je Zug im Endspiel gegenüber den übrigen Phasen; Anteil der Partien mit Endspiel, die nicht gewonnen wurden | mindestens 1,5-mal so viele Patzer (bei mindestens 10 Endspielzügen insgesamt), oder mindestens 50 % nicht gewonnen (bei mindestens 3 Partien mit Endspiel) | Lernen > Endspiel |

Rückblicke ohne Bewertung nach jedem Zug (ältere Speicherung) zählen beim Feld "Vorteil" nicht mit.

Sortierung: nach dem relativen Abstand zur Schwelle, (Wert - Schwelle) / Schwelle, größter zuerst; bei Gleichstand gilt die feste Reihenfolge
Figur, Drohung, Chance, Vorteil, Eröffnung, Endspiel. Höchstens 3 Felder. Ist kein Feld über der Schwelle:
"Keine klare Schwäche gefunden. Spiele weiter und schau den Rückblick an."

Der Vergleich beim Endspiel-Faktor rechnet mit ganzen Zahlen, damit "genau 1,5-mal" nicht an Rundung scheitert.

## Weitere Abschnitte (alle aufklappbar, "Zahlen anzeigen")

- **Wo die Fehler passieren:** Patzer und Fehler je Partie nach Phase (Eröffnung bis Zug 10, Mittelspiel, Endspiel mit höchstens 6 Figuren ohne Bauern
  und Könige, wie in `js/analyse.js`). Dazu der Mittelwert der Zugnummer des ersten Patzers, nur über Partien mit Patzer.
- **Warum Fehler passieren:** je Ursache die Anzahl und der Mittelwert je Partie; einfache Balken (Länge relativ zur größten Ursache), die Zahl steht daneben.
  "Matt verpasst" ist ein Teil der verpassten Chancen und wird getrennt gezeigt ("Chance verpasst" ohne Matt).
- **Ergebnisse:** nach Farbe und nach Stufe, nur Anzahl gewonnen, remis, verloren; kein Prozent-Ranking. Unter 10 Partien mit Hinweis.
- **Entwicklung:** Patzer je Partie, Mittel der letzten 5 gegen die 5 davor, erst ab 10 Rückblicken; sachlicher Text ohne Wertung.
- **Eröffnung:** die vier Prüfungen des Eröffnungs-Checks als Anteil der Partien. Rochade und Entwicklung zählen nur Partien mit mindestens 10 eigenen Zügen.
- **Ehrlicher Hinweis:** was die Zahlen nicht sagen können (Computergegner, wenige Partien, kurze Analyse, keine Chess.com-Partien).

Von Fortschritt wurden die Zahlen nach Stufe, Phase und Art sowie die Rochade-Quote hierher verlegt; Fortschritt verlinkt auf diese Seite.
