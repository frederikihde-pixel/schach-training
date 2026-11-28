# Stärkestufen des Computergegners (Stufenversion 2)

Die Stufen stehen in `js/stufen.js`. Ihre Werte sind **fest**. Jede gespeicherte Partie merkt sich
die Stufenversion, damit Ergebnisse vergleichbar bleiben. Wer etwas ändert, erhöht
`STUFENVERSION` und trägt hier die neue Version ein; alte Partien behalten ihre Version.

**Version 2 (seit 28.11.2026) ändert nur die Stufen 1 bis 3.** Version 1 spielte "meistens sehr gut, dann ein Zug, den kein Mensch auf dem
Niveau macht": Ein Teil der Züge war ganz zufällig (30 / 8 / 6 Prozent), und die Auswahl nach Rang sagte nichts darüber, wie schlecht ein
Zug ist. Die Stufen 4 bis 8 sind unverändert. Die alte Zugwahl liegt als Kopie in `tests/legacy/stufen-v1.js` (nur für Vergleichsmessungen).

## Warum es zwei Arten von Stufen gibt

Die Engine (Stockfish 19, "lite") kann ihre Stärke selbst begrenzen (`UCI_LimitStrength` und
`UCI_Elo`). Aber ihr `UCI_Elo` beginnt bei **1320** und ist auf Menschen mit Wertung um 1300 und
mehr ausgelegt. Für einen Anfänger mit etwa 440 Chess.com-Punkten ist das zu stark. Deshalb gilt:

- **Stufe 4 bis 7:** `UCI_LimitStrength` an und `UCI_Elo` 1320, 1500, 1800, 2200 (innerhalb des von der
  Engine gemeldeten Bereichs 1320 bis 3190), kurze feste Bedenkzeit.
- **Stufe 8:** volle Stärke der kleinen Engine, 0,6 Sekunden Suchzeit.
- **Stufe 1 bis 3 (ausdrücklich für Anfänger, Version 2):** unterhalb des Minimums. Die Engine spielt mit voller Stärke bei kleiner,
  fester Suche und liefert zehn Kandidatenzüge mit Bewertung (MultiPV). Die Fehler macht unsere eigene Zugwahl, und zwar **nach
  Fehlergröße, nicht nach Rang** (siehe nächster Abschnitt). Es gibt keinen ganz zufälligen Zug und keine feste Matt-Chance mehr.

Die Suche der Stufen 1 bis 3 ist über die **Knotenzahl** begrenzt, nicht über die Zeit. So spielt eine
Stufe auf einem schnellen und einem langsamen Handy gleich stark. Die angezeigte Bedenkzeit
("Computer denkt", 0,5 bis 2 Sekunden) ist nur die kürzeste Wartezeit, damit Züge nicht blitzartig kommen.

## Die Zugwahl der Stufen 1 bis 3 (Version 2)

Für jeden Zug passiert das:
1. Die Engine sucht mit fester Knotenzahl und nennt bis zu zehn Kandidaten. Der **Verlust** eines Kandidaten ist sein Abstand zum besten
   Zug in Centipawn (100 = eine Bauerneinheit; Bewertungen sind bei plus/minus 1000 gedeckelt, ein Matt zählt 1000).
2. **Eröffnung** (die ersten 6 Halbzüge): Gewählt wird aus den drei besten Zügen (Gewichte 5, 3, 2), damit die Eröffnung vernünftig aussieht.
3. Danach wird ein **Ziel-Verlust** gezogen: exponentiell verteilt mit dem Mittelwert der Stufe, aber höchstens der **Grenze** der Stufe.
   Gespielt wird der Kandidat, dessen Verlust am nächsten am Ziel liegt. Ein Zug mit größerem Verlust als die Grenze wird nie gewählt
   (es sei denn, es gibt nichts anderes). So entstehen viele kleine und mittlere Fehler und fast keine großen.
4. **Sehkraft** ("er sieht hin"): Mit der Wahrscheinlichkeit `sehen` scheiden Züge aus, die eine Figur ab Springer kostenlos einstellen
   (ungedeckt und schlagbar, mit `js/material.js` geprüft); ein Matt in 1 wird gespielt, und eine freie gegnerische Figur wird genommen,
   wenn der Zug sicher ist. Mit der Wahrscheinlichkeit `sehenGross` scheiden außerdem Züge aus, die eine **Dame oder einen Turm**
   kostenlos einstellen (das gilt auch in klar gewonnenen Stellungen, in denen der Verlust im Deckel von 1000 nicht mehr sichtbar ist).
   Sieht er nicht hin, gilt nur Schritt 3: Der Fehler ist dann genau so groß, wie es die Grenze erlaubt.

