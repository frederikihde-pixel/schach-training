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

// ---- Endspiel-Methode: Kasten, Turm abschneiden, Fernschach, Patt, Länge des Matts ----
import { Chess } from "../../vendor/chess.js/chess.js";
import { kastenGroesse, maxBildschirme, MAX_BILDSCHIRME_ENDSPIEL, behauptungsArten } from "../../tools/lektionen-lib.mjs";
import { pruefeMattSchnell } from "../../tools/pruefe_lektionen.mjs";

const KASTEN = "8/8/8/3k4/8/8/6K1/Q7 w - - 0 1";

test("Kasten: Größe des Raums des gegnerischen Königs, Dame im Springerabstand", () => {
  assert.equal(kastenGroesse(new Chess(KASTEN), "w"), 36);
  assert.deepEqual(OK(KASTEN, "a1c3", { art: "kasten", vorher: 36, nachher: 20 }), ["c3", "d5"]);
  FALSCH(KASTEN, "a1c3", { art: "kasten", vorher: 36, nachher: 21 }, /nachher 20 Felder/);
  FALSCH(KASTEN, "a1c3", { art: "kasten", vorher: 35, nachher: 20 }, /vorher 36 Felder/);
  FALSCH(KASTEN, "a1b2", { art: "kasten" }, /Springerabstand/);
  FALSCH(KASTEN, "g2g3", { art: "kasten" }, /Damenzug/);
});

test("Kasten: kein Springerabstand, wenn die Dame den König nur kleiner macht, aber falsch steht (kein Zug in den Kasten, der größer wird)", () => {
  // Dame nach e1: Abstand ist kein Springerzug.
  FALSCH(KASTEN, "a1e1", { art: "kasten" }, /Springerabstand/);
});

test("Turm abschneiden: ganze Reihe gesperrt, kein Schach, der König kann den Turm nicht schlagen", () => {
  const fen = "8/8/8/8/4k3/8/8/R3K3 w - - 0 1";
  assert.deepEqual(OK(fen, "a1a3", { art: "turm_sicher", linie: "reihe" }), ["a3", "e4"]);
  FALSCH("8/8/8/8/4k3/R7/8/4K3 w - - 0 1", "a3e3", { art: "turm_sicher", linie: "reihe" }, /schlagen/);
  FALSCH(fen, "a1a4", { art: "turm_sicher", linie: "reihe" }, /Schach/);
  // Linie statt Reihe: Turm auf der c-Linie sperrt die ganze c-Linie, der König steht rechts davon
  assert.deepEqual(OK("8/8/8/8/4k3/8/8/R3K3 w - - 0 1".replace("R3K3", "2R1K3"), "c1c2", { art: "turm_sicher", linie: "linie" }), ["c2", "e4"]);
});

test("Fernschach: Schach mit mindestens zwei Feldern dazwischen, jeder Königszug geht zurück (weg von unserem König)", () => {
  const fen = "8/8/3k4/8/3K4/8/8/7R w - - 0 1";
  assert.deepEqual(OK(fen, "h1h6", { art: "fernschach" }), ["d4", "d6", "h6"]);
  FALSCH("8/8/3k4/8/3K4/8/8/5R2 w - - 0 1", "f1f6", { art: "fernschach" }, /aus der Ferne/);
  FALSCH(fen, "h1h2", { art: "fernschach" }, /kein Schach/);
});

test("Opposition mit dem Turm: Wartezug entlang der Linie ändert die Opposition nicht", () => {
  const fen = "8/8/3k4/8/3K4/8/8/7R w - - 0 1";
  assert.deepEqual(OK(fen, "h1h2", [{ art: "opposition", figur: "r", warten: true }]), ["d4", "d6"]);
  FALSCH(fen, "d4e4", { art: "opposition", figur: "r" }, /Turm|Feld Abstand/);
  FALSCH(fen, "h1h2", { art: "opposition" }, /Königszug/);
});

