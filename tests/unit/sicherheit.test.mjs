// Sicherheits-Check: "ungedeckt", "schwach gedeckt" und "angegriffen" werden mit bekannten Stellungen geprüft.
import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "../../vendor/chess.js/chess.js";
import { mitGegnerAmZug, tauschGewinn, figurenInGefahr, drohungen, ablenker, zugText, bewerteGefahr, aufgabeB, baueDurchgang, eigeneStellungen, schwierigkeit } from "../../js/sicherheit.js";

const felder = (fen) => (figurenInGefahr(fen) || []).map((x) => x.square);
const zufall = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();

test("Stellung mit Gegner am Zug; im Schach geht es nicht", () => {
  const g = mitGegnerAmZug("4k3/8/8/8/8/r1N5/8/4K3 w - - 0 1");
  assert.equal(g.turn(), "b");
  assert.equal(mitGegnerAmZug("4k3/8/8/8/8/8/4r3/4K3 w - - 0 1"), null, "Weiß steht im Schach");
  assert.equal(figurenInGefahr("4k3/8/8/8/8/8/4r3/4K3 w - - 0 1"), null);
});

test("ungedeckte angegriffene Figur ist in Gefahr", () => {
  // Weiß: Springer c3 wird vom schwarzen Turm a3 angegriffen, niemand deckt ihn.
  const g = figurenInGefahr("4k3/8/8/8/8/r1N5/8/4K3 w - - 0 1");
  assert.deepEqual(g.map((x) => [x.square, x.type, x.grund]), [["c3", "n", "ungedeckt"]]);
});

test("angegriffen, aber ausreichend gedeckt: nicht in Gefahr", () => {
  // Der Bauer b2 deckt den Springer: Turm schlägt Springer (3), Bauer schlägt Turm (5): kein Gewinn.
  assert.deepEqual(felder("4k3/8/8/8/8/r1N5/1P6/4K3 w - - 0 1"), []);
  // Die Dame ist angegriffen, aber vom König gedeckt, und der Angreifer ist wertvoller als nichts: Turm gegen Dame geht nicht.
  assert.deepEqual(felder("4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1"), []);
});

test("zu schwach gedeckt: Angriff durch einen Bauern gewinnt Material, auch wenn die Figur gedeckt ist", () => {
  // Springer c3 ist vom Läufer b2 gedeckt, aber der schwarze Bauer d4 greift ihn an: Bauer (1) gegen Springer (3).
  const g = figurenInGefahr("4k3/8/8/8/3p4/2N5/1B6/4K3 w - - 0 1");
  assert.deepEqual(g.map((x) => [x.square, x.grund]), [["c3", "schwach gedeckt"]]);
});

test("zweimal angegriffen, einmal gedeckt: Tauschrechnung", () => {
  // Springer e5 wird von zwei Türmen (e8, e7) angegriffen und nur vom Läufer c3 gedeckt: Turm nimmt (3), Läufer nimmt (5), Turm nimmt (3): Gegner gewinnt.
  assert.deepEqual(felder("4r1k1/4r3/8/4N3/8/2B5/8/4K3 w - - 0 1"), ["e5"]);
});

test("eine gefesselte Figur kann nicht schlagen: dann ist die Figur nicht in Gefahr", () => {
  // Schwarzer Turm e7 ist von Weiß' Turm e1 an den König e8 gefesselt (König auf e8). Er greift Springer a7 an, kann aber nicht dorthin schlagen.
  assert.deepEqual(felder("4k3/N3r3/8/8/8/8/8/4RK2 w - - 0 1"), []);
});

test("Bauern und König zählen nicht als Figuren zum Antippen", () => {
  assert.deepEqual(felder("4k3/8/8/8/3p4/2P5/8/4K3 w - - 0 1"), []);
});

test("Tauschgewinn: einfache Fälle", () => {
  const c = new Chess("4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1");
  assert.equal(tauschGewinn(c, "d5"), 9, "Turm schlägt Dame, kein Rückschlag");
});

test("Drohungen: Matt in 1 steht ganz oben", () => {
  // Schwarz ist am Zug, Weiß droht Td8 matt (Grundreihenmatt).
  const d = drohungen("6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1");
  assert.equal(d[0].uci, "d1d8");
  assert.equal(d[0].matt, true);
});

test("Drohungen: Schlagen einer ungedeckten Figur; gedeckte Figur schlagen ist keine Drohung", () => {
  const d = drohungen("4k3/8/8/8/8/r1N5/8/4K3 w - - 0 1");
  assert.equal(d.length, 1);
  assert.deepEqual([d[0].uci, d[0].wert, d[0].schlaegt], ["a3c3", 3, "n"]);
  assert.deepEqual(drohungen("4k3/8/8/8/8/r1N5/1P6/4K3 w - - 0 1"), []);
});

