// En passant: Regel, Anzeige der Zielfelder, Notation, Zug zurück, Start aus FEN und Computergegner (echte Engine).
import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "../../vendor/chess.js/chess.js";
import { neueAktive, stellung, zuruecknehmen, zugAnwenden, legaleUci, pgnVon } from "../../js/partie.js";
import { computeDests } from "../../js/ui/board-util.js";
import { leseEingabe, stellungen } from "../../js/analyse.js";
import { kannEnPassant } from "../../js/regelhinweis.js";
import { starteEngine } from "../../tools/uci-node.mjs";

const t0 = new Date("2026-11-18T10:00:00Z");
const spiele = (zuege, start) => {
  const c = start ? new Chess(start) : new Chess();
  for (const z of zuege) zugAnwenden(c, z);
  return c;
};
const epZuege = (c) => c.moves({ verbose: true }).filter((m) => m.flags.includes("e"));

test("Weiß schlägt en passant: Zielfeld, Notation, geschlagener Bauer verschwindet", () => {
  const c = spiele(["e2e4", "a7a6", "e4e5", "d7d5"]);
  const ep = epZuege(c);
  assert.equal(ep.length, 1);
  assert.equal(ep[0].from, "e5");
  assert.equal(ep[0].to, "d6");
  assert.equal(ep[0].san, "exd6");
  assert.equal(ep[0].captured, "p");
  zugAnwenden(c, "e5d6");
  assert.equal(c.get("d5"), undefined, "der geschlagene Bauer auf d5 ist weg");
  assert.equal(c.get("d6").type, "p");
  assert.equal(c.get("d6").color, "w");
  assert.equal(c.fen().split(" ")[0], "rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR");
});

test("Schwarz schlägt en passant", () => {
  const c = spiele(["a2a3", "d7d5", "a3a4", "d5d4", "e2e4"]);
  const ep = epZuege(c);
  assert.equal(ep.length, 1);
  assert.equal(ep[0].from, "d4");
  assert.equal(ep[0].to, "e3");
  assert.equal(ep[0].san, "dxe3");
  zugAnwenden(c, "d4e3");
  assert.equal(c.get("e4"), undefined, "der geschlagene Bauer auf e4 ist weg");
  assert.equal(c.get("e3").color, "b");
});

test("En passant gilt nur direkt nach dem Doppelschritt", () => {
  const c = spiele(["e2e4", "a7a6", "e4e5", "d7d5"]);
  assert.equal(epZuege(c).length, 1);
  zugAnwenden(c, "g1f3"); // ein anderer Zug statt exd6
  zugAnwenden(c, "a6a5");
  assert.equal(epZuege(c).length, 0, "einen Zug später nicht mehr erlaubt");
  assert.ok(!legaleUci(c).includes("e5d6"));
  // Auch ein einzelner Schritt ist kein Doppelschritt: d7-d6-d5 erlaubt kein en passant.
  const d = spiele(["e2e4", "a7a6", "e4e5", "d7d6", "a2a3", "d6d5"]);
  assert.equal(epZuege(d).length, 0);
});

test("En passant ist nicht erlaubt, wenn der eigene König dadurch im Schach stünde (Fesselung auf der Reihe)", () => {
  const weiss = new Chess("7k/8/8/KPp4r/8/8/8/8 w - c6 0 1");
  assert.equal(epZuege(weiss).length, 0);
  assert.ok(!legaleUci(weiss).includes("b5c6"));
  assert.ok(legaleUci(weiss).includes("b5b6"));
  const schwarz = new Chess("8/8/8/8/kpP4R/8/8/7K b - c3 0 1");
  assert.equal(epZuege(schwarz).length, 0);
  assert.ok(!legaleUci(schwarz).includes("b4c3"));
  // Gegenprobe: ohne Turm ist es erlaubt.
  assert.equal(epZuege(new Chess("7k/8/8/KPp5/8/8/8/8 w - c6 0 1")).length, 1);
});

test("Zielfelder für das Brett: der Zielpunkt von e5 enthält d6", () => {
  const c = spiele(["e2e4", "a7a6", "e4e5", "d7d5"]);
  assert.deepEqual([...computeDests(c).get("e5")].sort(), ["d6", "e6"]);
  assert.ok(kannEnPassant(c, "e5"));
  assert.ok(!kannEnPassant(c, "d2"));
  assert.ok(!kannEnPassant(c, "a1"));
  assert.ok(!kannEnPassant(new Chess("7k/8/8/KPp4r/8/8/8/8 w - c6 0 1"), "b5"), "bei Fesselung keine Einblendung");
});

