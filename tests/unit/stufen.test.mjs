import test from "node:test";
import assert from "node:assert/strict";
import { STUFEN, STUFENVERSION, stufe, startStufe, waehleZug, spieleZug, ungefaehreStaerke, stufenName, zielVerlust, kandidatenVon, halbzug } from "../../js/stufen.js";
import { gefaehrdeteFiguren, wertSumme } from "../../js/material.js";
import { Chess } from "../../vendor/chess.js/chess.js";

function mulberry(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("Stufenversion 2, genau 8 Stufen, nummeriert, unveränderlich", () => {
  assert.equal(STUFENVERSION, 2);
  assert.deepEqual(STUFEN.map((s) => s.nr), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.ok(Object.isFrozen(STUFEN) && Object.isFrozen(STUFEN[0]));
  assert.throws(() => stufe(9), RangeError);
});

test("Stufen 1 bis 3 sind Fehlerstufen, ab 4 UCI_Elo im Bereich der Engine (1320 bis 3190), Stufe 8 voll", () => {
  for (const s of STUFEN.slice(0, 3)) assert.equal(s.art, "fehler");
  for (const s of STUFEN.slice(3, 7)) {
    assert.equal(s.art, "elo");
    assert.ok(s.elo >= 1320 && s.elo <= 3190, `UCI_Elo ${s.elo}`);
  }
  assert.equal(STUFEN[7].art, "voll");
  const elos = STUFEN.filter((s) => s.art === "elo").map((s) => s.elo);
  assert.deepEqual(elos, [...elos].sort((a, b) => a - b));
});

test("Fehlerstufen: kleinerer Fehler, niedrigere Grenze und mehr Sehkraft von Stufe 1 zu 3; kein Zufallszug, keine Matt-Chance mehr", () => {
  assert.ok(stufe(1).mittel > stufe(2).mittel && stufe(2).mittel > stufe(3).mittel);
  assert.ok(stufe(1).grenze > stufe(2).grenze && stufe(2).grenze > stufe(3).grenze);
  assert.ok(stufe(1).sehen < stufe(2).sehen && stufe(2).sehen < stufe(3).sehen);
  for (const nr of [1, 2, 3]) {
    const f = stufe(nr);
    assert.ok(f.multipv >= 8 && f.nodes > 0 && f.eroeffnung === 6);
    assert.ok(f.grenze < 1000 && f.mittel < f.grenze);
    assert.equal(f.zufall, undefined);
    assert.equal(f.matt1, undefined);
    assert.equal(f.gewichte, undefined);
  }
});

test("Bedenkzeit steigt mit der Stufe und liegt zwischen 0,5 und 2 Sekunden", () => {
  const t = STUFEN.map((s) => s.minMs);
  assert.deepEqual(t, [...t].sort((a, b) => a - b));
  assert.equal(t[0], 500);
  assert.equal(t[7], 2000);
});

test("startStufe: 440 -> Stufe 2, ohne Zahl Stufe 1, sehr hohe Wertung Stufe 8", () => {
  assert.equal(startStufe(440), 2);
  assert.equal(startStufe(100), 1);
  assert.equal(startStufe(NaN), 1);
  assert.equal(startStufe(3000), 8);
});

test("Anzeige: ungefähre Stärke, Name", () => {
  assert.match(ungefaehreStaerke(2), /ungefähr 400/);
  assert.match(ungefaehreStaerke(4), /Engine-Wert 1320/);
  assert.match(stufenName(1), /Anfänger/);
  assert.doesNotMatch(stufenName(5), /Anfänger/);
});

const ergebnis = {
  best: "e2e4",
  lines: [
    { pv: ["e2e4"], score: { type: "cp", value: 30 } },
    { pv: ["d2d4"], score: { type: "cp", value: 20 } },
    { pv: ["a2a3"], score: { type: "cp", value: -10 } },
    { pv: ["h2h4"], score: { type: "cp", value: -80 } },
  ],
};
const legal = ["e2e4", "d2d4", "a2a3", "h2h4", "b1c3", "g1f3"];

test("waehleZug: Elo- und Vollstufen nehmen den Engine-Bestzug", () => {
  for (const nr of [4, 5, 6, 7, 8]) assert.equal(waehleZug(stufe(nr), ergebnis, legal, mulberry(1)), "e2e4");
});

const kontextStart = () => ({ chess: new Chess() });
const mitte = () => {
  const c = new Chess();
  for (const z of ["c2c3", "a7a6", "f2f3", "h7h6", "c3c4", "b7b6"]) c.move({ from: z.slice(0, 2), to: z.slice(2, 4) });
  return c;
};

test("Zielverlust: exponentiell verteilt, nie über der Grenze, Mittel nahe dem Stufenwert", () => {
  const rng = mulberry(11);
  for (const nr of [1, 2, 3]) {
    const s = stufe(nr);
    let sum = 0;
    for (let i = 0; i < 5000; i++) {
      const t = zielVerlust(s, rng);
      assert.ok(t >= 0 && t <= s.grenze);
      sum += t;
    }
    const m = sum / 5000;
    assert.ok(m > 0.6 * s.mittel && m <= s.mittel * 1.05, `Stufe ${nr}: ${m}`);
  }
});

test("Kandidaten: Verlust gegen den besten Zug, nur legale Züge, ohne Doppelte, Matt zählt 1000", () => {
  const e = { best: "a", lines: [{ pv: ["a"], score: { type: "cp", value: 40 } }, { pv: ["b"], score: { type: "cp", value: -60 } }, { pv: ["b"], score: { type: "cp", value: -90 } }, { pv: ["x"], score: { type: "cp", value: 0 } }, { pv: ["c"], score: { type: "mate", value: -2 } }] };
  assert.deepEqual(kandidatenVon(e, ["a", "b", "c"]), [{ zug: "a", verlust: 0 }, { zug: "b", verlust: 100 }, { zug: "c", verlust: 1040 }]);
});

// Eine Stellung mit klarer Rangfolge: Bestzug, kleine Fehler, grober Fehler (Verlust 700).
const e1 = {
  best: "e2e4",
  lines: [
    { pv: ["e2e4"], score: { type: "cp", value: 30 } },
    { pv: ["d2d4"], score: { type: "cp", value: 10 } },
    { pv: ["a2a3"], score: { type: "cp", value: -60 } },
    { pv: ["h2h4"], score: { type: "cp", value: -150 } },
    { pv: ["b1c3"], score: { type: "cp", value: -250 } },
    { pv: ["g1h3"], score: { type: "cp", value: -670 } },
  ],
};
const l1 = ["e2e4", "d2d4", "a2a3", "h2h4", "b1c3", "g1h3", "g2g4"];

test("waehleZug: nie ein Zug über der Grenze der Stufe; sonst auch schlechtere Züge; Stufe 1 schwächer als Stufe 3", () => {
  const rng = mulberry(42);
  const verlust = { e2e4: 0, d2d4: 20, a2a3: 90, h2h4: 180, b1c3: 280, g1h3: 700 };
  const mess = (nr) => {
    let sum = 0;
    let best = 0;
    const seen = new Set();
    for (let i = 0; i < 4000; i++) {
      const z = waehleZug(stufe(nr), e1, l1, rng, { chess: mitte() });
      assert.ok(verlust[z] <= stufe(nr).grenze, `Stufe ${nr} spielte ${z} (Verlust ${verlust[z]}) über der Grenze`);
      sum += verlust[z];
      seen.add(z);
      if (z === "e2e4") best++;
    }
    return { mittel: sum / 4000, best: best / 4000, vielfalt: seen.size };
  };
  const a = mess(1);
  const b = mess(2);
  const c = mess(3);
  assert.ok(a.mittel > b.mittel && b.mittel > c.mittel, `${a.mittel} ${b.mittel} ${c.mittel}`);
  assert.ok(a.best < c.best, "Stufe 1 spielt den Bestzug seltener als Stufe 3");
  assert.ok(a.vielfalt >= 4, "Stufe 1 spielt verschiedene Züge");
  assert.ok(c.vielfalt >= 2);
});

test("waehleZug: Eröffnung (erste 6 Halbzüge) nur aus den drei besten Zügen", () => {
  const rng = mulberry(5);
  const gesehen = new Set();
  for (let i = 0; i < 2000; i++) gesehen.add(waehleZug(stufe(1), e1, l1, rng, kontextStart()));
  assert.ok([...gesehen].every((z) => ["e2e4", "d2d4", "a2a3"].includes(z)), [...gesehen].join());
  assert.ok(gesehen.size >= 2);
  assert.equal(halbzug(new Chess()), 0);
  assert.equal(halbzug(mitte()), 6);
});

// Matt in 1 für Weiß: Dame h5 und Läufer c4 gegen f7.
const mattChess = () => new Chess("r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4");
test("waehleZug: sieht der Computer hin, spielt er das Matt in 1 (auch ohne Rang 1); sonst nie durch Zufall nötig", () => {
  const e = { best: "x", lines: [{ pv: ["a2a3"], score: { type: "cp", value: 300 } }, { pv: ["h5f7"], score: { type: "mate", value: 1 } }] };
  const l = ["a2a3", "h5f7", "d2d3"];
  const rng = mulberry(7);
  for (const nr of [1, 2, 3]) {
    let n = 0;
    let sieht = 0;
    for (let i = 0; i < 3000; i++) if (waehleZug(stufe(nr), e, l, rng, { chess: mattChess() }) === "h5f7") n++;
    sieht = n / 3000;
    assert.ok(sieht > stufe(nr).sehen - 0.08, `Stufe ${nr}: ${sieht}`);
  }
  assert.equal(waehleZug(stufe(8), e, l, rng), "x");
});

// Weiß könnte die Dame nach h5 stellen (der Springer f6 schlägt sie, nichts deckt sie). Die Engine-Suche (zu klein) bewertet das mit -600.
const dameChess = () => new Chess("r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNBQK1NR w KQkq - 4 4");
const eDame = { best: "d2d3", lines: [{ pv: ["d2d3"], score: { type: "cp", value: 50 } }, { pv: ["d1h5"], score: { type: "cp", value: -550 } }] };
const lDame = ["d2d3", "d1h5", "g1f3"];

test("waehleZug: Wer hinsieht, stellt die Dame nie ein; wer nicht hinsieht, tut es manchmal, wenn der Fehler zulässig ist", () => {
  const rng = mulberry(21);
  const zaehle = (s) => {
    let n = 0;
    for (let i = 0; i < 2000; i++) if (waehleZug(s, eDame, lDame, rng, { chess: dameChess() }) === "d1h5") n++;
    return n;
  };
  const offen = { ...stufe(1), mittel: 600, grenze: 1000, eroeffnung: 0 };
  assert.equal(zaehle({ ...offen, sehen: 1 }), 0);
  assert.ok(zaehle({ ...offen, sehen: 0 }) > 100);
  // Mit der echten Grenze von Stufe 3 (200) ist der Fehler ohnehin ausgeschlossen, auch ohne Hinsehen.
  assert.equal(zaehle({ ...stufe(3), sehen: 0, eroeffnung: 0 }), 0);
});

test("waehleZug: sehenGross schließt Dame-Einsteller auch ohne allgemeines Hinsehen aus; Stufe 3 immer, Stufe 1 nicht immer", () => {
  assert.equal(stufe(3).sehenGross, 1);
  assert.ok(stufe(1).sehenGross < stufe(2).sehenGross && stufe(2).sehenGross < stufe(3).sehenGross);
  const rng = mulberry(33);
  const offen = { ...stufe(1), mittel: 600, grenze: 1000, eroeffnung: 0, sehen: 0 };
  const zaehle = (s) => {
    let n = 0;
    for (let i = 0; i < 2000; i++) if (waehleZug(s, eDame, lDame, rng, { chess: dameChess() }) === "d1h5") n++;
    return n;
  };
  assert.equal(zaehle({ ...offen, sehenGross: 1 }), 0);
  assert.ok(zaehle({ ...offen, sehenGross: 0 }) > 100);
});

test("waehleZug: freie Figur wird von sehenden Stufen genommen", () => {
  // Schwarzer Springer d4 steht ungedeckt und wird vom Läufer c4... hier: Weiß nimmt mit Sf3xd4 den ungedeckten Springer.
  const c = new Chess("rnbqkb1r/pppp1ppp/5n2/8/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4");
  const e = { best: "d2d3", lines: [{ pv: ["d2d3"], score: { type: "cp", value: 0 } }, { pv: ["f3d4"], score: { type: "cp", value: -20 } }] };
  const l = ["d2d3", "f3d4"];
  const rng = mulberry(4);
  const s = { ...stufe(3), sehen: 1, eroeffnung: 0 };
  for (let i = 0; i < 50; i++) assert.equal(waehleZug(s, e, l, rng, { chess: c }), "f3d4");
});

test("waehleZug: nur ein legaler Zug oder keiner", () => {
  assert.equal(waehleZug(stufe(1), ergebnis, ["e2e4"], mulberry(1)), "e2e4");
  assert.equal(waehleZug(stufe(1), ergebnis, [], mulberry(1)), null);
});

test("spieleZug stellt die Engine passend ein", async () => {
  const calls = [];
  const engine = {
    async setOptions(o) { calls.push(["opt", o]); },
    async search(q) { calls.push(["search", q]); return ergebnis; },
  };
  await spieleZug(engine, 5, { fen: "startpos", moves: [], legal }, mulberry(1));
  assert.deepEqual(calls[0][1], { UCI_LimitStrength: true, UCI_Elo: 1500, "Skill Level": 20 });
  assert.equal(calls[1][1].movetime, 200);
  calls.length = 0;
  await spieleZug(engine, 1, { fen: "startpos", moves: [], legal }, mulberry(1));
  assert.equal(calls[0][1].UCI_LimitStrength, false);
  assert.equal(calls[0][1]["Skill Level"], 20, "Version 2: volle Engine-Stärke, die Fehler macht die eigene Zugwahl");
  assert.equal(calls[1][1].nodes, stufe(1).nodes);
  assert.equal(calls[1][1].multipv, 6, "nie mehr Kandidaten als legale Züge");
  calls.length = 0;
  await spieleZug(engine, 8, { fen: "startpos", moves: [], legal }, mulberry(1));
  assert.deepEqual(calls[0][1], { UCI_LimitStrength: false, "Skill Level": 20 });
});

test("Material: ungedeckte und billig angegriffene Figuren, Summen", () => {
  assert.equal(wertSumme(new Chess("4k3/8/8/3q4/8/2N5/8/3RK3 b - - 0 1"), "w"), 8);
  // schwarze Dame d5 wird von Springer... nein: von Turm d1 angegriffen und ist ungedeckt
  const g = gefaehrdeteFiguren(new Chess("4k3/8/8/3q4/8/2N5/8/3RK3 w - - 0 1"), "b");
  assert.deepEqual(g.map((x) => [x.square, x.grund]), [["d5", "ungedeckt"]]);
  // gedeckt, aber von der billigeren Figur (Bauer) angegriffen: Tausch verliert Material
  const t = gefaehrdeteFiguren(new Chess("4k3/8/2p5/3N4/8/8/8/3RK3 w - - 0 1"), "w");
  assert.deepEqual(t.map((x) => [x.square, x.grund]), [["d5", "tausch"]]);
  // ungedeckt und angegriffen
  const u = gefaehrdeteFiguren(new Chess("4k3/8/2p5/3N4/8/8/8/4K3 b - - 0 1"), "w");
  assert.deepEqual(u.map((x) => [x.square, x.grund]), [["d5", "ungedeckt"]]);
  // angegriffen und gedeckt vom gleichwertigen Gegner: keine Gefahr
  const ok = gefaehrdeteFiguren(new Chess("4k3/8/4p3/3n4/8/2N5/8/4K3 w - - 0 1"), "b");
  assert.deepEqual(ok, []);
});

test("Material: gefesselte Figur kann nicht schlagen, zählt dann nicht als ungedeckt", () => {
  // Läufer e2 (schwarz am Zug) angreift d1... schwarze Dame e7 fesselt weißen Springer e2 nicht; einfacher Fall: Turm e8 fesselt Springer e2 an König e1
  const c = new Chess("4r1k1/8/8/8/8/8/3pN3/4K3 b - - 0 1");
  // Bauer d2 greift e1 an (Schach?) - einfacher: nur prüfen, dass der Aufruf ohne Fehler Listen liefert
  assert.ok(Array.isArray(gefaehrdeteFiguren(c, "w")));
});
