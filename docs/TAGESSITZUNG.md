# Tagessitzung

Ein Knopf auf Heute: "Tagessitzung (ca. 8 Minuten)". Er stellt für den Tag eine feste Folge zusammen, aus Bausteinen, die es schon gibt (Wiederholungen
nach Leitner, neue Rätsel um die Taktikstärke, Themen-Statistik, Lernpfad, Sicherheits-Check). Es gibt keine Punkte, keine Serien und keine Auszeichnungen;
nach dem Ende steht ruhig "Für heute erledigt".

Die Logik steht in `js/tagessitzung.js` (ohne DOM, getestet in `tests/unit/tagessitzung.test.mjs`), die Anbindung in `js/pages/tagessitzung.js`, der Ablauf
im Browser in `tests/e2e/tagessitzung.cjs`.

## Zusammenstellung

Länge in den Einstellungen (Training > Länge der Tagessitzung): **Kurz 6**, **Normal 10** (Standard), **Lang 15** Rätsel. Für Normal:

| Gruppe | Zahl | Herkunft |
| --- | --- | --- |
| Wiederholungen | höchstens 4 | zuerst bis zu 3 eigene Fehler (Rätsel aus eigenen Partien), dann die übrigen fälligen Karten, die ältesten zuerst |
| Neues | 3 | neue Rätsel zum Thema des nächsten offenen Lernschritts (Lektion oder Übung des Lernpfads); hat der Schritt kein Thema, ein normales neues Rätsel im Wertungsfenster um die Taktikstärke |
| Schwäche | 3 | das gewählte schwache Thema (siehe unten), neue Rätsel dazu |

Kurz und Lang rechnen dasselbe um (Wiederholungen 40 Prozent, Schwäche 30 Prozent, der Rest Neues). Fehlen Wiederholungen oder Rätsel zum Schwäche-Thema,
werden die freien Plätze mit neuen Rätseln aufgefüllt. Ein Rätsel kommt nie doppelt vor. Reihenfolge: Wiederholungen, Neues, Schwäche.

**Etikett je Rätsel** (steht über dem Brett): "Wiederholung", "Eigener Fehler (Zug N)", "Neu: <Thema>", "Neu" oder "Schwäche: <Thema>".

**Rückstau:** Liegen mehr als 20 Wiederholungen an, sind bis zu 6 Wiederholungen pro Tag erlaubt (statt 4), bis weniger als 10 anliegen. Dazwischen bleibt der
Zustand, wie er war (`tagessitzung.rueckstau`). Der Hinweis nennt keine Zahl und steht nur auf der Seite Lernen (nicht auf Heute): "Einige Wiederholungen warten. Eine kurze
Runde reicht." Darunter steht der kleine Happen (siehe unten).

**Wiederholungen verfallen nie, und Leitner bleibt unverändert.** Eine Karte, die nicht drankommt, bleibt fällig, bis sie dran war; es geht nichts verloren und nichts wird
übersprungen oder gelöscht. Die Reihenfolge (älteste zuerst, eigene Fehler vorn) und die Abstände (nach einer richtigen Antwort 1, 3, 7 und 21 Tage, nach einer falschen zurück auf
1 Tag) ändern sich durch Tagessitzung, Rückstau und Happen nicht (`js/leitner.js`).

**Keine Gesamtzahl.** Nirgends (Heute, Lernen, Fortschritt, Zusammenfassungen) steht, wie viele Wiederholungen insgesamt fällig sind. Heute nennt nur die heutige Portion
("Heute dabei: 3 Wiederholungen ..."), oder gar keine Zahl.

**Der kleine Happen** ("Noch 5 Wiederholungen (ca. 3 Minuten)"): nach "Für heute erledigt" unter "Mehr üben" und bei Rückstau auf Lernen, nur wenn noch Wiederholungen offen sind. Er nimmt bis zu
5 Wiederholungen, zuerst alle eigenen Fehler (bis zu 5), dann die ältesten, und keine neuen Rätsel. Er ist eine gewöhnliche Sitzung: Er zählt nicht als Tagessitzung. Die Minuten rechnen
mit 0,6 je Wiederholung (bekannte Rätsel gehen schneller).

