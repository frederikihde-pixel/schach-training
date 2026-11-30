// Eröffnung: Das Ziel eines Zuges (Mitte, Entwicklung, Rochade) wird aus dem Zug berechnet.
import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "../../vendor/chess.js/chess.js";
import { zielDesZuges, zielSatz, halbzugNummer, MITTELFELDER } from "../../js/eroeffnung.js";

function zug(fen, von, nach, promotion) {
  const c = new Chess(fen);
  return c.move({ from: von, to: nach, promotion });
}
const START = new Chess().fen();

test("Mitte: Bauernzug auf d4, e4, d5 oder e5", () => {
  assert.deepEqual(MITTELFELDER, ["d4", "e4", "d5", "e5"]);
  assert.equal(zielDesZuges(zug(START, "e2", "e4")), "mitte");
  assert.equal(zielDesZuges(zug(START, "d2", "d4")), "mitte");
  const nach1e4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
  assert.equal(zielDesZuges(zug(nach1e4, "e7", "e5")), "mitte");
  assert.equal(zielDesZuges(zug(nach1e4, "d7", "d5")), "mitte");
  assert.equal(zielDesZuges(zug(START, "c2", "c4")), null, "c4 ist kein Mittelfeld");
  assert.equal(zielDesZuges(zug(START, "a2", "a4")), null, "Randbauern dienen keinem der drei Ziele");
});

test("Entwicklung: Springer oder Läufer verlassen die Grundreihe (Weiß und Schwarz)", () => {
  assert.equal(zielDesZuges(zug(START, "g1", "f3")), "entwicklung");
  assert.equal(zielDesZuges(zug(START, "b1", "c3")), "entwicklung");
  const nachE4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
  assert.equal(zielDesZuges(zug(nachE4, "g8", "f6")), "entwicklung");
  const nachE4E5 = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
  assert.equal(zielDesZuges(zug(nachE4E5, "f1", "c4")), "entwicklung");
});

test("Ein Springer, der schon draußen steht, entwickelt nichts mehr (dieselbe Figur zweimal)", () => {
  const nachNf3 = "rnbqkbnr/pppppppp/8/8/8/5N2/PPPPPPPP/RNBQKB1R b KQkq - 1 1";
  const c = new Chess(nachNf3);
  c.move("e5");
  const z = c.move("Ng5");
  assert.equal(zielDesZuges(z), null);
});

test("Rochade: kurz und lang, für beide Farben", () => {
  const w = "r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4";
  assert.equal(zielDesZuges(zug(w, "e1", "g1")), "rochade");
  const lang = "r3kbnr/pppqpppp/2n5/3p1b2/3P1B2/2N5/PPPQPPPP/R3KBNR w KQkq - 6 6";
  assert.equal(zielDesZuges(zug(lang, "e1", "c1")), "rochade");
  const s = "rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4";
  assert.equal(zielDesZuges(zug(s, "e8", "g8")), "rochade");
});

test("Andere Züge dienen keinem der drei Ziele: Dame, Turm, Königszug, Läuferzug von der Grundreihe nach hinten", () => {
  const f = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
  assert.equal(zielDesZuges(zug(f, "d1", "h5")), null);
  assert.equal(zielDesZuges(zug(f, "e1", "e2")), null);
  assert.equal(zielDesZuges(zug(f, "g1", "h3")), "entwicklung", "auch Rand-Entwicklung ist Entwicklung");
});

test("Sätze: ein Satz je Ziel, einfaches Deutsch, ohne Emojis", () => {
  assert.equal(zielSatz(zug(START, "g1", "f3")), "Entwicklung: Der Springer verlässt die Grundreihe.");
  assert.equal(zielSatz(zug("rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", "f1", "c4")), "Entwicklung: Der Läufer verlässt die Grundreihe.");
  assert.equal(zielSatz(zug(START, "e2", "e4")), "Mitte: Der Bauer besetzt ein Mittelfeld.");
  assert.match(zielSatz(zug("r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", "e1", "g1")), /^Rochade: Der König kommt in Sicherheit/);
  assert.equal(zielSatz(zug(START, "a2", "a3")), null, "ohne Ziel gibt es keinen Satz (und damit nie \"Richtig.\" dazu)");
});

test("Halbzug-Nummer aus der FEN", () => {
  assert.equal(halbzugNummer(START), 0);
  assert.equal(halbzugNummer("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"), 1);
  assert.equal(halbzugNummer("rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"), 2);
  assert.equal(halbzugNummer("r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 2 3"), 5);
});

test("Name des Ziels: Mitte, Entwicklung, Rochade; ohne Ziel null", async () => {
  const { zielName } = await import("../../js/eroeffnung.js");
  assert.equal(zielName(zug(START, "e2", "e4")), "Mitte");
  assert.equal(zielName(zug(START, "g1", "f3")), "Entwicklung");
  assert.equal(zielName(zug("r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", "e1", "g1")), "Rochade");
  assert.equal(zielName(zug(START, "a2", "a3")), null);
});
