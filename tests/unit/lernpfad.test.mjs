// Lernpfad: Schritte je Bereich, Status als Wort, empfohlener Schritt, Stand der Karte.
import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../../js/storage.js";
import { markiereGesehen, registriereUebung, registriereSicherheit } from "../../js/lernen.js";
import { schritteFuer, schrittStatus, naechsterSchrittImBereich, empfohlenerSchritt, kartenStand, BEREICHE, EMPFEHLUNG, UEBUNG_ERLEDIGT_AB } from "../../js/lernpfad.js";

const INDEX = [
  { id: "matt-in-1", bereich: "mittelspiel", titel: "Matt in 1", thema: "mateIn1", uebung: true },
  { id: "gabel", bereich: "mittelspiel", titel: "Gabel", thema: "fork", uebung: true },
  { id: "spiess", bereich: "mittelspiel", titel: "Spieß", thema: "skewer", uebung: false },
  { id: "drei-ziele", bereich: "eroeffnung", titel: "Die drei Ziele", thema: null, uebung: false },
];
const neu = () => defaults(new Date("2026-11-29T10:00:00Z"));

test("Bereiche: drei, Empfehlung beginnt im Mittelspiel", () => {
  assert.deepEqual(BEREICHE.map((b) => b.id), ["eroeffnung", "mittelspiel", "endspiel"]);
  assert.equal(EMPFEHLUNG[0], "mittelspiel");
});

test("Schritte: im Mittelspiel zuerst der Sicherheits-Check, dann Lektion und Übung (nur mit Übung) in der Reihenfolge der Liste", () => {
  assert.deepEqual(schritteFuer("mittelspiel", INDEX).map((s) => s.id), ["sicherheit", "lektion:matt-in-1", "uebung:mateIn1", "lektion:gabel", "uebung:fork", "lektion:spiess"]);
  assert.deepEqual(schritteFuer("eroeffnung", INDEX).map((s) => s.titel), ["Die drei Ziele, Lektion", "Gute Entwicklungszüge, Übung"]);
  // Eine Lektion mit der Übungsart "entwicklung" bekommt keinen eigenen Übungsschritt: Die Übung steht einmal am Ende des Bereichs.
  const zwei = [{ id: "ziele", bereich: "eroeffnung", titel: "Die drei Ziele", thema: null, uebung: true, uebungsart: "entwicklung" }, { id: "fehler", bereich: "eroeffnung", titel: "Typische Fehler", thema: null, uebung: true, uebungsart: "entwicklung" }];
  assert.deepEqual(schritteFuer("eroeffnung", zwei).map((s) => s.id), ["lektion:ziele", "lektion:fehler", "entwicklung"]);
  assert.deepEqual(schritteFuer("eroeffnung", []).map((s) => s.id), ["entwicklung"]);
});

test("Endspiel ohne eingebundene Lektionen: die beiden Grundmatt-Übungen, dann die gemischten Endspiel-Rätsel", () => {
  assert.deepEqual(schritteFuer("endspiel", []).map((s) => s.id), ["grundmatt:dame", "grundmatt:turm", "uebung:endgame"]);
  const mit = [{ id: "dame-koenig", bereich: "endspiel", titel: "Dame und König gegen König", thema: null, uebung: true, uebungsart: "grundmatt-dame" }];
  assert.deepEqual(schritteFuer("endspiel", mit).map((s) => s.id), ["lektion:dame-koenig", "grundmatt:dame", "uebung:endgame"]);
  // Die Lektion zur Opposition hat ein Thema (pawnEndgame) und damit eine Themen-Übung.
  const opp = [{ id: "opposition", bereich: "endspiel", titel: "König und Bauer gegen König: Opposition", thema: "pawnEndgame", uebung: true }];
  assert.deepEqual(schritteFuer("endspiel", opp).map((s) => s.id), ["lektion:opposition", "uebung:pawnEndgame", "grundmatt:dame", "grundmatt:turm", "uebung:endgame"]);
});

test("Status: neu, gesehen, Übung x von y; Übung ist ab 10 Rätseln erledigt", () => {
  const d = neu();
  const [lektion, uebung] = schritteFuer("mittelspiel", INDEX).filter((s) => s.art !== "sicherheit");
  assert.deepEqual(schrittStatus(d, lektion), { wort: "neu", erledigt: false, begonnen: false });
  markiereGesehen(d, "matt-in-1");
  assert.equal(schrittStatus(d, lektion).wort, "gesehen");
  assert.equal(schrittStatus(d, uebung).wort, "neu");
  for (let i = 0; i < 4; i++) registriereUebung(d, "mateIn1", i !== 3);
  assert.deepEqual(schrittStatus(d, uebung), { wort: "Übung: 3 von 4", erledigt: false, begonnen: true });
  for (let i = 0; i < UEBUNG_ERLEDIGT_AB; i++) registriereUebung(d, "mateIn1", true);
  assert.equal(schrittStatus(d, uebung).erledigt, true);
  assert.equal(schrittStatus(d, uebung).wort, "Übung: 10 von 10");
});