test("Ablenker gewinnen nichts, geben kein Schach und sind legale Züge", () => {
  const fen = "4k3/8/8/8/8/r1N5/8/4K3 w - - 0 1";
  const a = ablenker(fen, ["a3c3"], { anzahl: 2, zufall });
  assert.equal(a.length, 2);
  const g = mitGegnerAmZug(fen);
  for (const x of a) {
    const z = g.moves({ verbose: true }).find((m) => m.from === x.from && m.to === x.to);
    assert.ok(z, "legal");
    assert.notEqual(x.uci, "a3c3");
    g.move(z);
    assert.equal(g.isCheck(), false);
    g.undo();
  }
});

test("Aufgabe B: drei verschiedene Wahlmöglichkeiten, genau eine richtig", () => {
  const b = aufgabeB("4k3/8/8/8/8/r1N5/8/4K3 w - - 0 1", { zufall });
  assert.equal(b.optionen.length, 3);
  assert.equal(new Set(b.optionen.map((x) => x.uci)).size, 3);
  assert.equal(b.optionen.filter((x) => x.richtig).length, 1);
  assert.equal(b.richtig.uci, "a3c3");
  assert.equal(aufgabeB("4k3/8/8/8/8/8/8/4K3 w - - 0 1"), null, "ohne Drohung keine Aufgabe B");
});

test("Zugtexte in einfachem Deutsch", () => {
  assert.equal(zugText({ zieher: "n", from: "c3", to: "e5", schlaegt: "b" }), "Der Springer auf c3 schlägt den Läufer auf e5.");
  assert.equal(zugText({ zieher: "q", from: "d1", to: "h5", schlaegt: null }), "Die Dame auf d1 geht nach h5.");
  assert.equal(zugText({ zieher: "r", from: "d1", to: "d8", schlaegt: null }, { matt: true }), "Der Turm auf d1 setzt Matt auf d8.");
  assert.equal(zugText({ zieher: "r", from: "a1", to: "a7", schlaegt: "p" }), "Der Turm auf a1 schlägt den Bauern auf a7.");
});

test("Bewertung von Aufgabe A: fehlende und zu viele Felder", () => {
  assert.deepEqual(bewerteGefahr(["c3", "e5"], ["c3", "e5"]), { richtig: true, fehlend: [], zuViel: [], getroffen: ["c3", "e5"] });
  assert.deepEqual(bewerteGefahr(["c3"], ["d4"]), { richtig: false, fehlend: ["c3"], zuViel: ["d4"], getroffen: [] });
  assert.equal(bewerteGefahr([], []).richtig, true);
});

test("Schwierigkeit: leichte Stellungen haben wenige Figuren und niedrige Wertung", () => {
  assert.equal(schwierigkeit("4k3/8/8/8/8/r1N5/8/4K3 w - - 0 1", 420), 1);
  assert.equal(schwierigkeit("r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", 650), 3);
});

const POOL = [];
for (let i = 0; i < 40; i++) POOL.push({ id: "s" + i, fen: "4k3/8/8/8/8/r1N5/8/4K3 w - - 0 1", schwierigkeit: 1 + (i % 3), quelle: "puzzle" });

test("Durchgang: 10 Aufgaben, leichte zuerst, A und B abwechselnd, keine doppelten Stellungen", () => {
  const d = baueDurchgang(POOL, { zufall });
  assert.equal(d.length, 10);
  assert.deepEqual(d.map((x) => x.schwierigkeit), [...d.map((x) => x.schwierigkeit)].sort((a, b) => a - b));
  assert.equal(new Set(d.map((x) => x.id)).size, 10);
  assert.deepEqual(d.map((x) => x.art), ["A", "B", "A", "B", "A", "B", "A", "B", "A", "B"]);
});

test("Durchgang meidet die Stellungen des letzten Durchgangs, solange genug andere da sind", () => {
  const d1 = baueDurchgang(POOL, { zufall });
  const d2 = baueDurchgang(POOL, { zufall, kuerzlich: d1.map((x) => x.id) });
  assert.equal(d2.filter((x) => d1.some((y) => y.id === x.id)).length, 0);
});

test("Eigene Partien: Stellungen vor eigenen Zügen mit einer Figur in Gefahr", () => {
  // Nach 7... h6 greift der schwarze Bauer den Läufer g5 an (vom Springer f3 nur schwach gedeckt): Das ist die Stellung vor dem 8. weißen Zug.
  const c = new Chess();
  for (const z of ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "O-O", "Nf6", "d3", "d6", "Bg5", "Bg4", "Nc3", "h6", "a3"]) c.move(z);
  const pgn = c.pgn();
  const s = eigeneStellungen([{ id: "p1", pgn, farbe: "w" }]);
  assert.ok(s.length >= 1 && s.every((x) => x.quelle === "partie" && x.fen && figurenInGefahr(x.fen).length >= 1));
  assert.ok(figurenInGefahr(s[0].fen).some((f) => f.square === "g5"));
  assert.deepEqual(eigeneStellungen([{ id: "x", pgn: "kein pgn", farbe: "w" }, { id: "y", pgn, farbe: "z" }, null]), []);
});