Die Suche ist über die **Knotenzahl** begrenzt (nicht über die Zeit), also auf jedem Gerät gleich. Ein Zug dauert dabei nur Bruchteile
einer Sekunde; die angezeigte Bedenkzeit ist eine reine Wartezeit.

## Die Werte

| Stufe | Art | Suche | Mittlerer Fehler | Grenze | Sehkraft (`sehen` / `sehenGross`) | Anzeige min. | Richtwert* |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Fehler | 8000 Knoten, 10 Kandidaten | 300 | 700 | 40 % / 60 % | 0,5 s | ungefähr 250 |
| 2 | Fehler | 12000 Knoten, 10 Kandidaten | 240 | 450 | 65 % / 95 % | 0,7 s | ungefähr 400 |
| 3 | Fehler | 15000 Knoten, 10 Kandidaten | 180 | 300 | 80 % / 100 % | 0,9 s | ungefähr 600 |
| 4 | Elo | UCI_Elo 1320, 150 ms | Engine-Begrenzung | | | 1,1 s | ungefähr 900 |
| 5 | Elo | UCI_Elo 1500, 200 ms | Engine-Begrenzung | | | 1,3 s | ungefähr 1150 |
| 6 | Elo | UCI_Elo 1800, 300 ms | Engine-Begrenzung | | | 1,5 s | ungefähr 1450 |
| 7 | Elo | UCI_Elo 2200, 400 ms | Engine-Begrenzung | | | 1,7 s | ungefähr 1800 |
| 8 | Voll | keine Begrenzung, 600 ms | keine | | | 2,0 s | über 2200 |

Die Fehlergrößen sind in Centipawn. Die Zahlen "mittlerer Fehler" und "Grenze" sind **Einstellwerte der Zugwahl**, nicht der gemessene
Verlust (der liegt niedriger, weil oft kein Kandidat genau zum Ziel passt; Messwerte stehen unten).

\* **Richtwert = meine Schätzung, nicht gemessen gegen Menschen.** Siehe unten "Was die Zahlen nicht sagen".

Startvorschlag zur eigenen Chess.com-Wertung (Feld "Meine Chess.com-Wertung", nur lokal gespeichert):
die höchste Stufe, deren Richtwert nicht über der Wertung liegt. Bei 440 ist das Stufe 2.
Nach zwei bis drei Partien soll die Stufe angepasst werden ("Zu leicht oder zu schwer?").

## Messung gegeneinander (Stufenversion 1, historisch)

`tests/e2e/stufen-staerke.cjs`: alle Stufen spielen mit der echten Engine im Chromium gegeneinander und
gegen einen Zufallsspieler (jeder Zug gleichverteilt aus allen legalen Zügen). Je Paarung 12 Partien, je 6 mit
jeder Farbe, höchstens 120 Halbzüge, danach Wertung nach Material (Unterschied mindestens 3 Bauerneinheiten,
sonst Remis). Messung vom 18.11.2026, 168 Partien in 7,6 Minuten (die Rohdatei `tests/stufen-messung.json` wurde inzwischen mit einer Messung der Version 2 überschrieben).

Ergebnis (Punkte aus 12 Partien, Sieg 1, Remis 0,5):

| Paarung | Punkte |
| --- | --- |
| Stufe 8 gegen Zufall, Stufe 3 gegen Zufall, Stufe 2 gegen Zufall, Stufe 1 gegen Zufall | je 12 zu 0 |
| Stufe 1 gegen Stufe 2 | 0 zu 12 |
| Stufe 2 gegen Stufe 3 | 2,5 zu 9,5 |
| Stufe 3 gegen Stufe 4 | 4 zu 8 |
| Stufe 4 gegen Stufe 5 | 3 zu 9 |
| Stufe 5 gegen Stufe 6 | 3 zu 9 |
| Stufe 6 gegen Stufe 7 | 4,5 zu 7,5 |
| Stufe 7 gegen Stufe 8 | 0 zu 12 |
| Stufe 1 gegen Stufe 3, Stufe 1 gegen Stufe 8, Stufe 3 gegen Stufe 8 | 0 zu 12 (die höhere Stufe gewinnt immer) |