test("Kein Patt: Patt wird erkannt, die Zahl der Fluchtzüge wird geprüft, Matt ist kein Patt", () => {
  FALSCH("7k/8/6K1/8/8/8/5Q2/8 w - - 0 1", "f2f7", { art: "kein_patt" }, /patt/);
  const matt = "7k/8/5K2/8/8/8/6Q1/8 w - - 0 1";
  assert.deepEqual(OK(matt, "g2g7", [{ art: "matt_in_1" }, { art: "kein_patt", fluchtfelder: 0 }]), ["g7", "h8"]);
  assert.deepEqual(OK(matt, "g2g3", { art: "kein_patt", fluchtfelder: 1 }), ["g3", "h8"]);
  FALSCH(matt, "g2g3", { art: "kein_patt", fluchtfelder: 3 }, /nicht 3/);
});

test("Mehrere Behauptungen zugleich: alle müssen stimmen, die Felder werden vereinigt", () => {
  const fen = "8/8/3k4/8/3K4/8/8/7R w - - 0 1";
  assert.deepEqual(behauptungsArten({ behauptung: [{ art: "fernschach" }, { art: "kein_patt" }] }), ["fernschach", "kein_patt"]);
  assert.deepEqual(behauptungsArten({ behauptung: { art: "gabel" } }), ["gabel"]);
  assert.deepEqual(OK(fen, "h1h6", [{ art: "fernschach" }, { art: "kein_patt", fluchtfelder: 3 }]), ["d4", "d6", "h6"]);
  FALSCH(fen, "h1h6", [{ art: "fernschach" }, { art: "kein_patt", fluchtfelder: 2 }], /nicht 2/);
  FALSCH(fen, "h1h6", [], /leer/);
});

test("Aufbau Endspiel: bis zu 7 Bildschirme, mehrere Beispiele und Aufgaben, mindestens zwei Aufgaben", () => {
  assert.equal(maxBildschirme("endspiel"), MAX_BILDSCHIRME_ENDSPIEL);
  assert.equal(maxBildschirme("mittelspiel"), 5);
  const ex = (zug, mattIn) => ({ fen: "7k/8/5K2/8/8/8/6Q1/8 w - - 0 1", zug, behauptung: { art: "matt_in_1" }, markiert: ["g7", "h8"], erklaerung: "Die Dame setzt matt.", richtig: [zug], mattIn });
  const l = {
    id: "dame-test", bereich: "endspiel", titel: "Dame", thema: null, uebung: false, uebungsart: "grundmatt-dame",
    bildschirme: [
      { art: "idee", text: ["Erster Satz.", "Zweiter Satz."] },
      { art: "beispiel", beispiel: 0 }, { art: "beispiel", beispiel: 1 },
      { art: "aufgabe", beispiel: 2, aufgabe: "Du bist dran." }, { art: "aufgabe", beispiel: 3, aufgabe: "Du bist dran." },
      { art: "merksatz", text: "Ein Satz." }, { art: "ende", uebung: false },
    ],
    beispiele: [ex("g2g7", 1), ex("g2g7", 1), ex("g2g7", 1), ex("g2g7", 2)],
  };
  assert.deepEqual(pruefeAufbau(l), []);
  const acht = structuredClone(l);
  acht.bildschirme.splice(3, 0, { art: "beispiel", beispiel: 0 });
  assert.match(pruefeAufbau(acht).join(" "), /1 bis 7 Bildschirme, diese hat 8/);
  const mittel = structuredClone(l);
  mittel.bereich = "mittelspiel";
  assert.match(pruefeAufbau(mittel).join(" "), /1 bis 5 Bildschirme/);
  const eine = structuredClone(l);
  eine.bildschirme.splice(4, 1);
  assert.match(pruefeAufbau(eine).join(" "), /mindestens zwei Aufgaben, diese hat 1/);
  const doppeltIdee = structuredClone(l);
  doppeltIdee.bildschirme.splice(1, 0, { art: "idee", text: ["A.", "B."] });
  assert.match(pruefeAufbau(doppeltIdee).join(" "), /Reihenfolge/);
});

