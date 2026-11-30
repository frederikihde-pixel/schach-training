// Rückmeldung der Übung "Gute Entwicklungszüge": drei Fälle (richtig, spielbar, nicht gut), nie "Richtig." zusammen mit "keinem der drei Ziele",
// Pfeilfarben, Beispielzug aus den richtigen Zügen. Geprüft für ALLE legalen Züge in ALLEN Stellungen der Datei.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { Chess } from "../../vendor/chess.js/chess.js";
import { zielDesZuges } from "../../js/eroeffnung.js";
import { rueckmeldung } from "../../js/pages/entwicklung.js";

const S = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../../data/lektionen/eroeffnung.json"), "utf8")).stellungen;
const uci = (m) => m.from + m.to + (m.promotion || "");

test("richtig: Ziel und gut -> 'Richtig. <Zielsatz>', nur der eigene Zug grün, kein weiterer Hinweis", () => {
  const fen = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
  const zuege = new Chess(fen).moves({ verbose: true });
  const r = rueckmeldung({ fen, richtig: ["g1f3", "b1c3"], spielbar: [], beste: "g1f3" }, zuege.find((m) => uci(m) === "g1f3"), zuege);
  assert.equal(r.fall, "richtig");
  assert.equal(r.text, "Richtig. Entwicklung: Der Springer verlässt die Grundreihe.");
  assert.equal(r.eigenerPfeil, "green");
  assert.equal(r.beispielZug, null, "kein zweiter Pfeil, kein Hinweis");
});

test("spielbar: gut, aber ohne Ziel -> 'Nicht ganz. Der Zug ist spielbar ...', eigener Zug gelb, guter Zug grün", () => {
  const fen = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
  const zuege = new Chess(fen).moves({ verbose: true });
  const r = rueckmeldung({ fen, richtig: ["g1f3"], spielbar: ["a2a3"], beste: "g1f3" }, zuege.find((m) => uci(m) === "a2a3"), zuege);
  assert.equal(r.fall, "spielbar");
  assert.equal(r.text, "Nicht ganz. Der Zug ist spielbar, dient aber keinem der drei Ziele. Gut wäre zum Beispiel: Sf3 (Entwicklung).");
  assert.equal(r.eigenerPfeil, "yellow");
  assert.equal(uci(r.beispielZug), "g1f3");
});

test("nicht gut: schlechter als die Toleranz -> 'Nicht ganz. Gut wäre zum Beispiel: ...', eigener Zug rot, guter Zug grün", () => {
  const fen = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
  const zuege = new Chess(fen).moves({ verbose: true });
  const r = rueckmeldung({ fen, richtig: ["g1f3"], spielbar: [], beste: "g1f3" }, zuege.find((m) => uci(m) === "f2f3"), zuege);
  assert.equal(r.fall, "schlecht");
  assert.equal(r.text, "Nicht ganz. Gut wäre zum Beispiel: Sf3 (Entwicklung).");
  assert.equal(r.eigenerPfeil, "red");
  assert.equal(uci(r.beispielZug), "g1f3");
});

test("ein Zug mit Ziel, der aber schlechter als die Toleranz ist, ist nicht richtig (rot)", () => {
  const fen = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
  const zuege = new Chess(fen).moves({ verbose: true });
  const r = rueckmeldung({ fen, richtig: ["g1f3"], spielbar: [], beste: "g1f3" }, zuege.find((m) => uci(m) === "g1h3"), zuege);
  assert.equal(r.fall, "schlecht");
  assert.doesNotMatch(r.text, /keinem der drei Ziele/);
});

test("alte Daten ohne 'spielbar' und mit zielosen 'richtigen' Zügen: nie 'Richtig.' zu einem Zug ohne Ziel", () => {
  const fen = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2";
  const zuege = new Chess(fen).moves({ verbose: true });
  const r = rueckmeldung({ fen, richtig: ["a2a3", "g1f3"], beste: "g1f3" }, zuege.find((m) => uci(m) === "a2a3"), zuege);
  assert.equal(r.fall, "spielbar");
  assert.doesNotMatch(r.text, /^Richtig\./);
});

test("alle Stellungen, alle legalen Züge: nie 'Richtig.' mit 'keinem der drei Ziele', der Beispielzug hat immer ein Ziel und ist richtig", () => {
  let n = 0;
  const faelle = { richtig: 0, spielbar: 0, schlecht: 0 };
  for (const s of S) {
    const zuege = new Chess(s.fen).moves({ verbose: true });
    for (const m of zuege) {
      const r = rueckmeldung(s, m, zuege);
      n += 1;
      faelle[r.fall] += 1;
      assert.ok(!(/Richtig\./.test(r.text) && /keinem der drei Ziele/.test(r.text)), `${s.id} ${uci(m)}: ${r.text}`);
      assert.equal(/^Richtig\./.test(r.text), r.fall === "richtig");
      assert.equal(r.fall === "richtig", s.richtig.includes(uci(m)), `${s.id} ${uci(m)}`);
      assert.equal(r.fall === "spielbar", s.spielbar.includes(uci(m)), `${s.id} ${uci(m)}`);
      assert.equal(r.eigenerPfeil, { richtig: "green", spielbar: "yellow", schlecht: "red" }[r.fall]);
      if (r.fall === "richtig") assert.equal(r.beispielZug, null);
      else {
        assert.ok(r.beispielZug && zielDesZuges(r.beispielZug) !== null, `${s.id}: der Beispielzug hat kein Ziel`);
        assert.ok(s.richtig.includes(uci(r.beispielZug)), `${s.id}: der Beispielzug ist nicht richtig`);
        assert.match(r.text, /Gut wäre zum Beispiel: \S+ \((Mitte|Entwicklung|Rochade)\)\.$/);
      }
    }
  }
  assert.ok(n > 1000 && faelle.richtig > 100 && faelle.spielbar > 50 && faelle.schlecht > 500, JSON.stringify(faelle));
});
