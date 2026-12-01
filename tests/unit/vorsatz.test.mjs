import test from "node:test";
import assert from "node:assert/strict";
import { SAETZE, SATZ_IDS, vorschlag, zaehlerAus, vorsatzZeile, waehleVorsatz, uebernimmVorsatz } from "../../js/vorsatz.js";
import { rochiertBis } from "../../js/eroeffnungscheck.js";
import { defaults } from "../../js/storage.js";

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const mk = (ursachen, zuegeUci = []) => ({ startFen: START, zuegeUci, farbe: "w", eintraege: ursachen.map((u, i) => ({ ply: i * 2, ursache: u })) });
// Weiß rochiert im 4. Zug: 1.e4 e5 2.Sf3 Sc6 3.Lc4 Lc5 4.O-O
const MIT_ROCHADE = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "e1g1"];

test("Die vier Sätze stehen genau so da", () => {
  assert.deepEqual(SATZ_IDS, ["figur", "drohung", "chance", "rochade"]);
  assert.equal(SAETZE.figur.satz, "Wenn ich ziehen will, prüfe ich zuerst: Ist meine Figur danach gedeckt?");
  assert.equal(SAETZE.drohung.satz, "Wenn der Gegner gezogen hat, prüfe ich zuerst: Was greift er jetzt an?");
  assert.equal(SAETZE.chance.satz, "Wenn ich am Zug bin, prüfe ich zuerst: Gibt es Schach, Schlagen oder eine Drohung?");
  assert.equal(SAETZE.rochade.satz, "Ich rochiere bis Zug 10.");
});

test("Vorschlag nach der häufigsten Ursache", () => {
  assert.equal(vorschlag(mk(["figur", "figur", "drohung"])), "figur");
  assert.equal(vorschlag(mk(["drohung", "matt", "figur"])), "drohung", "Matt erlaubt zählt als Drohung");
  assert.equal(vorschlag(mk(["chance", "chance", "figur"])), "chance");
  assert.equal(vorschlag(mk(["figur", "drohung"])), "figur", "Gleichstand: Figur zuerst");
  assert.equal(vorschlag(mk(["sonstig", "sonstig"])), "rochade");
  assert.equal(vorschlag(mk([])), "rochade");
});

test("Rochade bis Zug 10 wird aus den Zügen berechnet, nur für den Spieler", () => {
  assert.equal(rochiertBis(START, MIT_ROCHADE, "w"), true);
  assert.equal(rochiertBis(START, MIT_ROCHADE, "b"), false);
  assert.equal(rochiertBis(START, ["e2e4", "e7e5", "g1f3", "b8c6"], "w"), false);
  // Rochade erst im 11. Zug zählt nicht
  const spaet = ["g1f3", "g8f6", "e2e3", "e7e6", "f1e2", "f8e7", "a2a3", "a7a6", "b2b3", "b7b6", "c2c3", "c7c6", "d2d3", "d7d6", "h2h3", "h7h6", "a3a4", "a6a5", "b3b4", "b6b5", "e1g1"];
  assert.equal(rochiertBis(START, spaet, "w"), false);
  assert.equal(rochiertBis(START, spaet.slice(0, 20), "w"), false);
  assert.equal(rochiertBis(START, ["g1f3", "g8f6", "e2e3", "e7e6", "f1e2", "f8e7", "e1g1"], "w"), true);
});

test("Zähler und sachliche Zeile ohne Wertung", () => {
  const a = mk(["figur"], MIT_ROCHADE);
  assert.equal(zaehlerAus("figur", a), 1);
  assert.equal(zaehlerAus("drohung", a), 0);
  assert.equal(zaehlerAus("rochade", a), 1);
  assert.equal(vorsatzZeile({ satz: "figur", von: "x", vorher: 3 }, a), "Vorsatz: Figuren nicht einstellen. Diesmal 1, in der letzten Partie 3.");
  assert.equal(vorsatzZeile({ satz: "rochade", von: "x", vorher: 0 }, a), "Vorsatz: Bis Zug 10 rochieren. Diesmal ja, in der letzten Partie nein.");
  assert.equal(vorsatzZeile(null, a), null);
  for (const satz of SATZ_IDS) assert.doesNotMatch(vorsatzZeile({ satz, von: "x", vorher: 1 }, a), /Erfolg|Fehlschlag|geschafft|Serie|leider/i);
});

test("Ein Vorsatz gleichzeitig: Wahl, Ersetzen, Überspringen, Übernahme beim Start der nächsten Partie", () => {
  const d = defaults();
  d.spielen.partien.push({ id: "p1", modus: "partie", einschaetzung: null, vorsatz: null, vorsatzAus: null });
  const a = mk(["figur", "figur", "chance"]);
  assert.ok(waehleVorsatz(d, "p1", "figur", a));
  assert.deepEqual(d.spielen.vorsatz, { satz: "figur", von: "p1", zaehler: 2 });
  assert.deepEqual(d.spielen.partien[0].vorsatz, { satz: "figur", zaehler: 2 });
  waehleVorsatz(d, "p1", "chance", a);
  assert.deepEqual(d.spielen.vorsatz, { satz: "chance", von: "p1", zaehler: 1 }, "ersetzt, nie zwei");
  assert.equal(waehleVorsatz(d, "p1", "quatsch", a), false);
  assert.equal(waehleVorsatz(d, "gibt-es-nicht", "figur", a), false);
  // Grundmatt übernimmt den Vorsatz nicht
  const gm = { modus: "grundmatt" };
  assert.equal(uebernimmVorsatz(d, gm), false);
  assert.ok(d.spielen.vorsatz);
  const neu = { modus: "partie" };
  assert.ok(uebernimmVorsatz(d, neu));
  assert.deepEqual(neu.vorsatzAus, { satz: "chance", von: "p1", vorher: 1 });
  assert.equal(d.spielen.vorsatz, null, "nach dem Start verbraucht");
  assert.equal(uebernimmVorsatz(d, { modus: "partie" }), false);
  // Überspringen löscht den offenen Vorsatz dieser Partie
  waehleVorsatz(d, "p1", "figur", a);
  waehleVorsatz(d, "p1", null, a);
  assert.equal(d.spielen.vorsatz, null);
  assert.equal(d.spielen.partien[0].vorsatz, null);
});