test("Aufbau Grundmatt-Lektion: jede Aufgabe nennt 'mattIn', und die Aufgaben werden nicht leichter", () => {
  const ex = (mattIn) => ({ fen: "7k/8/5K2/8/8/8/6Q1/8 w - - 0 1", zug: "g2g7", behauptung: { art: "matt_in_1" }, markiert: ["g7", "h8"], erklaerung: "Die Dame setzt matt.", richtig: ["g2g7"], ...(mattIn ? { mattIn } : {}) });
  const bau = (laengen) => ({
    id: "t", bereich: "endspiel", titel: "T", thema: null, uebung: false, uebungsart: "grundmatt-turm",
    bildschirme: [{ art: "idee", text: ["A.", "B."] }, ...laengen.map((_, i) => ({ art: "aufgabe", beispiel: i, aufgabe: "Du bist dran." })), { art: "merksatz", text: "Satz." }, { art: "ende", uebung: false }],
    beispiele: laengen.map((n) => ex(n)),
  });
  assert.deepEqual(pruefeAufbau(bau([1, 2, 2, 4])), []);
  assert.match(pruefeAufbau(bau([3, 2])).join(" "), /leichter statt schwerer: Matt in 3, danach Matt in 2/);
  assert.match(pruefeAufbau(bau([1, null])).join(" "), /braucht "mattIn"/);
});

test("Engine: schnellstes Matt, höchstens zwei Züge, mattIn und richtig müssen stimmen (Patt-Zug fällt heraus)", async () => {
  const eng = starteEngine();
  try {
    const fen = "k7/8/1K6/8/8/8/8/5Q2 w - - 0 1"; // Df8 ist der einzige Zug, der sofort matt setzt; Df4 wäre Patt
    const gut = await pruefeMattSchnell(eng, { fen, zug: "f1f8", mattIn: 1, richtig: ["f1f8"] });
    assert.deepEqual(gut.fehler, []);
    assert.deepEqual(gut.schnell, ["f1f8"]);
    assert.match((await pruefeMattSchnell(eng, { fen, zug: "f1f8", mattIn: 2, richtig: ["f1f8"] })).fehler.join(" "), /schnellste Matt ist Matt in 1/);
    assert.match((await pruefeMattSchnell(eng, { fen, zug: "f1f4", mattIn: 1, richtig: ["f1f8"] })).fehler.join(" "), /gehört nicht zu den schnellsten/);
    assert.match((await pruefeMattSchnell(eng, { fen, zug: "f1f8", mattIn: 1, richtig: ["f1f8", "f1f4"] })).fehler.join(" "), /stimmt nicht mit den schnellsten Mattzügen/);
    // Mehr als zwei schnelle Mattzüge: Dame und König, Matt in 3 aus einer Stellung mit vielen gleich schnellen Zügen wird abgelehnt (hier zur Probe die Grundstellung des Kastens)
    const viele = await pruefeMattSchnell(eng, { fen: "8/8/8/3k4/8/8/6K1/Q7 w - - 0 1", zug: "a1c3", mattIn: 10 });
    assert.ok(viele.fehler.length > 0, "eine Stellung ohne klar schnellsten Zug besteht die Prüfung nicht");
  } finally {
    await eng.schliessen();
  }
});

test("Matt mit Dame oder Turm gegen König gibt es nur am Rand (alle Stellungen durchgezählt)", () => {
  const quadrate = [];
  for (const f of "abcdefgh") for (const r of "12345678") quadrate.push(f + r);
  const amRand = (q) => "ah".includes(q[0]) || "18".includes(q[1]);
  let matts = 0;
  for (const figur of ["q", "r"]) {
    for (const wk of quadrate) {
      for (const bk of quadrate) {
        if (bk === wk) continue;
        // Die Könige dürfen nicht nebeneinander stehen (chess.js prüft das beim Laden einer FEN nicht).
        if (Math.abs(wk.charCodeAt(0) - bk.charCodeAt(0)) <= 1 && Math.abs(Number(wk[1]) - Number(bk[1])) <= 1) continue;
        for (const fq of quadrate) {
          if (fq === wk || fq === bk) continue;
          const c = new Chess();
          c.clear();
          c.put({ type: "k", color: "w" }, wk);
          c.put({ type: "k", color: "b" }, bk);
          c.put({ type: figur, color: "w" }, fq);
          let fen = c.fen().replace(" w ", " b ");
          let p;
          try {
            p = new Chess(fen);
          } catch (e) {
            continue; // ungültig (Könige nebeneinander, Weiß am Zug im Schach ...)
          }
          if (p.isCheckmate()) {
            matts += 1;
            assert.ok(amRand(bk), `${figur}: Matt mit König auf ${bk} (${fen})`);
          }
        }
      }
    }
  }
  assert.ok(matts > 100, `nur ${matts} Matt-Stellungen gefunden`);
});

