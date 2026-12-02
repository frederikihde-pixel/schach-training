# Analyse und Rückblick (Analyseversion 2)

Die Analyse steht in `js/analyse.js` (Rechenlogik und Ablauf, ohne Oberfläche) und `js/rueckblick.js`
(Steuerung: starten, speichern, fortsetzen). Sie ist von der Quelle unabhängig: Eingabe sind ein PGN oder Züge und die
Farbe des Spielers. So lässt sie sich später für Partien von Chess.com wiederverwenden.

## Ablauf

1. Jede Stellung der Partie (vor dem ersten Zug bis nach dem letzten) wird nacheinander von der Engine gesucht:
   **0,3 Sekunden je Stellung**. Stellungen, in denen der Spieler am Zug ist, mit **MultiPV 3** (die drei besten
   Züge), alle anderen mit MultiPV 1. Endstellungen (Matt, Remis) brauchen keine Suche.
2. Nach jeder Stellung wird gespeichert (`spielen.analyseLauf`). Nach App-Wechsel oder Neuladen geht es bei der
   nächsten fehlenden Stellung weiter. Angezeigt wird "Stellung 23 von 80".
3. Am Ende wird für jeden Zug des Spielers der Bewertungsverlust berechnet und das Ergebnis gespeichert
   (`spielen.analysen`, höchstens 50): Verlust in Centipawn, Art, Zugnummer, Spielphase, bei angezeigten Zügen auch der
   bessere Zug und die Erklärung.

Zu jedem Zug des Spielers speichert die Analyse auch `vor` und `nach`: die Bewertung vor und nach dem Zug aus Sicht des Spielers
(Centipawn, wie oben gedeckelt). Daraus findet `js/fokus.js` den Wendepunkt (erster Zug, nach dem die Bewertung von besser als -50
auf schlechter als -150 fiel). Rückblicke ohne diese Werte (früher gespeichert) fallen auf den größten Patzer zurück. Die Schwellen
und Arten sind dadurch nicht verändert, die Analyseversion bleibt 1.

## Zweite, genauere Prüfung (ab Analyseversion 2)

Nach dem ersten Durchlauf werden nur die markierten Züge (Patzer, Fehler, verpasste Chance) noch einmal geprüft:

- Die Stellung **vor dem Zug** mit längerer Suche (normal **1,5 Sekunden**) und **MultiPV 3**. Steht der gespielte Zug nicht unter den drei besten,
  wird auch die **Folgestellung** genauer gesucht (1,5 Sekunden, MultiPV 1), weil die Bewertung nach dem Zug sonst aus der kurzen Suche stammt.
- Danach rechnet dieselbe Bewertungslogik (Verlust, Art, Ursache, besserer Zug) mit den genaueren Ergebnissen neu. Was die Schwelle nicht mehr erreicht,
  fällt weg; was anders liegt, wird umgestuft (auch nach oben). Es werden nur die schon markierten Züge genauer geprüft, nicht alle.
- Der Fortschritt ("Prüfe 4 markierte Züge genauer (2 von 4)") steht in `spielen.analyseLauf.pruef` und wird nach jedem Zug gespeichert. Nach App-Wechsel oder
  Neuladen geht es beim nächsten ungeprüften Zug weiter.
- Die Dauer ist in den Einstellungen wählbar: **Schnell 0,8 s, Normal 1,5 s (Standard), Genau 3 s** je Stellung (`einstellungen.pruefzeit`).
- Der Eintrag merkt sich in `zweite`: wie viele Züge geprüft, entfernt, umgestuft wurden, bei wie vielen der bessere Zug ein anderer ist, und die Dauer in Millisekunden.
- **Analyseversion 2:** Die Fortschrittsstatistik zählt nur Rückblicke derselben Version. Ältere Rückblicke (Version 1) bleiben mit ihrer Version gespeichert und
  offen ansehbar; Fortschritt sagt, wie viele nicht mitgezählt werden.

