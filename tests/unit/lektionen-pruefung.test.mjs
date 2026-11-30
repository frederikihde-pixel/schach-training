// Prüfwerkzeug für die Lektionen (tools/pruefe_lektionen.mjs): Behauptungen, Aufbau, Engine-Prüfung mit der echten Engine in Node.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pruefeBehauptung, pruefeAufbau, pruefeBeispieleOhneEngine, dazwischen, mattZuege, MAX_BILDSCHIRME } from "../../tools/lektionen-lib.mjs";
import { pruefeAlles, pruefeMitEngine, pruefeIndex, zaehleThemen } from "../../tools/pruefe_lektionen.mjs";
import { starteEngine } from "../../tools/uci-node.mjs";

const OK = (fen, zug, b) => {
  const r = pruefeBehauptung(fen, zug, b);
  assert.deepEqual(r.fehler, [], r.fehler.join(" | "));
  return r.felder;
};
const FALSCH = (fen, zug, b, teil) => {
  const r = pruefeBehauptung(fen, zug, b);
  assert.equal(r.ok, false, "hätte durchfallen müssen");
  if (teil) assert.match(r.fehler.join(" | "), teil);
};

const MATT1 = "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1";
const UNGEDECKT = "4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1";
const GEDECKT = "4k3/8/2p5/3q4/8/8/8/3RK3 w - - 0 1";
const GABEL = "q3k3/8/4N3/8/8/8/8/4K2R w - - 0 1";
const FESSEL = "3k4/4n3/8/8/8/8/3B4/4K3 w - - 0 1";
const SPIESS = "4q3/8/8/4k3/8/8/8/R4K2 w - - 0 1";
const ABZUG = "3qk3/8/8/8/8/8/3N4/3RK3 w - - 0 1";
const MATT2 = "7k/8/6K1/8/8/8/8/1R6 w - - 0 1";

test("Geometrie: Felder zwischen zwei Feldern", () => {
  assert.deepEqual(dazwischen("a1", "a4"), { felder: ["a2", "a3"], art: "gerade" });
  assert.deepEqual(dazwischen("g5", "d8"), { felder: ["f6", "e7"], art: "diagonal" });
  assert.equal(dazwischen("a1", "b3"), null);
  assert.deepEqual(dazwischen("a1", "a2"), { felder: [], art: "gerade" });
});

test("Matt in 1: richtig und falsch", () => {
  assert.deepEqual(OK(MATT1, "d1d8", { art: "matt_in_1" }), ["d8", "g8"]);
  FALSCH(MATT1, "d1d7", { art: "matt_in_1" }, /nicht matt/);
});

test("Ungedeckte Figur: berechnet aus der Stellung", () => {
  assert.deepEqual(OK(UNGEDECKT, "d1d5", { art: "ungedeckt", feld: "d5" }), ["d1", "d5"]);
  FALSCH(GEDECKT, "d1d5", { art: "ungedeckt", feld: "d5" }, /gedeckt/);
  FALSCH(UNGEDECKT, "d1d2", { art: "ungedeckt", feld: "d5" }, /schlägt nicht/);
  FALSCH(UNGEDECKT, "d1d5", { art: "ungedeckt", feld: "e8" }, /König|keine Figur/);
});

test("Gabel: greift zwei Figuren gleichzeitig an", () => {
  assert.deepEqual(OK(GABEL, "e6c7", { art: "gabel", ziele: ["e8", "a8"] }), ["a8", "c7", "e8"]);
  FALSCH(GABEL, "e6c7", { art: "gabel", ziele: ["e8", "h8"] }, /keine Figur/);
  FALSCH(GABEL, "e6c7", { art: "gabel", ziele: ["e8"] }, /mindestens zwei/);
  FALSCH(GABEL, "e6d4", { art: "gabel", ziele: ["e8", "a8"] }, /greift/);
  // Die gabelnde Figur kann geschlagen werden (schwarzer Läufer deckt c7): keine Gabel, die etwas gewinnt.
  FALSCH("qb2k3/8/4N3/8/8/8/8/4K2R w - - 0 1", "e6c7", { art: "gabel", ziele: ["e8", "a8"] }, /geschlagen|greift/);
});

