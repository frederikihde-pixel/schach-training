# Lektionen: Format und maschinelle Prüfung

Lektionen liegen als JSON-Dateien unter `data/lektionen/` (nicht im Code). `data/lektionen/index.json` listet sie in der Reihenfolge der
Schrittliste: `{ "version": 1, "lektionen": [{ "id", "datei", "bereich", "titel" }] }`. Eine Datei je Lektion.

## Eine Lektion

| Feld | Bedeutung |
| --- | --- |
| `id` | kurz, nur a-z, 0-9 und "-"; der Lernstand speichert sie |
| `bereich` | `eroeffnung`, `mittelspiel` oder `endspiel` |
| `titel` | z. B. "Gabel" |
| `thema` | Lichess-Thema für die Verknüpfung mit den Rätseln (z. B. `fork`), sonst `null` |
| `uebung` | `true`, wenn es eine Übung gibt (Knopf "Üben"); sonst nur die Lektion |
| `uebungsart` | nur bei eigener Übung (z. B. Grundmatt): dann wird `uebung` nicht aus den Rätselzahlen abgeleitet |
| `bildschirme` | höchstens 5 (im Endspiel höchstens 7), in der Reihenfolge Idee, Beispiel, Aufgabe, Merksatz, Ende; Beispiel und Aufgabe dürfen mehrfach vorkommen, die anderen höchstens einmal |
| `beispiele` | Stellungen für die Bildschirme "beispiel" und "aufgabe" |

Bildschirme: `idee` (`text`: 2 bis 3 kurze Sätze), `beispiel` (`beispiel`: Nummer; "Zug zeigen" spielt den Zug ab, die markierten Felder werden
hervorgehoben), `aufgabe` (`beispiel`, `aufgabe`: Aufgabentext; "Du bist dran", der Nutzer findet den Zug selbst), `merksatz` (`text`: genau ein Satz),
`ende` (`uebung`: wie in der Lektion; Knöpfe "Üben" oder "Später").

**Endspiel:** Jede Endspiel-Lektion hat mindestens zwei Aufgaben. In den Methoden-Lektionen zu Dame oder Turm (`uebungsart` `grundmatt-dame` oder `grundmatt-turm`)
nennt jede Aufgabe `mattIn` (Länge des schnellsten Matts), und die Aufgaben werden nicht leichter (`mattIn` wird nicht kürzer). Die Prüfung fragt die Engine nach allen legalen
Zügen (Tiefe mindestens 26, und dasselbe Ergebnis bei vier Halbzügen mehr; bei zu kleiner Tiefe meldet die Engine ein zu langes Matt): Der Aufgabenzug muss zu den Zügen gehören, die das Matt am schnellsten erzwingen, es sind höchstens zwei, und `richtig` besteht genau aus ihnen
(ein Zug in ein Patt hat kein Matt und fällt heraus). `mattIn` ersetzt dann die 50-Centipawn-Regel für `richtig`.

Bei `ziel` (Eröffnungsaufgabe, zum Beispiel "Besetze die Mitte") besteht `richtig` aus den Zügen, die höchstens 50 Centipawn schlechter sind als der beste **und** diesem Ziel dienen (in ruhigen Eröffnungsstellungen sind viele Züge ähnlich gut).
Bei `matt_in_1` besteht `richtig` aus allen Zügen, die sofort Matt setzen (aus den Regeln berechnet, denn die Engine bewertet jeden Zug gleich, der ein erzwungenes Matt behält).
`index.json` führt je Lektion auch `thema`, `uebung` und (falls vorhanden) `uebungsart`; die Prüfung vergleicht sie mit der Lektionsdatei.

Beispiel: `fen`, `zug` (UCI, z. B. `e6c7`), `behauptung`, `markiert` (Felder), `erklaerung`, bei einer Aufgabe zusätzlich `richtig` (alle guten Züge).

## Behauptungen (werden aus der Stellung berechnet)

`behauptung` ist ein Objekt oder eine Liste von Objekten; bei einer Liste müssen alle stimmen, `markiert` ist die Vereinigung der betroffenen Felder.