Material und Fehler (alle Partien zusammen):

| Spieler | Figur ungedeckt angegriffen nach eigenem Zug | Matt in 1 verpasst | Verlorenes Material je Partie |
| --- | --- | --- | --- |
| Stufe 1 | 17,6 % | 8 von 18 | 22,9 |
| Stufe 2 | 10,7 % | 3 von 29 | 14,3 |
| Stufe 3 | 11,6 % | 3 von 36 | 17,3 |
| Stufe 8 | 8,7 % | 0 von 48 | 8,5 |
| Zufall | 28,7 % | 0 von 0 | 22,8 |

**Stufe 1 verliert Material, das Stufe 8 nicht verliert:** 22,9 gegen 8,5 Bauerneinheiten je Partie; sie stellt doppelt
so oft eine Figur ungedeckt ein (17,6 gegen 8,7 Prozent der Züge) und übersieht Matt in 1 in fast jedem zweiten Fall
(Stufe 8 nie). ("Ungedeckt angegriffen" heißt: Eine Figur ab Springer steht nach dem eigenen Zug ungedeckt im Angriff und
kann legal geschlagen werden.)

### Was die Messung ehrlich zeigt und was nicht

- Die Reihenfolge der Stufen stimmt (jede Stufe schlägt ihren Vorgänger), die Abstände sind aber nicht gleich groß.
  **Stufe 3 und 4 liegen eng beieinander** (4 zu 8): Stufe 4 ist die schwächste Einstellung der Engine-Begrenzung und
  spielt etwas stärker als meine Stufe 3. Stufe 5 und 6 sowie 6 und 7 liegen ebenfalls nah beieinander; mit 12 Partien
  ist der Zufall groß.
- Bei kurzer Bedenkzeit spielt `UCI_Elo` deutlich schwächer, als der Nennwert sagt. Der Nennwert ist
  kein Chess.com-Wert und gilt für lange Bedenkzeiten.
- Die Stufen 4 bis 7 übersehen manchmal ein Matt in 1 (Stufe 6: 18 von 30). Das ist eine Eigenart der
  Engine-Begrenzung, die absichtlich zufällige Züge einbaut. Stufe 8 tut das nie.
- Die Messung zeigt nur: stärker oder schwächer **gegeneinander**. Wie stark eine Stufe für einen Menschen
  ist, wurde nicht gemessen. Die Richtwerte sind eine Schätzung, damit du einen Startpunkt hast.
- Das Ergebnis hängt vom Gerät: Die Stufen 1 bis 3 sind wegen der Knotenzahl geräteunabhängig, die Stufen 4 bis 8
  haben feste Zeiten und spielen auf einem langsamen Handy schwächer als im Test (Chromium am PC).

## Messung der Zugqualität, Version 1 gegen Version 2 (28.11.2026)

`tests/e2e/stufen-verlust.cjs`: Die Stufen 1 bis 3 spielen je 30 Partien (15 mit jeder Farbe, höchstens 100 Halbzüge) gegen Stufe 4 mit der echten
Engine. Danach wird jeder Zug der gemessenen Stufe mit `js/analyse.js` bewertet (volle Stärke, 300 ms je Stellung, Verlust gedeckelt wie in
`docs/ANALYSE.md`). Rohdaten: `tests/stufen-verlust.json` (`v1`: Kopie der alten Zugwahl `tests/legacy/stufen-v1.js`, `v2`: aktuell, `hoch`:
Stufen 4 bis 8).