**Schwaches Thema:** Es zählen die Versuche der letzten 30 Tage (jeder Versuch speichert seit Version 9 seine Themen, Feld `th`). Ein Thema braucht mindestens 5
Versuche. Unter den **drei schwächsten** (niedrigste Trefferquote) wird gewechselt: Das Thema von gestern ist heute nicht dran (wenn es ein anderes gibt),
sonst kommt das dran, das am längsten nicht gewählt wurde. Das Thema "Eigener Fehler" zählt nie. Versuche aus der Zeit vor Version 9 haben keine Themen und
zählen nicht; bis genug neue Versuche da sind, gibt es dann keine Schwäche-Gruppe, und die Plätze gehen an Neues.

## Optionale Teile

- **Neue Lektion zuerst** (höchstens eine pro Tag): Ist der nächste offene Lernschritt eine Lektion und wurde heute noch keine vorgeschlagen, öffnet der Knopf
  zuerst diese Lektion (etwa 2 Minuten). Am Ende heißt der Knopf "Weiter mit den Rätseln". Die Begründung nennt die Lektion; die Nebenzeile "Ohne Lektion
  starten" überspringt sie (sie wird dann nicht als Vorschlag des Tages gezählt, kommt aber morgen wieder).
- **Kurzer Sicherheits-Check zuletzt** (3 Aufgaben, etwa 2 Minuten): nur wenn die Taktikstärke unter 1000 liegt. Er zählt **nicht** als Durchgang des Lernpfads
  (der volle Check mit 10 Aufgaben bleibt der Schritt im Mittelspiel); das Ergebnis steht nur auf der Seite "Für heute erledigt".

## Dauer auf dem Knopf

Schätzung: 0,8 Minuten je Rätsel (10 Rätsel = ca. 8 Minuten), dazu 2 Minuten für die Lektion und 2 für den Check. Gerundet, nur ein Richtwert.

## Heute und "Für heute erledigt"

Die Tagessitzung ersetzt auf Heute die Fälle "fällige Wiederholungen" (b) und "sonst" (f), solange sie heute noch nicht erledigt ist; Rückblick, Partie und
Standortbestimmung behalten ihren Vorrang (`docs/HEUTE.md`). Ist sie erledigt, gelten wieder die bisherigen Fälle (fällig, Lernschritt, Sitzung starten).
Vor der Einstufung gibt es keine Tagessitzung.

Die Seite **Für heute erledigt** (`#/heute/erledigt`) zeigt, wie viele Rätsel richtig waren, die Lektion und den kurzen Check. Der Knopf "Mehr üben" klappt
höchstens drei ruhige Vorschläge auf: noch eine Sitzung mit neuen Rätseln, der nächste Lernschritt, ein offener Rückblick, eine Partie.

## Fortsetzen

Die Rätsel stehen in `taktik.aktiv` (mit Etikett), der Stand der Phase in `tagessitzung.lauf` (`lektion`, `raetsel`, `check`). Nach einem Neuladen heißt der
Knopf "Tagessitzung fortsetzen" und macht an derselben Stelle mit denselben Rätseln weiter. Wer die Sitzung vorzeitig beendet, bekommt die gewohnte
Zusammenfassung; die Tagessitzung gilt dann nicht als erledigt, und Heute bietet sie wieder an (mit neu zusammengestellten Rätseln).

## Speicherformat (Version 9)

- `einstellungen.tagessitzung`: `"kurz"`, `"normal"` oder `"lang"`.
- `tagessitzung.rueckstau` (Wahrheitswert), `.schwaeche` (die letzten 10 gewählten Themen: `{ datum, tag }`), `.lektionDatum` (Tag des letzten Lektionsvorschlags),
  `.lauf` (Sitzung von heute: `datum`, `phase`, `lektion`, `check`, `ergebnis`), `.erledigt` (die letzten 60 Tage: `datum`, `n`, `ok`, `lektion`, `check`).
- `taktik.versuche[].th`: die Themen des Rätsels.
- Die Umstellung von Version 8 ergänzt alles mit Standardwerten. Export und Import laufen wie bisher über `js/storage.js` (Prüfung in `validate`).
