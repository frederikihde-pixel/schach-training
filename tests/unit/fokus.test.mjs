import test from "node:test";
import assert from "node:assert/strict";
import { wendepunkt, musterText, zaehleUrsachen, reihenfolge, vergleichText, passt, SICHTBAR } from "../../js/fokus.js";

const ZUEGE = ["e2e4", "e7e5", "d1h5", "b8c6", "h5e5", "c6e5"];
const eintrag = (ply, art, ursache, verlust, nr = Math.floor(ply / 2) + 1) => ({ ply, nr, san: `Z${ply}`, uci: ZUEGE[ply] || "e2e4", art, ursache, verlust });
const analyse = (zuege, eintraege) => ({ startFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", zuegeUci: ZUEGE, zuege, eintraege });

test("Wendepunkt: erster Zug von besser als -50 auf schlechter als -150", () => {
  const a = analyse(
    [
      { ply: 0, nr: 1, vor: 20, nach: 10 },
      { ply: 2, nr: 2, vor: 10, nach: -120 }, // fällt, aber nicht unter -150
      { ply: 4, nr: 3, vor: -100, nach: -600 }, // vorher schon unter -50: kein Wendepunkt
    ],
    [eintrag(4, "patzer", "figur", 500)],
  );
  const w = wendepunkt(a);
  assert.equal(w.art, "patzer"); // nur der Patzer-Rückfall
  const b = analyse(
    [
      { ply: 0, nr: 1, vor: 20, nach: 10 },
      { ply: 2, nr: 2, vor: 10, nach: -200 },
      { ply: 4, nr: 3, vor: -200, nach: -700 },
    ],
    [eintrag(2, "fehler", "sonstig", 210), eintrag(4, "patzer", "figur", 500)],
  );
  const w2 = wendepunkt(b);
  assert.equal(w2.art, "wende");
  assert.equal(w2.ply, 2);
  assert.equal(w2.index, 0);
  assert.match(w2.text, /^Wendepunkt: Zug 2, Z2$/);
});

test("Wendepunkt ohne Eintrag: Zug aus der Partie, kein Detail", () => {
  const a = analyse([{ ply: 2, nr: 2, vor: 0, nach: -160 }], []);
  const w = wendepunkt(a);
  assert.equal(w.art, "wende");
  assert.equal(w.index, -1);
  assert.equal(w.san, "Dh5");
});

test("Wendepunkt: ohne Wendung der größte Patzer, ohne Patzer kein klarer Wendepunkt, alte Daten ohne vor/nach", () => {
  const a = analyse([], [eintrag(2, "patzer", "figur", 400), eintrag(4, "patzer", "drohung", 700), eintrag(0, "fehler", "sonstig", 800)]);
  const w = wendepunkt(a);
  assert.equal(w.art, "patzer");
  assert.equal(w.ply, 4);
  assert.match(w.text, /^Größter Patzer: Zug 3/);
  const k = wendepunkt(analyse([], [eintrag(0, "fehler", "sonstig", 200), eintrag(2, "chance", "chance", 400)]));
  assert.equal(k.art, "keiner");
  assert.equal(k.text, "Kein klarer Wendepunkt");
});

test("Muster-Zeile zählt die Ursachen, Matt erlaubt zählt als Drohung", () => {
  const z = zaehleUrsachen([eintrag(0, "patzer", "figur", 1), eintrag(2, "patzer", "figur", 1), eintrag(4, "patzer", "matt", 1), eintrag(6, "chance", "chance", 1), eintrag(8, "fehler", "sonstig", 1)]);
  assert.deepEqual(z, { figur: 2, drohung: 1, chance: 1, sonstig: 1 });
  assert.equal(musterText({ figur: 2, drohung: 1, chance: 0, sonstig: 0 }), "In dieser Partie: 2 Figuren eingestellt, 1 Drohung übersehen");
  assert.equal(musterText({ figur: 1, drohung: 2, chance: 1, sonstig: 3 }), "In dieser Partie: 1 Figur eingestellt, 2 Drohungen übersehen, 1 Chance verpasst, 3 sonstige Fehler");
  assert.equal(musterText({ figur: 0, drohung: 0, chance: 0, sonstig: 0 }), "Keine groben Fehler gefunden");
});

test("Reihenfolge: Patzer, verpasste Chance, Fehler, jeweils nach Verlust", () => {
  const e = [eintrag(0, "fehler", "sonstig", 290), eintrag(2, "chance", "chance", 350), eintrag(4, "patzer", "figur", 320), eintrag(6, "patzer", "figur", 900), eintrag(8, "fehler", "sonstig", 160)];
  assert.deepEqual(reihenfolge(e), [3, 2, 1, 0, 4]);
  assert.equal(SICHTBAR, 3);
});

test("Vergleich mit der Einschätzung: ruhig, ohne Wertung bei Weiß nicht und Überspringen", () => {
  const z = { figur: 1, drohung: 2, chance: 0, sonstig: 0 };
  assert.equal(vergleichText("figur", z), "Du hast vermutet: Figur eingestellt. Die Analyse zeigt: 1 Figur eingestellt, 2 Drohungen übersehen.");
  assert.equal(vergleichText("gegner", { figur: 0, drohung: 0, chance: 0, sonstig: 0 }), "Du hast vermutet: Der Gegner war besser. Die Analyse zeigt: keine groben Fehler.");
  assert.equal(vergleichText("unklar", z), null);
  assert.equal(vergleichText("uebersprungen", z), null);
  assert.equal(vergleichText(null, z), null);
});

test("Passt die Vermutung zur häufigsten Ursache?", () => {
  const z = { figur: 1, drohung: 2, chance: 0, sonstig: 0 };
  assert.equal(passt("drohung", z), true);
  assert.equal(passt("figur", z), false);
  assert.equal(passt("figur", { figur: 2, drohung: 2, chance: 0, sonstig: 0 }), true); // Gleichstand
  assert.equal(passt("figur", { figur: 0, drohung: 0, chance: 0, sonstig: 3 }), null); // nichts zu vergleichen
  assert.equal(passt("gegner", { figur: 0, drohung: 0, chance: 0, sonstig: 2 }), true);
  assert.equal(passt("gegner", z), false);
  assert.equal(passt("unklar", z), null);
  assert.equal(passt("uebersprungen", z), null);
  assert.equal(passt(null, z), null);
});
