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

import { eroeffnungsCheck } from "../../js/eroeffnungscheck.js";

const ja = (c, id) => c.punkte.find((p) => p.id === id).ja;

test("Eröffnungs-Check: Beispielpartie mit Rochade, Mitte, Entwicklung und später Dame", () => {
  // 1.e4 e5 2.Sf3 Sc6 3.Lc4 Lc5 4.O-O Sf6 5.d3 d6 6.Sc3 O-O: Weiß rochiert in Zug 4, hat e4 und drei Figuren entwickelt
  const z = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "e1g1", "g8f6", "d2d3", "d7d6", "b1c3", "e8g8"];
  const w = eroeffnungsCheck(START, z, "w");
  assert.equal(w.anwendbar, true);
  assert.deepEqual(w.punkte.map((p) => p.text), ["Rochiert bis Zug 10", "Mitte besetzt (Bauer auf d4, e4, d5 oder e5 bis Zug 6)", "Mindestens 3 Springer oder Läufer entwickelt bis Zug 10", "Dame nicht vor Zug 8 gezogen"]);
  assert.deepEqual(w.punkte.map((p) => p.ja), [true, true, true, true]);
  const s = eroeffnungsCheck(START, z, "b");
  assert.deepEqual(s.punkte.map((p) => p.ja), [true, true, true, true], "Schwarz: e5, drei Figuren, Rochade in Zug 6");
});

test("Eröffnungs-Check: keine Rochade, keine Mitte, zu wenig entwickelt, Dame früh", () => {
  // Weiß: 1.a3 b6 2.Dd3?? wäre unmöglich; 1.d3 ... 2.Dd2 (Dame vor Zug 8), keine Mitte durch einen Bauern auf d4/e4
  const z = ["a2a3", "a7a6", "b2b3", "b7b6", "d2d3", "d7d6", "d1d2", "e7e6", "d2e3", "g8f6"];
  const w = eroeffnungsCheck(START, z, "w");
  assert.equal(ja(w, "rochade"), false);
  assert.equal(ja(w, "mitte"), false);
  assert.equal(ja(w, "entwicklung"), false);
  assert.equal(ja(w, "dame"), false);
  assert.equal(w.kurz, true, "weniger als 10 Züge");
});

test("Eröffnungs-Check: Dame im 8. Zug ist erlaubt, im 7. nicht; Mitte nur bis Zug 6; Entwicklung zählt jede Figur einmal", () => {
  // 1.Sf3 Sf6 2.Sg1 Sg8 3.Sf3 Sf6 4.Sg1 Sg8 (derselbe Springer vier Mal) -> nur 1 entwickelte Figur
  const z = ["g1f3", "g8f6", "f3g1", "f6g8", "g1f3", "g8f6", "f3g1", "f6g8"];
  assert.equal(ja(eroeffnungsCheck(START, z, "w"), "entwicklung"), false);
  // Mitte erst in Zug 7: 1.a3 ... 6.f3 7.e4: zu spät
  const spaet = ["a2a3", "a7a6", "b2b3", "b7b6", "c2c3", "c7c6", "h2h3", "h7h6", "g2g3", "g7g6", "f2f3", "f7f6", "e2e4"];
  assert.equal(ja(eroeffnungsCheck(START, spaet, "w"), "mitte"), false);
  const sechs = ["a2a3", "a7a6", "b2b3", "b7b6", "c2c3", "c7c6", "h2h3", "h7h6", "g2g3", "g7g6", "e2e4"];
  assert.equal(ja(eroeffnungsCheck(START, sechs, "w"), "mitte"), true, "e4 im 6. Zug zählt noch");
});

test("Eröffnungs-Check: Dame-Grenze (Zug 7 zählt als früh, Zug 8 nicht) und Partie aus anderer Stellung", () => {
  // 1.e3 .. Weiß: e3 (1), a3 (2), b3 (3), c3 (4), h3 (5), g3 (6), f3 (7)? Dame d1-e2 erst nach e3: im 7. oder 8. Zug
  const basis = ["e2e3", "a7a6", "a2a3", "b7b6", "b2b3", "c7c6", "c2c3", "d7d6", "h2h3", "h7h6", "g2g3", "g7g6"];
  const im7 = basis.concat(["d1e2", "g8f6"]);
  assert.equal(ja(eroeffnungsCheck(START, im7, "w"), "dame"), false, "Dame im 7. Zug: zu früh");
  const im8 = basis.concat(["a3a4", "a6a5", "d1e2", "g8f6"]);
  assert.equal(ja(eroeffnungsCheck(START, im8, "w"), "dame"), true, "Dame im 8. Zug: erlaubt");
  const anders = eroeffnungsCheck("4k3/8/8/8/8/8/4P3/4K3 w - - 0 1", ["e2e4"], "w");
  assert.equal(anders.anwendbar, false);
  assert.deepEqual(anders.punkte, []);
});
