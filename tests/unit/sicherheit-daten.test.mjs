// Die Stellungen des Sicherheits-Checks (data/lektionen/sicherheit.json): genug, gültig, nach Schwierigkeit, Angaben stimmen mit der Rechnung überein.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { Chess } from "../../vendor/chess.js/chess.js";
import { figurenInGefahr, aufgabeB, baueDurchgang } from "../../js/sicherheit.js";

const datei = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../../data/lektionen/sicherheit.json"), "utf8"));
const S = datei.stellungen;

test("mindestens 60 Stellungen, eindeutige Ids, gültige Stellungen, Quelle genannt", () => {
  assert.ok(S.length >= 60, `nur ${S.length}`);
  assert.equal(new Set(S.map((s) => s.id)).size, S.length);
  for (const s of S) assert.doesNotThrow(() => new Chess(s.fen), s.id);
  assert.match(datei.quelle, /Lichess/);
});

test("drei Schwierigkeitsstufen, jede mit mindestens 20 Stellungen, leichte zuerst in der Datei", () => {
  for (const stufe of [1, 2, 3]) assert.ok(S.filter((s) => s.schwierigkeit === stufe).length >= 20, `Stufe ${stufe}`);
  assert.deepEqual(S.map((s) => s.schwierigkeit), [...S.map((s) => s.schwierigkeit)].sort((a, b) => a - b));
});

test("leichte Stellungen haben wenige Figuren, schwere dürfen mehr haben", () => {
  const figuren = (s) => s.fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").length;
  assert.ok(S.filter((s) => s.schwierigkeit === 1).every((s) => figuren(s) <= 14));
  const mittel = (st) => S.filter((s) => s.schwierigkeit === st).reduce((a, s) => a + figuren(s), 0) / S.filter((s) => s.schwierigkeit === st).length;
  assert.ok(mittel(1) < mittel(2) && mittel(2) < mittel(3), `${mittel(1)} ${mittel(2)} ${mittel(3)}`);
});

test("gespeicherte Angaben (Zahl der Figuren in Gefahr, Aufgabe B möglich) stimmen mit der Rechnung überein", () => {
  for (const s of S) {
    const g = figurenInGefahr(s.fen);
    assert.ok(g && g.length === s.gefahr && g.length <= 3, s.id);
    assert.equal(!!aufgabeB(s.fen, { zufall: () => 0.5 }), s.b, s.id);
  }
});

test("es gibt Stellungen ohne Gefahr (nicht jede Stellung hat etwas), und für Aufgabe B taugen mindestens 40", () => {
  assert.ok(S.filter((s) => s.gefahr === 0).length >= 10);
  assert.ok(S.filter((s) => s.b).length >= 40);
});

test("echte Durchgänge: 10 Aufgaben, aufsteigend, jede Aufgabe lösbar (A hat eine Antwort, B drei Auswahlen)", () => {
  let n = 0;
  const zufall = () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let i = 0; i < 20; i++) {
    const d = baueDurchgang(S.map((s) => ({ ...s, quelle: "puzzle" })), { zufall });
    assert.equal(d.length, 10);
    assert.deepEqual(d.map((x) => x.schwierigkeit), [...d.map((x) => x.schwierigkeit)].sort((a, b) => a - b));
    for (const a of d) {
      if (a.art === "A") assert.ok(figurenInGefahr(a.fen));
      else assert.equal(aufgabeB(a.fen).optionen.length, 3);
    }
  }
});