test("Notation: PGN enthält exd6, Wiederladen ergibt dieselbe Stellung; Zugliste und Analyse-Eingabe stimmen", () => {
  const a = neueAktive({ modus: "partie", farbe: "w", stufe: 1, now: t0 });
  a.zuege = ["e2e4", "a7a6", "e4e5", "d7d5", "e5d6"];
  const pgn = pgnVon(a, null);
  assert.match(pgn, /exd6/);
  const neu = new Chess();
  neu.loadPgn(pgn);
  assert.equal(neu.fen(), stellung(a).fen());
  assert.equal(neu.history().at(-1), "exd6");
  const ein = leseEingabe({ pgn, farbe: "w" });
  assert.deepEqual(ein.zuege, a.zuege);
  const st = stellungen(ein);
  assert.equal(st.length, 6);
  assert.equal(st.at(-1).fen.split(" ")[0], "rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR");
  // Schwarz
  const b = neueAktive({ modus: "partie", farbe: "b", stufe: 1, now: t0 });
  b.zuege = ["a2a3", "d7d5", "a3a4", "d5d4", "e2e4", "d4e3"];
  assert.match(pgnVon(b, null), /dxe3/);
});

test("Zug zurück: Zugliste mit en passant wird sauber zurückgesetzt und neu aufgebaut", () => {
  const a = neueAktive({ modus: "partie", farbe: "w", stufe: 1, zuruecknahme: true, now: t0 });
  a.zuege = ["e2e4", "a7a6", "e4e5", "d7d5", "e5d6", "g8f6"]; // dein en passant, dann die Antwort des Computers
  assert.ok(zuruecknehmen(a));
  assert.deepEqual(a.zuege, ["e2e4", "a7a6", "e4e5", "d7d5"]);
  const c = stellung(a);
  assert.equal(c.get("d5").type, "p", "der Bauer steht wieder auf d5");
  assert.equal(epZuege(c).length, 1, "en passant ist wieder möglich");
  // Zurücknehmen eines Doppelschritts des Computers, der en passant erlaubt hätte
  const b = neueAktive({ modus: "partie", farbe: "w", stufe: 1, zuruecknahme: true, now: t0 });
  b.zuege = ["e2e4", "a7a6", "e4e5", "d7d5", "g1f3", "a6a5"];
  assert.ok(zuruecknehmen(b));
  assert.equal(epZuege(stellung(b)).length, 1);
  // chess.js: undo bringt Bauern und en-passant-Feld zurück
  const u = spiele(["e2e4", "a7a6", "e4e5", "d7d5", "e5d6"]);
  u.undo();
  assert.equal(u.get("d5").type, "p");
  assert.equal(u.fen().split(" ")[3], "d6");
});

