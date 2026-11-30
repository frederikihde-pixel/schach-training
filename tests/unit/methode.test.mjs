// Methode-Karte: Schritte für Dame (4) und Turm (5), einfache Sätze, keine Zugvorschläge.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const m = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../../data/lektionen/methode.json"), "utf8"));

test("Dame hat 4 Schritte, Turm hat 5 Schritte", () => {
  assert.equal(m.dame.schritte.length, 4);
  assert.equal(m.turm.schritte.length, 5);
});

test("Schritte sind kurze deutsche Sätze ohne Emojis und ohne konkrete Zugvorschläge (Felder wie e4)", () => {
  for (const art of ["dame", "turm"]) {
    for (const s of m[art].schritte) {
      assert.ok(s.length > 20 && s.length < 260, s);
      assert.ok(!/\p{Extended_Pictographic}/u.test(s), s);
      assert.ok(!/\b[a-h][1-8]\b/.test(s), `Feldangabe in: ${s}`);
      for (const satz of s.split(/(?<=[.!?:])\s+/)) assert.ok(satz.split(/\s+/).length <= 24, `zu lang: ${satz}`);
    }
  }
});

test("Die Schritte nennen die Begriffe der Lektionen (Kasten, Springerabstand; Abschneiden, Opposition, Schach aus der Ferne, Wartezug)", () => {
  const dame = m.dame.schritte.join(" ");
  assert.match(dame, /Springerzug|Springerabstand/);
  assert.match(dame, /Kasten/);
  assert.match(dame, /Patt/);
  const turm = m.turm.schritte.join(" ");
  assert.match(turm, /Opposition/);
  assert.match(turm, /Schach aus der Ferne/);
  assert.match(turm, /Wartezug/);
  assert.match(turm, /abschneiden|Schneide/i);
});