test("Fesselung und Spieß", () => {
  assert.deepEqual(OK(FESSEL, "d2g5", { art: "fesselung", angreifer: "g5", gefesselt: "e7", dahinter: "d8" }), ["d8", "e7", "g5"]);
  FALSCH(FESSEL, "d2e3", { art: "fesselung", angreifer: "g5", gefesselt: "e7", dahinter: "d8" }, /steht kein/);
  assert.deepEqual(OK(SPIESS, "a1e1", { art: "spiess", angreifer: "e1", vorne: "e5", hinten: "e8" }), ["e1", "e5", "e8"]);
  // Vorne die Dame, hinten der König wäre eine Fesselung, kein Spieß.
  FALSCH("4k3/8/8/4q3/8/8/8/R4K2 w - - 0 1", "a1e1", { art: "spiess", angreifer: "e1", vorne: "e5", hinten: "e8" }, /mehr wert/);
});

test("Abzugsangriff: die Linie wird frei", () => {
  assert.deepEqual(OK(ABZUG, "d2e4", { art: "abzugsangriff", angreifer: "d1", ziel: "d8" }), ["d1", "d8", "e4"]);
  FALSCH(ABZUG, "e1f1", { art: "abzugsangriff", angreifer: "d1", ziel: "d8" }, /zwischen|schon vor/);
});

test("Matt in 2: für jede Antwort gibt es ein Matt", () => {
  assert.deepEqual(OK(MATT2, "b1b7", { art: "matt_in_2" }), ["b7", "h8"]);
  FALSCH(MATT2, "g6f5", { art: "matt_in_2" }, /kein Matt/);
  FALSCH(MATT1, "d1d8", { art: "matt_in_2" }, /Matt in 1/);
});

test("Unbekannte Behauptung, ungültiger Zug und ungültige Stellung fallen durch", () => {
  FALSCH(MATT1, "d1d8", { art: "erfunden" }, /Unbekannte/);
  FALSCH(MATT1, "d1h5", { art: "matt_in_1" }, /ungültig/);
  FALSCH("das ist keine Stellung", "d1d8", { art: "matt_in_1" }, /ungültig/);
});

function lektion(aenderung = (l) => l) {
  return aenderung({
    id: "gabel-test", bereich: "mittelspiel", titel: "Gabel", thema: "fork", uebung: true,
    bildschirme: [
      { art: "idee", text: ["Eine Figur greift zwei Figuren zugleich an.", "Der Gegner kann nur eine retten."] },
      { art: "beispiel", beispiel: 0 },
      { art: "aufgabe", beispiel: 0, aufgabe: "Finde den Zug." },
      { art: "merksatz", text: "Suche Züge, die zwei Figuren zugleich angreifen." },
      { art: "ende", uebung: true },
    ],
    beispiele: [{ fen: GABEL, zug: "e6c7", behauptung: { art: "gabel", ziele: ["e8", "a8"] }, markiert: ["a8", "c7", "e8"], erklaerung: "Der Springer greift König und Turm an.", richtig: ["e6c7", "h1h8"] }],
  });
}

test("Aufbau: eine gute Lektion besteht, Beispiele und markierte Felder stimmen", () => {
  assert.deepEqual(pruefeAufbau(lektion()), []);
  assert.deepEqual(pruefeBeispieleOhneEngine(lektion()), [{ index: 0, fehler: [] }]);
});

test("Aufbau: höchstens 5 Bildschirme, Reihenfolge, Satzzahl, Länge, Emojis", () => {
  assert.equal(MAX_BILDSCHIRME, 5);
  const fehler = (f) => pruefeAufbau(lektion(f)).join(" | ");
  assert.match(fehler((l) => (l.bildschirme.splice(2, 0, { art: "beispiel", beispiel: 0 }), l)), /Bildschirme/);
  assert.match(fehler((l) => (l.bildschirme.reverse(), l)), /Reihenfolge|letzte/);
  assert.match(fehler((l) => ((l.bildschirme[0].text = ["Nur ein Satz."]), l)), /2 bis 3/);
  assert.match(fehler((l) => ((l.bildschirme[3].text = "Erster Satz. Zweiter Satz."), l)), /genau ein Satz/);
  assert.match(fehler((l) => ((l.bildschirme[0].text = ["Das ist ein sehr langer Satz, der viel zu viele Wörter enthält und deshalb für einen Anfänger auf dem Handy nicht mehr gut lesbar ist.", "Kurz."]), l)), /zu lang/);
  assert.match(fehler((l) => ((l.beispiele[0].erklaerung = "Gut \u{1F600}"), l)), /Emoji/);
  assert.match(fehler((l) => (delete l.beispiele[0].richtig, l)), /richtig/);
  assert.match(fehler((l) => ((l.bereich = "turnier"), l)), /bereich/);
  assert.match(fehler((l) => ((l.beispiele[0].fen = "kaputt"), l)), /Stellung ungültig/);
});