test("Start aus FEN mit en-passant-Feld (Vorteil, Fortsetzung, Im Brett ansehen)", () => {
  const fen = "rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3";
  const a = neueAktive({ modus: "fortsetzung", farbe: "w", stufe: 1, startFen: fen, now: t0 });
  const c = stellung(a);
  assert.equal(epZuege(c).length, 1);
  assert.ok(legaleUci(c).includes("e5d6"));
  a.zuege = ["e5d6"];
  assert.equal(stellung(a).get("d5"), undefined);
  assert.match(pgnVon(a, null), /\[FEN /);
  assert.match(pgnVon(a, null), /exd6/);
  // Beim Laden eines PGN mit FEN-Kopf bleibt das en-passant-Feld erhalten
  const neu = new Chess();
  neu.loadPgn(pgnVon(a, null));
  assert.equal(neu.history().at(-1), "exd6");
  // Falsches en-passant-Feld wird von chess.js abgelehnt oder ignoriert, nie falsch gespielt
  assert.throws(() => new Chess("4k3/8/8/3pP3/8/8/8/4K3 b - d6 0 1"));
  assert.equal(epZuege(new Chess("4k3/8/8/3pP3/8/8/8/4K3 w - e6 0 1")).length, 0);
});

// ---- Mit echter Engine ----
test("Der Computer spielt en passant, wenn es der beste Zug ist, und die App akzeptiert den Zug", async () => {
  const eng = starteEngine();
  try {
    const fen = "7k/8/8/3pP3/8/8/6K1/8 w - d6 0 2"; // Weiß: Kg2, Be5. Schwarz: Kh8, Bd5 (gerade zwei Felder gezogen)
    assert.equal(new Chess(fen).moves({ verbose: true }).filter((m) => m.flags.includes("e")).length, 1);
    const lin = await eng.analysiere(fen, { tiefe: 14, multipv: 3 });
    assert.equal(lin[0].zug, "e5d6");
    assert.ok(lin[0].cp - lin[1].cp > 300);
    const c = new Chess(fen);
    assert.ok(legaleUci(c).includes(lin[0].zug));
    zugAnwenden(c, lin[0].zug);
    assert.equal(c.get("d5"), undefined);
  } finally {
    await eng.schliessen();
  }
});

test("Der Computer verteidigt dagegen: Er zieht den Bauern nicht zwei Felder, wenn en passant ihn kostet", async () => {
  const eng = starteEngine();
  try {
    const vor = "7k/3p4/8/4P3/8/8/6K1/8 b - - 0 1";
    const c = new Chess(vor);
    assert.ok(legaleUci(c).includes("d7d5"));
    const lin = await eng.analysiere(vor, { tiefe: 14, multipv: 5 });
    assert.notEqual(lin[0].zug, "d7d5");
    const d5 = lin.find((l) => l.zug === "d7d5");
    assert.ok(!d5 || lin[0].cp - d5.cp > 300, "Doppelschritt wird klar schlechter bewertet");
  } finally {
    await eng.schliessen();
  }
});

test("Die Engine liefert nach dem Doppelschritt nur legale Antworten, auch mit Zügen vor dem en passant (position startpos moves)", async () => {
  const eng = starteEngine();
  try {
    // Stellung wie in der App: Startfen plus Zugliste. Die Engine bekommt hier die FEN nach den Zügen.
    const c = spiele(["e2e4", "a7a6", "e4e5", "d7d5"]);
    const lin = await eng.analysiere(c.fen(), { tiefe: 10, multipv: 40 });
    const legal = new Set(legaleUci(c));
    for (const l of lin) assert.ok(legal.has(l.zug), `${l.zug} ist legal`);
    assert.ok(lin.some((l) => l.zug === "e5d6"), "die Engine kennt en passant als Zug");
    // Gefesselter Fall: die Engine nennt den verbotenen Zug nicht
    const gefesselt = new Chess("7k/8/8/KPp4r/8/8/8/8 w - c6 0 1");
    const l2 = await eng.analysiere(gefesselt.fen(), { tiefe: 8, multipv: 40 });
    assert.ok(!l2.some((l) => l.zug === "b5c6"));
  } finally {
    await eng.schliessen();
  }
});

test("Rückblick: Analyse einer Partie mit en passant läuft mit echter Engine; ein verpasstes en passant wird als Chance erkannt", async () => {
  const { analysiere, bewerteZuege } = await import("../../js/analyse.js");
  const eng = starteEngine();
  const engine = {
    async search({ fen, multipv }) {
      const lin = await eng.analysiere(fen, { tiefe: 10, multipv });
      return { lines: lin.map((l) => ({ multipv: l.rang, pv: l.pv, score: l.score })) };
    },
  };
  try {
    const startFen = "7k/3p4/8/4P3/8/8/6K1/8 b - - 0 1";
    // Schwarz zieht d7d5, Weiß verpasst en passant (Kg2-f2) und der Spieler (Weiß) hätte e5d6 gebraucht.
    const eingabe = { startFen, zuege: ["d7d5", "g2f2"], farbe: "w" };
    const r = await analysiere(eingabe, { engine });
    assert.equal(r.fertig, true);
    const b = bewerteZuege(eingabe, r.ergebnisse);
    assert.equal(b.zuege.length, 1);
    assert.ok(["patzer", "fehler", "chance"].includes(b.zuege[0].art), `Art: ${b.zuege[0].art}`);
    // und eine Partie, in der en passant gespielt wird: keine Beanstandung des Zuges
    const gut = { startFen, zuege: ["d7d5", "e5d6"], farbe: "w" };
    const r2 = await analysiere(gut, { engine });
    const b2 = bewerteZuege(gut, r2.ergebnisse);
    assert.equal(b2.zuege.length, 1);
    assert.equal(b2.zuege[0].art, null);
  } finally {
    await eng.schliessen();
  }
});