test("Status der Grundmatts: letzte 5 Versuche, erledigt ab 5 Versuchen; andere Figur und andere Modi zählen nicht", () => {
  const d = neu();
  const dame = schritteFuer("endspiel", [])[0];
  const v = (o) => ({ modus: "grundmatt", art: "dame", matt: true, mattIn: 8, ...o });
  d.spielen.versuche.push(v({}), v({ matt: false }), v({ art: "turm" }), { modus: "vorteil", art: "dame", ausgang: "gewonnen" });
  assert.deepEqual(schrittStatus(d, dame), { wort: "Übung: 1 von 2", erledigt: false, begonnen: true });
  d.spielen.versuche.push(v({}), v({}), v({}));
  assert.equal(schrittStatus(d, dame).erledigt, true);
});

test("Sicherheits-Check: erledigt nach dem ersten Durchgang, zeigt das letzte Ergebnis", () => {
  const d = neu();
  const s = { id: "sicherheit", art: "sicherheit", titel: "Sicherheits-Check" };
  assert.equal(schrittStatus(d, s).wort, "neu");
  registriereSicherheit(d, 7, 10);
  assert.deepEqual(schrittStatus(d, s), { wort: "Zuletzt: 7 von 10", erledigt: true, begonnen: true });
});

test("Empfehlung: erster nicht erledigter Schritt, bereichsübergreifend zuerst Mittelspiel; es gibt keine Sperre", () => {
  const d = neu();
  assert.equal(empfohlenerSchritt(d, INDEX).schritt.id, "sicherheit");
  registriereSicherheit(d, 6, 10);
  assert.equal(empfohlenerSchritt(d, INDEX).schritt.id, "lektion:matt-in-1");
  markiereGesehen(d, "matt-in-1");
  assert.equal(empfohlenerSchritt(d, INDEX).schritt.id, "uebung:mateIn1");
  // Wer später etwas überspringt, bekommt trotzdem den ersten offenen Schritt genannt.
  markiereGesehen(d, "gabel");
  assert.equal(naechsterSchrittImBereich(d, schritteFuer("mittelspiel", INDEX)).id, "uebung:mateIn1");
  for (const id of ["spiess"]) markiereGesehen(d, id);
  for (const t of ["mateIn1", "fork"]) for (let i = 0; i < 10; i++) registriereUebung(d, t, true);
  const rest = empfohlenerSchritt(d, INDEX);
  assert.equal(rest.bereich, "endspiel");
  assert.equal(rest.schritt.id, "grundmatt:dame");
});

test("Empfehlung ist null, wenn alles erledigt ist", () => {
  const d = neu();
  assert.equal(empfohlenerSchritt(d, []).schritt.id, "sicherheit");
  registriereSicherheit(d, 6, 10);
  assert.equal(empfohlenerSchritt(d, []).bereich, "endspiel"); // nur die Grundmatts sind offen
  for (let i = 0; i < 10; i++) d.spielen.versuche.push({ modus: "grundmatt", art: i % 2 ? "dame" : "turm", matt: true });
  assert.equal(empfohlenerSchritt(d, []).schritt.id, "uebung:endgame", "zuletzt fehlen die gemischten Endspiel-Rätsel");
  for (let i = 0; i < 10; i++) registriereUebung(d, "endgame", true);
  assert.equal(empfohlenerSchritt(d, []).schritt.id, "entwicklung", "zuletzt fehlen die Entwicklungszüge der Eröffnung");
  for (let i = 0; i < 10; i++) registriereUebung(d, "entwicklung", true);
  assert.equal(empfohlenerSchritt(d, []), null);
});

test("Stand der Karte: 'Noch nicht begonnen' oder 'x von y Schritten erledigt'", () => {
  const d = neu();
  const schritte = schritteFuer("mittelspiel", INDEX);
  assert.equal(kartenStand(d, schritte), "Noch nicht begonnen");
  assert.equal(kartenStand(d, []), "Noch nicht begonnen");
  registriereUebung(d, "fork", false);
  assert.equal(kartenStand(d, schritte), "0 von 6 Schritten erledigt");
  markiereGesehen(d, "matt-in-1");
  assert.equal(kartenStand(d, schritte), "1 von 6 Schritten erledigt");
});

import { themenTreffer, bereichStandZeile, themenImBereich } from "../../js/lernpfad.js";