test("König kommt näher und Figur ist gedeckt", () => {
  const fen = "7k/8/8/5K2/8/8/6Q1/8 w - - 0 1";
  assert.deepEqual(OK(fen, "f5f6", { art: "koenig_naeher" }), ["f6", "h8"]);
  FALSCH(fen, "f5e4", { art: "koenig_naeher" }, /nicht näher/);
  FALSCH(fen, "g2g7", { art: "koenig_naeher" }, /Königszug/);
  const matt = "7k/8/5K2/8/8/8/6Q1/8 w - - 0 1";
  assert.deepEqual(OK(matt, "g2g7", [{ art: "matt_in_1" }, { art: "gedeckt" }]), ["f6", "g7", "h8"]);
  FALSCH(matt, "g2g3", { art: "gedeckt" }, /nicht gedeckt/);
});

test("pattZug: ein anderer Zug der Stellung, der den Gegner patt setzt, wird geprüft", () => {
  const fen = "7k/8/6K1/8/8/8/5Q2/8 w - - 0 1";
  const ex = (pattZug) => ({ fen, zug: "f2f8", behauptung: { art: "matt_in_1" }, markiert: ["f8", "h8"], erklaerung: "x", pattZug });
  assert.deepEqual(pruefeBeispieleOhneEngine({ beispiele: [ex("f2f7")] }), [{ index: 0, fehler: [] }]);
  assert.match(pruefeBeispieleOhneEngine({ beispiele: [ex("f2f3")] })[0].fehler.join(" "), /setzt nicht patt/);
  assert.match(pruefeBeispieleOhneEngine({ beispiele: [ex("f2g7")] })[0].fehler.join(" "), /nicht legal/);
  assert.match(pruefeBeispieleOhneEngine({ beispiele: [ex("f2f8")] })[0].fehler.join(" "), /setzt nicht patt|derselbe Zug/);
});

// ---- Spezialzüge: en passant und Rochade ----
const EP_W = "7k/8/8/3pP3/8/8/6K1/8 w - d6 0 2";
const EP_S = "6k1/8/8/8/3Pp2K/8/8/8 b - d3 0 2";
const EP_ENT = "2b1k3/5p2/8/3pP3/8/7P/8/4R2K w - d6 0 2";
const KEIN_EP = "6k1/5ppp/8/3pP3/6b1/7P/5PPK/8 w - - 2 3";
const KEIN_EP_VERLAUF = { fen: "2b3k1/3p1ppp/8/4P3/8/7P/5PP1/7K b - - 0 1", zuege: ["d7d5", "h1h2", "c8g4"] };

test("En passant: Zug schlägt en passant, geschlagener Bauer und Schach werden berechnet", () => {
  assert.deepEqual(OK(EP_W, "e5d6", { art: "en_passant" }), ["d5", "d6", "e5"]);
  assert.deepEqual(OK(EP_S, "e4d3", { art: "en_passant" }), ["d3", "d4", "e4"]);
  assert.deepEqual(OK(EP_ENT, "e5d6", { art: "en_passant", schach: true }), ["d5", "d6", "e5"]);
  FALSCH(EP_W, "g2g3", { art: "en_passant" }, /nicht en passant/);
  FALSCH(EP_W, "e5e6", { art: "en_passant" }, /nicht en passant/);
  FALSCH(EP_W, "e5d6", { art: "en_passant", schach: true }, /kein Schach/);
});

