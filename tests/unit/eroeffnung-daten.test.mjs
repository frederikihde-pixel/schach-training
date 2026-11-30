// Die Stellungen der Übung "Gute Entwicklungszüge" (data/lektionen/eroeffnung.json): genug, gültig, aus den ersten 10 Halbzügen, verschiedene Eröffnungen,
// richtige Züge nach der 40-Centipawn-Regel; Stichprobe mit der Engine (gleiche Einstellungen wie tools/baue_eroeffnung.mjs, also reproduzierbar).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { Chess } from "../../vendor/chess.js/chess.js";
import { zielDesZuges, halbzugNummer } from "../../js/eroeffnung.js";
import { waehleAufgaben } from "../../js/pages/entwicklung.js";
import { starteEngine } from "../../tools/uci-node.mjs";

const datei = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../../data/lektionen/eroeffnung.json"), "utf8"));
const S = datei.stellungen;
const legal = (fen) => new Chess(fen).moves({ verbose: true });

test("mindestens 40 Stellungen, eindeutige Ids, gültige Stellungen, Toleranz 40 Centipawn", () => {
  assert.ok(S.length >= 40, `nur ${S.length}`);
  assert.equal(new Set(S.map((s) => s.id)).size, S.length);
  assert.equal(new Set(S.map((s) => s.fen.split(" ").slice(0, 4).join(" "))).size, S.length, "keine doppelte Stellung");
  assert.equal(datei.toleranz, 40);
  for (const s of S) assert.doesNotThrow(() => new Chess(s.fen), s.id);
});

test("alle Stellungen stammen aus den ersten 10 Halbzügen und passen zur gespeicherten Zugfolge", () => {
  for (const s of S) {
    assert.ok(s.ply >= 1 && s.ply <= 9, `${s.id}: Halbzug ${s.ply}`);
    assert.equal(halbzugNummer(s.fen), s.ply, s.id);
    const c = new Chess();
    for (const san of s.linie.split(" ")) c.move(san);
    assert.equal(c.history().length, s.ply, s.id);
    assert.equal(c.fen().split(" ").slice(0, 4).join(" "), s.fen.split(" ").slice(0, 4).join(" "), `${s.id}: Zugfolge führt nicht zur Stellung`);
  }
});

test("verschiedene Eröffnungen: mindestens 30 Linien, mindestens drei erste Züge, Weiß und Schwarz am Zug", () => {
  assert.ok(new Set(S.map((s) => s.linie.split(" ").slice(0, 4).join(" "))).size >= 30);
  assert.ok(new Set(S.map((s) => s.linie.split(" ")[0])).size >= 3);
  assert.ok(S.filter((s) => s.fen.split(" ")[1] === "w").length >= 10 && S.filter((s) => s.fen.split(" ")[1] === "b").length >= 10);
});

test("richtige Züge: 1 bis 6, alle legal, der beste gehört dazu, die Bewertung ist ausgeglichen", () => {
  for (const s of S) {
    const zuege = legal(s.fen).map((m) => m.from + m.to + (m.promotion || ""));
    assert.ok(s.richtig.length >= 1 && s.richtig.length <= 6, s.id);
    for (const u of s.richtig) assert.ok(zuege.includes(u), `${s.id}: ${u} ist nicht legal`);
    assert.ok(s.richtig.includes(s.beste), s.id);
    assert.ok(Math.abs(s.bewertung) <= 120, `${s.id}: ${s.bewertung}`);
  }
});

test("in jeder Stellung dient mindestens ein richtiger Zug einem der drei Ziele (Übung 'Gute Entwicklungszüge')", () => {
  for (const s of S) {
    const zuege = legal(s.fen);
    const ziele = s.richtig.map((u) => zielDesZuges(zuege.find((m) => m.from === u.slice(0, 2) && m.to === u.slice(2, 4))));
    assert.ok(ziele.some((z) => z !== null), s.id);
  }
  // Die Ziele kommen alle vor (damit die Übung nicht nur eines abfragt)
  const alle = new Set();
  for (const s of S) {
    const zuege = legal(s.fen);
    for (const u of s.richtig) alle.add(zielDesZuges(zuege.find((m) => m.from === u.slice(0, 2) && m.to === u.slice(2, 4))));
  }
  assert.ok(alle.has("mitte") && alle.has("entwicklung") && alle.has("rochade"), [...alle].join());
});

test("Auswahl eines Durchgangs: zehn Stellungen, aufsteigend nach Halbzug, ohne die der letzten Antworten", () => {
  let n = 3;
  const zufall = () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
  const d1 = waehleAufgaben(S, { zufall });
  assert.equal(d1.length, 10);
  assert.deepEqual(d1.map((x) => x.ply), [...d1.map((x) => x.ply)].sort((a, b) => a - b));
  const d2 = waehleAufgaben(S, { zufall, kuerzlich: d1.map((x) => x.id) });
  assert.equal(d2.filter((x) => d1.some((y) => y.id === x.id)).length, 0);
  assert.equal(waehleAufgaben(S.slice(0, 6), { zufall }).length, 6, "weniger Stellungen als Aufgaben: alle");
});

test("Stichprobe mit der Engine: dieselben Einstellungen ergeben dieselben richtigen Züge (reproduzierbar)", async () => {
  const eng = starteEngine();
  try {
    for (const s of [S[0], S[Math.floor(S.length / 2)], S[S.length - 1]]) {
      const lin = await eng.analysiere(s.fen, { tiefe: 14, multipv: 20 });
      const beste = lin[0];
      const richtig = lin.filter((x) => x.cp >= beste.cp - 40).map((x) => x.zug).sort();
      assert.equal(beste.zug, s.beste, s.id);
      assert.deepEqual(richtig, s.richtig, s.id);
    }
  } finally {
    await eng.schliessen();
  }
});