### Messung (Chromium, 01.12.2026)

`tests/e2e/zweite-pruefung-messung.cjs`, Rohdaten `tests/zweite-messung.json`. Erster Durchlauf wie oben (0,3 s je Stellung). "Beispiel" ist die Partie
mit 80 Halbzügen aus der Messung oben; dazu zwei Partien schwächerer Stufen (mehr Fehler), 80 und 60 Halbzüge.

| Partie | markierte Züge | Schnell 0,8 s | Normal 1,5 s | Genau 3 s |
| --- | --- | --- | --- | --- |
| Beispiel (Stufe 5 gegen 5, 80 Halbzüge) | 2 (1 Patzer, 1 Fehler) | 3,2 s | 6,0 s | 9,0 s |
| Stufe 2 gegen 4 (80 Halbzüge) | 7 (1 Patzer, 6 Fehler) | 10,4 s | 19,5 s | 42 s |
| Stufe 1 gegen 3 (60 Halbzüge) | 7 (7 Fehler) | 11,2 s | 21,0 s | 42 s |

Änderungen bei Normal (1,5 s): Beispiel keine; Stufe 2 gegen 4: 1 Eintrag entfernt, 1 Patzer zum Fehler umgestuft (Patzer 1 auf 0, Fehler 6 auf 6); Stufe 1 gegen 3: 1 Eintrag
entfernt, 1 Fehler zum Patzer hochgestuft (Patzer 0 auf 1, Fehler 7 auf 5). In jedem Beispiel hat bei einem Eintrag der bessere Zug gewechselt. Bei Genau (3 s) fielen in den beiden
schwächeren Partien 2 und 3 Einträge weg. Das heißt: **Die Fehler (150 bis 299) sind weiter unsicher** (die Zahl hängt von der Suchzeit ab, wie schon im ersten Durchlauf), die
Patzer ändern sich seltener.

Dauer: Bei typischen Partien eines Anfängers (viele Fehler, rund 7 markierte Züge) liegt Normal bei etwa 20 Sekunden auf dem PC, also an der Grenze. Auf dem Handy ist die Suchzeit gleich
lang (die Engine sucht dann nur weniger tief), dazu kommt etwas Verwaltung. Darum ist die Zeit einstellbar (Standard Normal).

## Bewertung und Schwellen

- Bewertungen werden auf **plus/minus 1000 Centipawn begrenzt** (100 Centipawn = eine Bauerneinheit). Ein Matt zählt
  als 1000. So entstehen in schon gewonnenen oder verlorenen Stellungen keine Scheinfehler (zum Beispiel
  "+30 statt +20 Bauern").
- **Verlust** eines Zugs = beste Bewertung der Stellung minus Bewertung nach dem gespielten Zug, aus Sicht des Spielers.
  Ist der gespielte Zug unter den drei besten Zügen, zählt seine Bewertung aus derselben Suche, sonst die (umgedrehte)
  Bewertung der Folgestellung.
- **Patzer:** Verlust ab 300, und die Stellung ist danach schlechter als minus 150.
- **Verpasste Chance:** Verlust ab 300 (der beste Zug hätte mindestens 300 mehr gebracht, zum Beispiel ein Matt oder eine
  freie Figur), aber die Stellung ist danach nicht schlechter als minus 150. Der Zug selbst war also kein Patzer, es wurde
  etwas Großes übersehen.
- **Fehler:** Verlust 150 bis 299.
- **Ungenauigkeiten** (unter 150) werden nicht angezeigt.

Spielphase (für die Statistik): **Eröffnung** bis Zug 10, danach **Endspiel**, wenn auf dem Brett höchstens 6 Figuren
(ohne Könige und Bauern, beide Seiten zusammen) stehen, sonst **Mittelspiel**.