test("Trefferquote der Themen-Rätsel zählt nur Themen mit mindestens 5 Versuchen", () => {
  const d = neu();
  d.taktik.themen = { fork: { n: 8, ok: 5, ms: 1 }, pin: { n: 4, ok: 4, ms: 1 }, mateIn1: { n: 10, ok: 9, ms: 1 } };
  const t = themenTreffer(d, ["fork", "pin", "mateIn1", "skewer"]);
  assert.deepEqual([t.n, t.ok], [18, 14]);
  assert.deepEqual(t.je.map((x) => x.tag), ["fork", "mateIn1"], "pin hat nur 4 Versuche");
  assert.equal(themenTreffer(d, ["pin"]).quote, null);
});

test("Themen im Bereich: die Themen der Lektionen, ohne Doppelte und ohne leere", () => {
  assert.deepEqual(themenImBereich("mittelspiel", INDEX), ["mateIn1", "fork", "skewer"]);
  assert.deepEqual(themenImBereich("eroeffnung", INDEX), []);
});

test("Zeile zum Stand: Mittelspiel mit Trefferquote und Sicherheits-Check, andere Bereiche nur mit Schritten", () => {
  const d = neu();
  assert.equal(bereichStandZeile(d, "mittelspiel", INDEX), "Noch nicht begonnen. Themen-Rätsel: noch zu wenig Daten (ab 5 Rätseln je Thema). Sicherheits-Check: noch nicht gemacht.");
  assert.equal(bereichStandZeile(d, "eroeffnung", INDEX), "Noch nicht begonnen. Entwicklungszüge: noch zu wenig Daten (ab 5 Zügen).");
  d.taktik.themen = { fork: { n: 8, ok: 5, ms: 1 } };
  markiereGesehen(d, "gabel");
  registriereSicherheit(d, 5, 10);
  registriereSicherheit(d, 8, 10);
  registriereSicherheit(d, 7, 10);
  const z = bereichStandZeile(d, "mittelspiel", INDEX);
  assert.match(z, /^2 von 6 Schritten erledigt\. Themen-Rätsel: 63 Prozent richtig \(5 von 8\)\. Sicherheits-Check zuletzt: 5, 8, 7 von 10\.$/);
});

test("Zeile zum Stand im Endspiel: Züge bis zum Matt der letzten 5 Grundmatt-Versuche und Trefferquote der Endspiel-Rätsel", () => {
  const d = neu();
  assert.equal(bereichStandZeile(d, "endspiel", []), "Noch nicht begonnen. Grundmatt, Züge bis zum Matt (letzte 5 Versuche): Dame: noch keine Versuche, Turm: noch keine Versuche. Endspiel-Rätsel: noch zu wenig Daten (ab 5 Rätseln).");
  const v = (art, matt, mattIn) => ({ modus: "grundmatt", art, matt, mattIn, stufenversion: 2 });
  // Dame: 7 Versuche, die letzten 5 haben Matt in 10, 8, 6 (zwei ohne Matt); Turm: ein Versuch ohne Matt.
  for (const x of [v("dame", true, 30), v("dame", true, 30), v("dame", true, 10), v("dame", false, null), v("dame", true, 8), v("dame", true, 6), v("dame", false, null)]) d.spielen.versuche.push(x);
  d.spielen.versuche.push(v("turm", false, null));
  d.taktik.themen = { endgame: { n: 10, ok: 7, ms: 1 }, pawnEndgame: { n: 5, ok: 5, ms: 1 } };
  const z = bereichStandZeile(d, "endspiel", []);
  assert.match(z, /Dame 8, Turm: noch kein Matt\./, z);
  assert.match(z, /Endspiel-Rätsel: 70 Prozent richtig \(7 von 10\)\./, "nur das Thema endgame zählt, pawnEndgame ist dasselbe Rätsel");
  assert.deepEqual(themenImBereich("endspiel", []), ["endgame"]);
});

test("Zeile zum Stand in der Eröffnung: Trefferquote der Entwicklungszüge (letzte 10, ab 5)", () => {
  const d = neu();
  for (let i = 0; i < 4; i++) registriereUebung(d, "entwicklung", true);
  assert.match(bereichStandZeile(d, "eroeffnung", []), /Entwicklungszüge: noch zu wenig Daten/);
  for (const ok of [true, false, true, true, false, true]) registriereUebung(d, "entwicklung", ok);
  // zehn Ergebnisse: 4 richtige davor und 4 von 6 danach = 8 richtig
  assert.match(bereichStandZeile(d, "eroeffnung", []), /Entwicklungszüge: 80 Prozent richtig \(8 von 10\)\./);
  assert.equal(schrittStatus(d, { id: "entwicklung", art: "entwicklung", titel: "x" }).wort, "Übung: 8 von 10");
});