| Stufe | Messgröße | Version 1 | Version 2 |
| --- | --- | --- | --- |
| 1 | Ø Verlust | 77,4 | 66 |
| | Streuung | 142,6 | 112,5 |
| | Anteil ab 300 (Patzer) | 8,1 % | 4,8 % |
| | Anteil ab 500 | 2,4 % | 1,1 % |
| | Anteil ab 900 (absurd) | 0,2 % | 0,1 % |
| | Anteil perfekt (unter 10) | 52 % | 55,4 % |
| | Ø Verlust nur ausgeglichene Stellungen | 132 | 110,4 |
| | Figur ab Springer ungedeckt (davon Dame/Turm) | 75 (26) von 805 | 60 (18) von 1317 |
| | Matt in 1 verpasst | 0 von 0 | 0 von 0 |
| | Punkte gegen Stufe 4 (30 Partien) | 0 | 8 |
| 2 | Ø Verlust | 75,2 | 73,6 |
| | Streuung | 158,2 | 115,7 |
| | Anteil ab 300 (Patzer) | 6,4 % | 6,2 % |
| | Anteil ab 500 | 3,3 % | 1,1 % |
| | Anteil ab 900 (absurd) | 0,7 % | 0 % |
| | Anteil perfekt (unter 10) | 51,4 % | 51,6 % |
| | Ø Verlust nur ausgeglichene Stellungen | 80,4 | 102,4 |
| | Figur ab Springer ungedeckt (davon Dame/Turm) | 83 (28) von 1226 | 21 (4) von 1359 |
| | Matt in 1 verpasst | 0 von 1 | 0 von 1 |
| | Punkte gegen Stufe 4 (30 Partien) | 6 | 9 |
| 3 | Ø Verlust | 64,3 | 74 |
| | Streuung | 157,4 | 105,3 |
| | Anteil ab 300 (Patzer) | 5,1 % | 4,7 % |
| | Anteil ab 500 | 2,5 % | 0,5 % |
| | Anteil ab 900 (absurd) | 0,8 % | 0 % |
| | Anteil perfekt (unter 10) | 55,4 % | 46,6 % |
| | Ø Verlust nur ausgeglichene Stellungen | 54,8 | 93,6 |
| | Figur ab Springer ungedeckt (davon Dame/Turm) | 87 (30) von 1185 | 28 (6) von 1351 |
| | Matt in 1 verpasst | 0 von 14 | 0 von 2 |
| | Punkte gegen Stufe 4 (30 Partien) | 18 | 9,5 |

"Ausgeglichene Stellungen" sind Züge, bei denen die beste Bewertung zwischen minus 300 und plus 300 lag. In klar gewonnenen oder verlorenen
Stellungen verschwinden Fehler im Deckel von 1000, deshalb sind die Gesamtmittel zwischen den Stufen schwer zu vergleichen.

**Was Version 2 erreicht (Ziele sind Annahmen aus der Kalibrierung, keine Beweise):**
- Große Fehler sind fast weg: Verlust ab 500 in Stufe 3 von 2,5 auf 0,5 Prozent, ab 900 von 0,8 auf 0 (Stufe 2: 0,7 auf 0).
- Die Streuung ist kleiner (Stufe 3: 105 statt 157; Stufe 2: 116 statt 158; Stufe 1: 113 statt 143).
- Dame oder Turm kostenlos eingestellt: Stufe 3 noch 6-mal in 1351 Zügen (vorher 30-mal in 1185), in 200 Zügen aus 50 festen Stellungen
  (`tests/e2e/stufen-dame.cjs`) kein einziges Mal. Die Restfälle sind meist Tauschfolgen, die die einfache Prüfung als "ungedeckt" zählt.
- Die Fehler verteilen sich gleichmäßiger: mehr kleine und mittlere Fehler (Verlust ab 150 in Stufe 3: 18 statt 12 Prozent), kaum noch große.

**Was nicht erreicht oder nicht eindeutig ist:**
- Der **Gesamtanteil der Patzer (ab 300)** sinkt nur in Stufe 1 (8,1 auf 4,8 Prozent); in Stufe 2 und 3 bleibt er etwa gleich (6,2 und 4,7 Prozent).
  Die Patzer sind aber kleiner, sie liegen meist knapp über 300. Die Grenze der Stufe 3 liegt bei 300; die Bewertung der Analyse (300 ms) ist
  genauer als die Suche der Stufe, deshalb liegen einzelne Züge etwas darüber.
- In **ausgeglichenen Stellungen** spielt Stufe 2 und 3 jetzt im Mittel schlechter als in Version 1 (Verlust 102 und 94 statt 80 und 55): Die
  Version-1-Stufen spielten dort meist perfekt und machten dazwischen grobe Fehler. Das ist so gewollt (gleichmäßig mittelmäßig).
- **Matt in 1:** In den Messpartien kam es zu selten vor (0 von 0, 1, 2), um etwas Verlässliches zu sagen. Wer hinsieht (Stufe 3 zu 80 Prozent),
  spielt es immer; in der Prüfung der Logik (`tests/unit/stufen.test.mjs`) ist das abgedeckt.