Art der Ursache (für die Statistik): Matt erlaubt; Figur eingestellt (der Spieler hat nach dem Zug eine ungedeckte
angegriffene Figur ab Springer, die vorher nicht in Gefahr war); Drohung übersehen (eine schon ungedeckt angegriffene
Figur bleibt stehen); verpasste Chance; sonstig. In der Fortschrittsanzeige zählen "Matt erlaubt" und "Drohung übersehen"
zusammen als "Drohung übersehen".

## Erklärungen (einfaches Deutsch, ohne Engine-Wörter)

Reihenfolge, die erste passende gilt:

1. Gegner hat danach Matt: "Das erlaubte Matt in N."
2. Eine Figur des Spielers ist danach ungedeckt angegriffen: "Die Dame auf d5 war danach ungedeckt und konnte geschlagen werden."
3. Der Spieler hatte ein Matt: "Hier gab es Matt in N."
4. Sonst: "Dieser Zug verlor etwa 2,5 Bauerneinheiten, besser war Zug Sf3." (deutsche Figurbuchstaben)

## Wie genau ist das? (ehrlich)

Die Analyse läuft mit einer **kleinen Engine auf dem Handy** und nur 0,3 Sekunden je Stellung.

- **Grobe Fehler werden zuverlässig erkannt:** eingestellte Figuren, übersehene Mattdrohungen, übersehene freie Figuren
  und Matts. Das sind die Fehler, die bei Spielern um 440 Punkte fast alle verlorenen Partien entscheiden.
- **Kleine Unterschiede werden nur ungefähr erkannt.** Ob ein Zug 120 oder 180 Centipawn verliert, hängt von der kurzen
  Suche ab. Gemessen am selben Beispiel (80 Halbzüge): Bei 0,15 Sekunden zeigte die Analyse 2 Fehler, bei 0,3 Sekunden 4
  und bei 0,6 Sekunden 6; die Zahl der Patzer blieb mit 1 gleich. Darum sind die Fehler (150 bis 299) mit Vorsicht zu lesen
  und die Patzer und verpassten Chancen verlässlicher.
- Der "bessere Zug" ist der beste Zug der Engine in dieser kurzen Suche, nicht unbedingt der einzige gute.
- Sie bewertet ohne Eröffnungsbuch und ohne Endspieltabellen.

## Messung der Dauer (Chromium, 18.11.2026)

`tests/e2e/analyse-dauer.cjs`, Rohdaten `tests/analyse-messung.json`. Beispielpartie mit 40 Zügen (80 Halbzüge, 81
Stellungen), Stufe 5 gegen Stufe 5 mit festem Zufallsstartwert.

| Suchzeit | Gesamt | je Stellung |
| --- | --- | --- |
| 0,15 s | 11,9 s | 147 ms |
| **0,3 s (Standard)** | **23,2 s** | **287 ms** |
| 0,6 s | 46,0 s | 568 ms |

Engine-Start: 0,3 Sekunden. Zum Vergleich feste Tiefe: Tiefe 10 etwa 10 ms, Tiefe 12 etwa 22 ms je Stellung (PC), im
Mittel erreicht die Engine bei 0,3 Sekunden Tiefe 37 (in einfachen Endspielen sehr viel mehr).

**Schätzung für ein durchschnittliches Handy:** Die Suchzeit ist fest (0,3 s je Stellung); ein langsameres Handy
sucht in der Zeit nur weniger tief, braucht aber nicht länger. Dazu kommen Engine-Start (etwa 1 bis 3 Sekunden) und
etwas Verwaltung je Stellung. Erwartet werden etwa **30 bis 40 Sekunden** für 80 Stellungen, selbst bei doppelt so hohem
Aufwand je Stellung unter 60 Sekunden. Das liegt deutlich unter den vorgegebenen 90 Sekunden. **Darum ist die Suchzeit
nicht einstellbar** (Standard 0,3 Sekunden). Ob die Schätzung stimmt, zeigt der Test auf dem echten Handy
(`docs/STATUS.md`); stimmt sie nicht, wird die Suchzeit einstellbar (schnell 0,15 s, normal 0,3 s, genau 0,6 s; Standard
normal).