test("Markierte Felder müssen genau die betroffenen Figuren sein", () => {
  const l = lektion((x) => ((x.beispiele[0].markiert = ["c7", "e8"]), x));
  assert.match(pruefeBeispieleOhneEngine(l)[0].fehler.join(" "), /Markierte Felder/);
});

test("Übung nur bei genug Rätseln: Zähler aus den Bändern, Gabel ja, Spieß nein", () => {
  const z = zaehleThemen();
  assert.ok(z.fork >= 150 && z.mateIn1 >= 150 && z.pin >= 150);
  assert.ok(z.skewer < 150, `Spieß hat ${z.skewer}`);
});

test("Engine: guter Zug besteht, schlechter Zug fällt durch, Liste der richtigen Züge wird geprüft", async () => {
  const eng = starteEngine();
  try {
    const gut = await pruefeMitEngine(eng, { fen: GABEL, zug: "e6c7", richtig: ["e6c7", "h1h8"] }, { tiefe: 12 });
    assert.deepEqual(gut.fehler, []);
    const schlecht = await pruefeMitEngine(eng, { fen: GABEL, zug: "h1h2" }, { tiefe: 12 });
    assert.match(schlecht.fehler.join(" "), /Centipawn schlechter/);
    const matt = await pruefeMitEngine(eng, { fen: MATT1, zug: "d1d8", richtig: ["d1d8"] }, { tiefe: 12 });
    assert.deepEqual(matt.fehler, []);
    const zuViel = await pruefeMitEngine(eng, { fen: MATT1, zug: "d1d8", richtig: ["d1d8", "d1d7"] }, { tiefe: 12 });
    assert.match(zuViel.fehler.join(" "), /stimmt nicht/);
  } finally {
    await eng.schliessen();
  }
});

function ordnerMit(lektionen) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lektionen-"));
  for (const l of lektionen) fs.writeFileSync(path.join(dir, `${l.id}.json`), JSON.stringify(l));
  fs.writeFileSync(path.join(dir, "index.json"), JSON.stringify({ version: 1, lektionen: lektionen.map((l) => ({ id: l.id, datei: `${l.id}.json`, bereich: l.bereich, titel: l.titel, thema: l.thema, uebung: l.uebung, ...(l.uebungsart ? { uebungsart: l.uebungsart } : {}) })) }));
  return dir;
}

test("Gesamtlauf mit Engine: gute Lektion besteht, kaputtes Beispiel wird gezählt", async () => {
  const gut = lektion();
  const dir1 = ordnerMit([gut]);
  const ok = await pruefeAlles({ ordner: dir1, tiefe: 12 });
  assert.deepEqual([ok.lektionen, ok.beispiele, ok.bestanden, ok.durchgefallen, ok.berichte.length], [1, 1, 1, 0, 0], JSON.stringify(ok.berichte));
  const schlecht = lektion((l) => ((l.id = "schlecht"), (l.beispiele[0].zug = "e6d4"), l));
  const dir2 = ordnerMit([schlecht]);
  const bad = await pruefeAlles({ ordner: dir2, tiefe: 12 });
  assert.equal(bad.durchgefallen, 1);
  fs.rmSync(dir1, { recursive: true });
  fs.rmSync(dir2, { recursive: true });
});

test("Übungs-Flag muss zu den Rätselzahlen passen; index.json muss zu den Dateien passen", async () => {
  const falsch = lektion((l) => ((l.thema = "skewer"), l));
  const dir = ordnerMit([falsch]);
  const r = await pruefeAlles({ ordner: dir, mitEngine: false });
  assert.match(JSON.stringify(r.berichte), /uebung/);
  fs.rmSync(dir, { recursive: true });
  assert.match(pruefeIndex({ lektionen: [{ id: "x", datei: "x.json", bereich: "mittelspiel", titel: "X" }] }, []).join(" "), /keine Lektion/);
  assert.match(pruefeIndex({ lektionen: [] }, [{ id: "y", datei: "y.json" }]).join(" "), /fehlt in index/);
});

// ---- Fesselung: Linie nicht verlassen, Fesselnden nicht schlagen ----
// Schwarze Dame f4 ist vom Turm f5 an den König f2 gefesselt. Sie darf entlang der Linie ziehen und den Turm schlagen.
const FESSEL_DAME = "8/5b2/5k2/3r3p/4pQ2/3p3P/5KP1/8 b - - 3 51";
// Läufer c8 ist vom Turm b8 an den König g8 gefesselt. Er zieht nur schräg: kein legaler Zug, auch nicht auf b8.
const FESSEL_LAEUFER = "2b3k1/p1P3P1/8/6r1/3K4/8/1R6/8 w - - 3 48";

