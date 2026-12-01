// Die Stellungen der Übung "Gute Entwicklungszüge" (data/lektionen/eroeffnung.json): genug, gültig, aus den ersten 10 Halbzügen, verschiedene Eröffnungen,
// richtige Züge: höchstens die Toleranz (40, bei Bedarf 60 Centipawn) schlechter UND ein Ziel (Mitte, Entwicklung, Rochade). Die Prüfung aller Züge mit der
// Engine steht in tools/pruefe_eroeffnung.mjs (läuft in tests/run-all.sh); hier eine Stichprobe mit denselben Einstellungen (reproduzierbar).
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

test("mindestens 40 Stellungen, eindeutige Ids, gültige Stellungen, Toleranz 40 oder höchstens 60 Centipawn", () => {
  assert.ok(S.length >= 40, `nur ${S.length}`);
  assert.equal(new Set(S.map((s) => s.id)).size, S.length);
  assert.equal(new Set(S.map((s) => s.fen.split(" ").slice(0, 4).join(" "))).size, S.length, "keine doppelte Stellung");
  assert.equal(datei.toleranz, 40);
  assert.equal(datei.toleranzMax, 60);
  for (const s of S) {
    assert.doesNotThrow(() => new Chess(s.fen), s.id);
    assert.ok(s.toleranz === 40 || s.toleranz === 60, `${s.id}: Toleranz ${s.toleranz}`);
  }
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

const zugVon = (fen, u) => legal(fen).find((m) => m.from === u.slice(0, 2) && m.to === u.slice(2, 4));

test("richtige Züge: 1 bis 6, alle legal, ohne Doppelte, die Bewertung ist ausgeglichen", () => {
  for (const s of S) {
    assert.ok(s.richtig.length >= 1 && s.richtig.length <= 6, s.id);
    assert.equal(new Set(s.richtig).size, s.richtig.length, `${s.id}: doppelter Zug`);
    for (const u of [...s.richtig, ...s.spielbar, s.beste]) assert.ok(zugVon(s.fen, u), `${s.id}: ${u} ist nicht legal`);
    assert.ok(Math.abs(s.bewertung) <= 120, `${s.id}: ${s.bewertung}`);
  }
});

test("jede Stellung hat mindestens einen richtigen Zug; möglichst zwei (höchstens 5 Stellungen mit nur einem)", () => {
  for (const s of S) assert.ok(s.richtig.length >= 1, s.id);
  assert.ok(S.filter((s) => s.richtig.length === 1).length <= 5, "zu viele Stellungen mit nur einem richtigen Zug");
});

test("jeder richtige Zug hat ein Ziel (Mitte, Entwicklung, Rochade)", () => {
  for (const s of S) for (const u of s.richtig) assert.notEqual(zielDesZuges(zugVon(s.fen, u)), null, `${s.id}: ${u} dient keinem Ziel`);
  // Die Ziele kommen alle vor (damit die Übung nicht nur eines abfragt)
  const alle = new Set(S.flatMap((s) => s.richtig.map((u) => zielDesZuges(zugVon(s.fen, u)))));
  assert.ok(alle.has("mitte") && alle.has("entwicklung") && alle.has("rochade"), [...alle].join());
});

test("kein richtiger Zug ist ein Randbauernzug (a- oder h-Bauer) oder ein Damenzug", () => {
  for (const s of S) {
    for (const u of s.richtig) {
      const m = zugVon(s.fen, u);
      assert.ok(!(m.piece === "p" && (m.from[0] === "a" || m.from[0] === "h")), `${s.id}: ${u} ist ein Randbauernzug`);
      assert.notEqual(m.piece, "q", `${s.id}: ${u} ist ein Damenzug`);
    }
  }
});

test("spielbare Züge: ohne Ziel, nicht zugleich richtig; der beste Zug der Engine ist richtig oder spielbar", () => {
  for (const s of S) {
    for (const u of s.spielbar) {
      assert.equal(zielDesZuges(zugVon(s.fen, u)), null, `${s.id}: ${u} hat ein Ziel und gehört zu richtig`);
      assert.ok(!s.richtig.includes(u), `${s.id}: ${u} steht in beiden Listen`);
    }
    assert.ok(s.richtig.includes(s.beste) || s.spielbar.includes(s.beste), `${s.id}: der beste Zug fehlt`);
  }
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

test("Stichprobe mit der Engine: dieselben Einstellungen ergeben dieselben Züge (die Prüfung aller Stellungen: tools/pruefe_eroeffnung.mjs)", async () => {
  const eng = starteEngine();
  try {
    for (const s of [S[0], S[Math.floor(S.length / 2)], S[S.length - 1]]) {
      const lin = await eng.analysiere(s.fen, { tiefe: 14, multipv: 20 });
      const beste = lin[0];
      const gute = lin.filter((x) => x.cp >= beste.cp - s.toleranz).map((x) => x.zug);
      assert.equal(beste.zug, s.beste, s.id);
      assert.deepEqual(gute.filter((u) => zielDesZuges(zugVon(s.fen, u)) !== null).sort(), [...s.richtig].sort(), s.id);
      assert.deepEqual(gute.filter((u) => zielDesZuges(zugVon(s.fen, u)) === null).sort(), [...s.spielbar].sort(), s.id);
    }
  } finally {
    await eng.schliessen();
  }
});