| `art` | Zusatzfelder | geprüft wird |
| --- | --- | --- |
| `matt_in_1` | | Der Zug setzt matt. |
| `matt_in_2` | | Nach dem Zug (kein Matt) gibt es gegen jede Antwort ein Matt im nächsten Zug. |
| `ungedeckt` | `feld` | Gegnerische Figur (kein König) auf `feld`: angegriffen, ungedeckt, der Zug schlägt sie. |
| `gabel` | `ziele` (mindestens 2) | Die gezogene Figur greift alle `ziele` an; jedes Ziel ist König, ungedeckt oder mehr wert als die Figur; die Figur ist nicht umsonst zu schlagen. |
| `fesselung` | `angreifer`, `gefesselt`, `dahinter`; optional `absolut`, `kannNichtSchlagen` | Läufer, Turm oder Dame auf einer Linie; genau eine Figur dazwischen; dahinter der König oder eine wertvollere Figur. `absolut: true`: Dahinter steht der König, und jeder legale Zug der gefesselten Figur bleibt auf der Linie (sie darf entlang der Linie ziehen, auch auf den Fesselnden). `kannNichtSchlagen: true`: Die gefesselte Figur hat keinen legalen Zug auf das Feld des Fesselnden. |
| `spiess` | `angreifer`, `vorne`, `hinten` | Wie Fesselung, aber die vordere Figur ist mehr wert als die hintere. |
| `opposition` | optional `figur` (`k` oder `r`), `warten` | Standard ist ein Königszug; mit `figur: r` ein Zug des Turms, mit `warten: true` ein Wartezug entlang seiner Reihe oder Linie. Danach stehen die Könige auf derselben Reihe oder Linie mit genau einem Feld dazwischen, und der Gegner ist am Zug. |
| `ziel` | `ziel`: `mitte`, `entwicklung` oder `rochade` | Das Eröffnungsziel des Zuges, berechnet in `js/eroeffnung.js`: Rochade (der König rochiert), Mitte (ein Bauer zieht auf d4, e4, d5 oder e5), Entwicklung (ein Springer oder Läufer verlässt die Grundreihe). |
| `kasten` | optional `vorher`, `nachher` | Dame im Springerabstand zum gegnerischen König; der Kasten (Felder, in die der König über Königsschritte gelangen kann, ohne ein angegriffenes oder von Weiß besetztes Feld zu betreten, sein eigenes Feld zählt mit) ist nach dem Zug kleiner. Die Feldzahlen werden verglichen. |
| `turm_sicher` | `linie`: `reihe` oder `linie` | Turmzug; der König steht nicht im Schach, jedes Feld der Reihe oder Linie des Turms ist gesperrt (vom Turm angegriffen oder weiß besetzt), und der König hat keinen legalen Zug auf den Turm. |
| `fernschach` | | Turmzug mit Schach, mindestens zwei Felder zwischen Turm und König; jeder legale Königszug entfernt den König von unserem König (eine Reihe oder Linie zurück). |
| `kein_patt` | optional `fluchtfelder` | Nach dem Zug ist es kein Patt (Matt ist erlaubt); `fluchtfelder` ist die Zahl der legalen Züge des Gegners. |
| `abzugsangriff` | `angreifer`, `ziel` | Die gezogene Figur stand zwischen Läufer, Turm oder Dame und dem Ziel; nach dem Zug greift diese Figur das Ziel an (vorher nicht). |
| `en_passant` | optional `schach: true` | Der Zug schlägt en passant: Zielfeld = en-passant-Feld der Stellung, der geschlagene Bauer stand neben dem ziehenden Bauern und ist nach dem Zug weg. Mit `schach: true` gibt der Zug zugleich Schach. Markiert: Start-, Ziel- und Feld des geschlagenen Bauern. |
| `kein_en_passant` | `bauer`, `gegner`, optional `verlauf` | Die beiden Bauern stehen nebeneinander auf der fünften Reihe des Ziehenden, das Feld hinter dem gegnerischen Bauern ist frei, die Stellung hat kein en-passant-Feld und chess.js erlaubt kein en passant. Mit `verlauf` (`{ fen, zuege }`, UCI) wird der Weg zur Stellung nachgespielt: Er endet genau in der Stellung des Beispiels, und der Doppelschritt liegt mindestens einen Zug vor dem Ende. |
| `rochade_nicht` | `grund`, `seite` (`kurz` oder `lang`), je nach Grund `verlauf`, `feld`, `angreifer` | König und Turm stehen auf dem Startfeld, die Felder dazwischen sind frei, und die Rochade ist trotzdem nicht legal. `grund`: `koenig_gezogen` (das Rochaderecht fehlt in der Stellung; mit `verlauf` wird nachgespielt, dass der König zog), `im_schach` (König im Schach, Recht noch da), `feld_angegriffen` (`feld` ist ein Feld, das der König betritt, und `angreifer` greift es an; König nicht im Schach, Recht noch da). |

