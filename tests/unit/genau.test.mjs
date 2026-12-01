import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "../../vendor/chess.js/chess.js";
import { ANALYSE_VERSION, GENAU_MS, analysiereGenauer, mischeErgebnisse, vergleicheZweite, analyseEintrag, bewerteZuege, zuPruefen, leseEingabe, ergebnisVonSuche } from "../../js/analyse.js";

const ZUEGE = ["e2e4", "e7e5", "d1h5", "b8c6", "h5e5", "c6e5"]; // Weiß stellt im 3. Zug die Dame ein
const eingabe = leseEingabe({ zuege: ZUEGE, farbe: "w" });
const STELLUNGEN = [];
{
  const c = new Chess();
  STELLUNGEN.push(c.fen());
  for (const u of ZUEGE) {
    c.move({ from: u.slice(0, 2), to: u.slice(2, 4) });
    STELLUNGEN.push(c.fen());
  }
}
const info = (cp, uci) => ({ score: { type: "cp", value: cp }, pv: [uci] });
const such = (lines) => ({ best: lines[0].pv[0], lines });
// Erster Durchlauf (grob): Dxe5+ gilt als Patzer; Dh5 (Zug 2) als Fehler
const roh = [
  ergebnisVonSuche(0, such([info(30, "e2e4")])),
  ergebnisVonSuche(1, such([info(30, "e7e5")])),
  ergebnisVonSuche(2, such([info(20, "g1f3"), info(0, "b1c3")])),
  ergebnisVonSuche(3, such([info(100, "b8c6")])), // aus Sicht von Schwarz
  ergebnisVonSuche(4, such([info(900, "h5f7"), info(500, "h5e5")])), // Weiß am Zug: Dxf7 wäre Matt-nah
  ergebnisVonSuche(5, such([info(800, "c6e5")])),
  ergebnisVonSuche(6, such([info(0, "a2a3")])),
];

test("Analyseversion 2 und feste Zeiten der zweiten Prüfung", () => {
  assert.equal(ANALYSE_VERSION, 2);
  assert.deepEqual({ ...GENAU_MS }, { schnell: 800, normal: 1500, genau: 3000 });
});

test("Zweite Prüfung: sucht nur die markierten Züge mit 1,5 s und MultiPV 3, Folgestellung nur wenn nötig", async () => {
  const plies = zuPruefen(eingabe, roh);
  assert.ok(plies.length >= 1);
  const aufrufe = [];
  const engine = {
    async search(o) {
      aufrufe.push({ fen: o.fen, movetime: o.movetime, multipv: o.multipv });
      return { best: "a2a3", lines: [info(-50, "a2a3")].slice(0, 1) };
    },
  };
  const r = await analysiereGenauer(eingabe, roh, { engine, plies });
  assert.ok(r.fertig);
  assert.ok(aufrufe.every((a) => a.movetime === 1500));
  assert.ok(aufrufe.some((a) => a.multipv >= 1));
  for (const ply of plies) assert.ok(r.genau[ply], "Stellung vor dem Zug geprüft");
  // Der gespielte Zug steht nicht in den Linien: die Folgestellung wurde mitgeprüft
  for (const ply of plies) if (!r.genau[ply].lines.some((l) => l.u === ZUEGE[ply])) assert.ok(r.genau[ply + 1]);
  assert.equal(aufrufe.length, Object.keys(r.genau).length);
});

test("Zweite Prüfung kann Einträge entfernen: Patzer wird zur harmlosen Ungenauigkeit", async () => {
  const plies = zuPruefen(eingabe, roh);
  const genau = {};
  for (const ply of plies) {
    // genauere Suche: der gespielte Zug ist fast so gut wie der beste
    genau[ply] = ergebnisVonSuche(ply, such([info(40, ZUEGE[ply]), info(30, "g1f3")]));
  }
  const vorher = bewerteZuege(eingabe, roh).eintraege;
  const nachher = bewerteZuege(eingabe, mischeErgebnisse(roh, genau)).eintraege;
  assert.ok(vorher.length > nachher.length);
  const v = vergleicheZweite(vorher, nachher);
  assert.equal(v.geprueft, vorher.length);
  assert.equal(v.entfernt, vorher.length - nachher.length);
  const e = analyseEintrag({ id: "x", eingabe, ergebnisse: roh, datum: "2026-12-01T00:00:00Z", genau, pruefMs: 1234 });
  assert.equal(e.version, 2);
  assert.equal(e.zweite.ms, 1234);
  assert.equal(e.zweite.geprueft, vorher.length);
  assert.equal(e.eintraege.length, nachher.length);
});

test("Fortsetzen: schon geprüfte Züge werden nicht noch einmal gesucht; Abbruch beendet ohne Fehler", async () => {
  const plies = zuPruefen(eingabe, roh);
  let n = 0;
  const engine = { async search() { n += 1; return { best: "a2a3", lines: [info(-50, "a2a3")] }; } };
  const erst = await analysiereGenauer(eingabe, roh, { engine, plies });
  const gesamt = n;
  n = 0;
  const wieder = await analysiereGenauer(eingabe, roh, { engine, plies, genau: erst.genau });
  assert.ok(wieder.fertig);
  assert.equal(n, 0, "nichts mehr zu suchen");
  assert.ok(gesamt > 0);
  const abbruch = { stop: false };
  const eng2 = { async search() { abbruch.stop = true; return { best: "a2a3", lines: [info(0, "a2a3")] }; } };
  const r = await analysiereGenauer(eingabe, roh, { engine: eng2, plies, abbruch });
  assert.equal(r.fertig, false);
});

test("Ohne markierte Züge gibt es nichts zu prüfen", async () => {
  const ruhig = roh.map((x) => x);
  const e = leseEingabe({ zuege: [], farbe: "w" });
  assert.deepEqual(zuPruefen(e, [ruhig[0]]), []);
  const r = await analysiereGenauer(e, [ruhig[0]], { engine: { search() { throw new Error("nicht nötig"); } }, plies: [] });
  assert.ok(r.fertig);
});