test("Kein en passant: Bauern nebeneinander, Doppelschritt war nicht der letzte Zug; der Verlauf wird nachgespielt", () => {
  assert.deepEqual(OK(KEIN_EP, "h3g4", { art: "kein_en_passant", bauer: "e5", gegner: "d5", verlauf: KEIN_EP_VERLAUF }), ["d5", "e5"]);
  // Hier ist en passant erlaubt: die Behauptung stimmt nicht.
  FALSCH(EP_W, "g2g3", { art: "kein_en_passant", bauer: "e5", gegner: "d5" }, /erlaubt|en-passant-Feld/);
  // Falscher Verlauf: andere Endstellung
  FALSCH(KEIN_EP, "h3g4", { art: "kein_en_passant", bauer: "e5", gegner: "d5", verlauf: { ...KEIN_EP_VERLAUF, zuege: ["d7d5", "h1g1", "c8g4"] } }, /anderen Stellung/);
  // Doppelschritt war der letzte Zug im Verlauf (dann wäre en passant erlaubt)
  FALSCH("6k1/5ppp/8/3pP3/6b1/7P/5PPK/8 w - d6 2 3", "h3g4", { art: "kein_en_passant", bauer: "e5", gegner: "d5" }, /en-passant-Feld|erlaubt/);
  FALSCH(KEIN_EP, "h3g4", { art: "kein_en_passant", bauer: "e5", gegner: "c5" }, /kein gegnerischer Bauer/);
});

const R_GEZOGEN = "6k1/ppp2ppp/8/8/3q4/5N2/PPP2PPP/4K2R w - - 0 1";
const R_SCHACH = "6k1/pp3ppp/8/8/1q6/P7/1PP2PPP/4K2R w K - 0 1";
const R_FELD = "r5k1/pp3ppp/8/8/2b5/8/PPPN1PPP/4K2R w K - 0 1";
const R_VERLAUF = { fen: "6k1/ppp2ppp/8/3q4/8/5N2/PPP2PPP/4K2R w K - 0 1", zuege: ["e1e2", "d5d6", "e2e1", "d6d4"] };

test("Rochade nicht erlaubt: König gezogen (mit Verlauf), im Schach, Feld angegriffen", () => {
  assert.deepEqual(OK(R_GEZOGEN, "f3d4", { art: "rochade_nicht", grund: "koenig_gezogen", seite: "kurz", verlauf: R_VERLAUF }), ["e1", "h1"]);
  assert.deepEqual(OK(R_SCHACH, "a3b4", { art: "rochade_nicht", grund: "im_schach", seite: "kurz" }), ["b4", "e1"]);
  assert.deepEqual(OK(R_FELD, "d2c4", { art: "rochade_nicht", grund: "feld_angegriffen", seite: "kurz", feld: "f1", angreifer: "c4" }), ["c4", "e1", "f1", "h1"]);
  // Falsche Behauptungen
  FALSCH(R_SCHACH, "a3b4", { art: "rochade_nicht", grund: "koenig_gezogen", seite: "kurz" }, /führt das Rochaderecht/);
  FALSCH(R_FELD, "d2c4", { art: "rochade_nicht", grund: "im_schach", seite: "kurz" }, /nicht im Schach/);
  FALSCH(R_FELD, "d2c4", { art: "rochade_nicht", grund: "feld_angegriffen", seite: "kurz", feld: "g1", angreifer: "c4" }, /greift g1 nicht an/);
  FALSCH(R_FELD, "d2c4", { art: "rochade_nicht", grund: "feld_angegriffen", seite: "lang", feld: "f1", angreifer: "c4" }, /Turm|König|Weg/);
  // Hier ist die Rochade erlaubt
  FALSCH("6k1/pp3ppp/8/8/8/8/PPP2PPP/4K2R w K - 0 1", "e1g1", { art: "rochade_nicht", grund: "feld_angegriffen", seite: "kurz", feld: "f1", angreifer: "c4" }, /erlaubt|greift/);
  // Der Verlauf zeigt keinen Königszug
  FALSCH(R_GEZOGEN, "f3d4", { art: "rochade_nicht", grund: "koenig_gezogen", seite: "kurz", verlauf: { fen: "6k1/ppp2ppp/8/3q4/8/5N2/PPP2PPP/4K2R w - - 0 1", zuege: ["h2h3", "d5d4"] } }, /anderen Stellung|König/);
});

test("Spezialzüge: Lektion hat bis zu 10 Bildschirme, andere Mittelspiel-Lektionen höchstens 5", () => {
  const lek = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, "../../data/lektionen/spezialzuege.json"), "utf8"));
  assert.equal(lek.bildschirme.length, 10);
  assert.deepEqual(pruefeAufbau(lek), []);
  assert.equal(lek.beispiele.length, 7);
  const kopie = { ...lek, id: "andere" };
  assert.match(pruefeAufbau(kopie).join(" "), /1 bis 5 Bildschirme/);
});