`markiert` muss genau die betroffenen Felder enthalten (zum Beispiel bei der Gabel: Feld der gezogenen Figur und alle Ziele).
Figurenwerte: Bauer 1, Springer und Läufer 3, Turm 5, Dame 9.

## Lektion mit mehr Bildschirmen: "Spezialzüge"

Die Lektion `spezialzuege` (Mittelspiel, ohne Übung) zeigt sieben Stellungen, vier zu en passant und drei zur Rochade, je mit einer Aufgabe "Finde den Zug" und einem Satz Erklärung (erscheint nach dem
richtigen Zug). Dafür braucht sie 10 Bildschirme (Idee, sieben Aufgaben, Merksatz, Ende). Das ist eine feste, benannte Ausnahme (`LANGE_LEKTIONEN` in `tools/lektionen-lib.mjs`); alle anderen
Lektionen im Mittelspiel haben weiter höchstens 5 Bildschirme. In den Stellungen ist der gesuchte Zug jeweils der einzige, der laut Engine höchstens 50 Centipawn vom besten abweicht; die Regel
(z. B. "en passant ist hier nicht erlaubt") wird zusätzlich aus der Stellung berechnet.

## Prüfung: `tools/pruefe_lektionen.mjs`

Läuft in `tests/run-all.sh` und mit `node --test` (`tests/unit/lektionen-pruefung.test.mjs`). Aufruf: `node tools/pruefe_lektionen.mjs [--ohne-engine] [--tiefe=14] [--vorschlag]`.

1. Aufbau: höchstens 5 Bildschirme, Reihenfolge, Idee 2 bis 3 Sätze, Merksatz ein Satz, Sätze höchstens 18 Wörter, keine Emojis, `index.json` passt.
2. Je Beispiel: Stellung gültig, Zug legal (chess.js), Behauptung stimmt, markierte Felder stimmen.
3. Stockfish (Tiefe 14, `vendor/stockfish/` in Node, `tools/uci-node.mjs`): Der gezeigte Zug ist höchstens 50 Centipawn schlechter als der beste
   (Bewertung auf plus/minus 1000 gedeckelt, Matt zählt 1000). Bei einer Aufgabe muss `richtig` genau die Züge enthalten, die höchstens 50 Centipawn
   schlechter sind als der beste.
4. Übung nur bei genug Rätseln: `uebung` ist `true`, wenn es zum `thema` mindestens 150 Rätsel in den Bändern 400 bis 900 gibt.

Fällt ein Beispiel durch, wird es korrigiert oder ersetzt (nie die Prüfung gelockert). Der Prüfbericht nennt je Beispiel den Grund.

## Reihenfolge im Endspiel

Dame: Überblick, Der Kasten, Matt setzen und Patt vermeiden, Übung Dame. Turm: Überblick, Den König abschneiden, Zurückdrängen, Das Matt am Rand, Übung Turm. Danach König und Bauer:
Opposition (Lektion, Übung) und die Endspiel-Rätsel. Die Reihenfolge steht in `data/lektionen/index.json`; die Methode-Karte der Grundmatt-Übung steht in `data/lektionen/methode.json`.