test("Fesselung: 'absolut' prüft, dass die gefesselte Figur die Linie nicht verlassen darf", () => {
  const b = { art: "fesselung", angreifer: "f5", gefesselt: "f4", dahinter: "f2", absolut: true };
  assert.deepEqual(pruefeBehauptung(FESSEL_DAME, "d5f5", b).fehler, [], "die Dame zieht nur entlang der f-Linie");
  // Ohne den König dahinter (Turm f1 statt König): keine absolute Fesselung.
  FALSCH("8/5b2/5k2/3r3p/4pQ2/3p3P/6P1/5R1K b - - 3 51", "d5f5", { ...b, dahinter: "f1" }, /König|nicht mehr wert/);
});

test("Fesselung: 'kannNichtSchlagen' fällt durch, wenn die gefesselte Figur den Fesselnden schlagen darf", () => {
  const schlagbar = pruefeBehauptung(FESSEL_DAME, "d5f5", { art: "fesselung", angreifer: "f5", gefesselt: "f4", dahinter: "f2", absolut: true, kannNichtSchlagen: true });
  assert.equal(schlagbar.ok, false);
  assert.match(schlagbar.fehler.join(" "), /schlagen/);
});

test("Fesselung: Läufer an den König gefesselt kann den Turm nicht schlagen und nicht ziehen", () => {
  const f = OK(FESSEL_LAEUFER, "b2b8", { art: "fesselung", angreifer: "b8", gefesselt: "c8", dahinter: "g8", absolut: true, kannNichtSchlagen: true });
  assert.deepEqual(f, ["b8", "c8", "g8"]);
});

test("Index: Thema, Übung und Übungsart müssen zur Lektionsdatei passen", () => {
  const l = { id: "x", datei: "x.json", bereich: "endspiel", titel: "X", thema: null, uebung: true, uebungsart: "grundmatt-dame" };
  assert.deepEqual(pruefeIndex({ lektionen: [{ id: "x", datei: "x.json", bereich: "endspiel", titel: "X", thema: null, uebung: true, uebungsart: "grundmatt-dame" }] }, [l]), []);
  assert.match(pruefeIndex({ lektionen: [{ id: "x", datei: "x.json", bereich: "endspiel", titel: "X", thema: null, uebung: true }] }, [l]).join(" "), /passt nicht/);
  assert.match(pruefeIndex({ lektionen: [{ id: "x", datei: "x.json", bereich: "endspiel", titel: "X", thema: "endgame", uebung: true, uebungsart: "grundmatt-dame" }] }, [l]).join(" "), /passt nicht/);
});

test("Opposition: Königszug auf eine Linie mit den Königen, ein Feld dazwischen", () => {
  // Weiß zieht Kd4 nach e4? Beispiel: Könige e4 und e6 stehen sich nach Ke3-e4 gegenüber (ein Feld dazwischen), Schwarz ist am Zug.
  const fen = "8/8/4k3/8/8/4K3/4P3/8 w - - 0 1";
  assert.deepEqual(OK(fen, "e3e4", { art: "opposition" }), ["e4", "e6"]);
  FALSCH(fen, "e3d3", { art: "opposition" }, /nicht mit genau einem Feld/);
  FALSCH("8/8/4k3/8/8/3K4/4P3/8 w - - 0 1", "e2e4", { art: "opposition" }, /Königszug/);
});

test("Matt in 1: Liste 'richtig' wird aus den Regeln geprüft, nicht aus der Engine", async () => {
  const eng = starteEngine();
  try {
    // Dame und König gegen König: jeder Zug behält ein erzwungenes Matt (Engine: alles gleich), aber nur Dg7 setzt sofort matt.
    const fen = "7k/8/5K2/6Q1/8/8/8/8 w - - 0 1";
    const ok = await pruefeMitEngine(eng, { fen, zug: "g5g7", behauptung: { art: "matt_in_1" }, richtig: mattZuege(fen) }, { tiefe: 12 });
    assert.deepEqual(ok.fehler, []);
    const zuViel = await pruefeMitEngine(eng, { fen, zug: "g5g7", behauptung: { art: "matt_in_1" }, richtig: [...mattZuege(fen), "g5g6"] }, { tiefe: 12 });
    assert.match(zuViel.fehler.join(" "), /stimmt nicht mit den Zügen überein, die Matt setzen/);
  } finally {
    await eng.schliessen();
  }
});