- Mit 30 Partien je Stufe schwanken die Zahlen zwischen Läufen spürbar (Dame/Turm in Stufe 3 lag in drei Läufen bei 1, 2 und 6 von rund 1400
  Zügen). Kleine Unterschiede sind kein Beweis.

### Stärke der Stufen gegeneinander (Version 2, je 60 Partien, Sieg 1, Remis 0,5)

| Paarung | Punkte | Anteil |
| --- | --- | --- |
| Stufe 2 gegen Stufe 1 | 50 von 60 | 83 % |
| Stufe 3 gegen Stufe 2 | 52 von 60 | 87 % |
| Stufe 4 gegen Stufe 3 | 39,5 von 60 | 66 % |
| Stufe 3 gegen Stufe 1 | 58 von 60 | 97 % |
| Stufe 4 gegen Stufe 2 | 56 von 60 | 93 % |

Ziel (Annahme): eine höhere Stufe holt gegen die nächstniedrigere mindestens 65 Prozent. Erreicht, **aber Stufe 4 gegen Stufe 3 nur knapp**: Stufe 4
(UCI_Elo 1320 bei 150 ms) ist selbst schwach, und eine Stufe 3 ohne grobe Fehler ist ihr nahe. Wird Stufe 3 noch fehlerärmer gemacht, überholt
sie Stufe 4. Darum liegt die Grenze der Stufe 3 bei 300 und nicht darunter.

### Was sich gegenüber Version 1 spürbar verändert hat

Gegen Stufe 4 holte Stufe 1 vorher 0 von 30 Punkten, jetzt 8; Stufe 2 vorher 6, jetzt 9; Stufe 3 vorher 18, jetzt 9,5. **Stufe 1 ist also etwas
stärker geworden** (keine Zufallszüge mehr, Dame und Turm bleiben meist stehen), **Stufe 3 etwas schwächer** (keine perfekten Züge mehr zwischen den
Fehlern). Darum wurden die Richtwerte in der Anzeige angepasst: Stufe 1 von 200 auf 250, Stufe 3 von 650 auf 600 (Stufe 2 bleibt bei 400, damit die
Startstufe für 440 Punkte Stufe 2 bleibt). Auch diese Zahlen sind **Schätzungen** aus dem Vergleich der Stufen untereinander, nicht gegen Menschen
gemessen.

### Stufen 4 bis 8 geprüft (20 Partien je Stufe gegen Stufe 4, unverändert)

| Stufe | Ø Verlust | Streuung | Patzer ab 300 | absurd ab 900 | Matt in 1 verpasst |
| --- | --- | --- | --- | --- | --- |
| 4 | 61,7 | 112 | 4,7 % | 0,3 % | 0 von 7 |
| 5 | 58,8 | 124 | 3,8 % | 0,4 % | 1 von 11 |
| 6 | 31,4 | 72 | 1,5 % | 0 % | **20 von 38** |
| 7 | 25,7 | 48 | 0,1 % | 0 % | **20 von 39** |
| 8 | 1,7 | 8 | 0 % | 0 % | 0 von 20 |

Stufe 4 und 5 sind unauffällig. **Auffällig sind Stufe 6 und 7: Sie übersehen ein Matt in 1 in etwa jedem zweiten Fall**, obwohl sie sonst fast
fehlerfrei spielen. Das ist die Eigenart der Engine-Begrenzung (`UCI_LimitStrength` baut absichtlich schwache Züge ein, auch bei einem Matt). Für
Anfänger auf Stufe 1 bis 3 ist es ohne Bedeutung; wer auf Stufe 6 oder 7 spielt, bekommt manchmal einen "geschenkten" Zug. **Nicht geändert**
(Vorgabe: Stufen 4 bis 8 bleiben); eine mögliche Korrektur steht als Entscheidung im Status.

## Was die Zahlen nicht sagen

Der Computer spielt anders als Menschen: Er macht auf Stufe 1 bis 3 gleichmäßig kleine bis mittlere Fehler und sieht Drohungen mit einer
festen Wahrscheinlichkeit; ein Mensch übersieht sie unregelmäßig, je nach Stellung. Auf den höheren Stufen spielt er sehr genau.
Die Anzeige "ungefähr 600" bedeutet nicht, dass du gegen einen Menschen mit Wertung 600 spielst.
