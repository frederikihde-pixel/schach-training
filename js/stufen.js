// Stärkestufen des Computergegners. Die Parameter sind FEST und versioniert (STUFENVERSION):
// Jede gespeicherte Partie merkt sich die Version, damit Ergebnisse vergleichbar bleiben.
// Wer hier etwas ändert, muss STUFENVERSION erhöhen und docs/STUFEN.md anpassen.
// Reine Logik ohne DOM; die Engine wird von außen übergeben (js/engine.js).
//
// Version 2 (Stufen 1 bis 3): gleichmäßige Fehler statt "meistens perfekt, dann absurd" (Version 1 siehe tests/legacy/stufen-v1.js).

import { Chess } from "../vendor/chess.js/chess.js";
import { parseUciMove, scoreToCp, uciMove } from "./engine.js";
import { gefaehrdeteFiguren, WERT } from "./material.js";

export const STUFENVERSION = 2;

// art "fehler": unterhalb des Minimums von UCI_Elo (1320). Die Engine spielt mit voller Stärke bei kleiner fester Suche
//   (Knotenzahl, geräteunabhängig) und liefert `multipv` Kandidaten mit Bewertung. Der Verlust eines Kandidaten ist der
//   Abstand zum besten Zug in Centipawn (gedeckelt bei +/- 1000, Matt zählt 1000).
//   mittel: Mittelwert der Fehlergröße; je Zug wird ein Ziel-Verlust exponentiell gezogen und der Kandidat gewählt, dessen
//           Verlust am nächsten liegt.
//   grenze: feste Obergrenze des Verlusts; kein Zug mit größerem Verlust wird gespielt (außer es gibt keinen anderen).
//   sehen:  Wahrscheinlichkeit je Zug, dass der Computer "hinsieht": Dann scheiden Züge aus, die eine Figur ab Springer
//           kostenlos einstellen, ein freies Schlagen und ein Matt in 1 werden gespielt.
//   sehenGross: Wahrscheinlichkeit je Zug, dass Züge ausscheiden, die eine Dame oder einen Turm kostenlos einstellen (auch
//           in klar gewonnenen Stellungen, in denen die Bewertung im Deckel von 1000 steht und der Verlust nicht mehr sichtbar ist).
//   eroeffnung: so viele Halbzüge lang wird aus den drei besten Zügen gewählt.
// art "elo": UCI_LimitStrength und UCI_Elo.
// art "voll": keine Begrenzung.
// minMs: kürzeste angezeigte Bedenkzeit ("Computer denkt"), damit der Zug nicht blitzartig kommt.
// richtwert: grobe Schätzung der Chess.com-Wertung, gegen die diese Stufe etwa spielt. NICHT gemessen.
export const STUFEN = Object.freeze(
  [
    { nr: 1, art: "fehler", nodes: 8000, multipv: 10, mittel: 300, grenze: 700, sehen: 0.4, sehenGross: 0.6, eroeffnung: 6, minMs: 500, richtwert: 250 },
    { nr: 2, art: "fehler", nodes: 12000, multipv: 10, mittel: 240, grenze: 450, sehen: 0.65, sehenGross: 0.95, eroeffnung: 6, minMs: 700, richtwert: 400 },
    { nr: 3, art: "fehler", nodes: 15000, multipv: 10, mittel: 180, grenze: 300, sehen: 0.8, sehenGross: 1, eroeffnung: 6, minMs: 900, richtwert: 600 },
    { nr: 4, art: "elo", elo: 1320, movetime: 150, minMs: 1100, richtwert: 900 },
    { nr: 5, art: "elo", elo: 1500, movetime: 200, minMs: 1300, richtwert: 1150 },
    { nr: 6, art: "elo", elo: 1800, movetime: 300, minMs: 1500, richtwert: 1450 },
    { nr: 7, art: "elo", elo: 2200, movetime: 400, minMs: 1700, richtwert: 1800 },
    { nr: 8, art: "voll", movetime: 600, minMs: 2000, richtwert: 2200 },
  ].map((s) => Object.freeze(s)),
);

export const GRUNDMATT_STUFE = 8;
export const CAP = 1000;
const EROEFFNUNG_GEWICHTE = [5, 3, 2];

export function stufe(nr) {
  const s = STUFEN.find((x) => x.nr === nr);
  if (!s) throw new RangeError(`Unbekannte Stufe: ${nr}`);
  return s;
}

export function stufenName(nr) {
  return nr <= 3 ? `Stufe ${nr} (Anfänger)` : `Stufe ${nr}`;
}

// Text für die Anzeige. Ehrlich: Richtwerte, nicht gemessen gegen Menschen.
export function ungefaehreStaerke(nr) {
  const s = stufe(nr);
  const rw = s.richtwert;
  const engine = s.art === "elo" ? ` (Engine-Wert ${s.elo})` : "";
  const text = s.art === "voll" ? "über 2200 (volle Stärke der kleinen Engine)" : `ungefähr ${rw}`;
  return `${text}${engine}`;
}

export const STAERKE_HINWEIS =
  "Die Zahlen sind grobe Richtwerte, keine Messung. Sie sind weder Chess.com- noch FIDE-Wertungen. Wie schwer eine Stufe für dich ist, zeigen die Partien.";

// Startstufe zur eigenen Chess.com-Wertung: die höchste Stufe, deren Richtwert nicht über der Wertung liegt.
export function startStufe(wertung) {
  if (!Number.isFinite(wertung)) return 1;
  let best = 1;
  for (const s of STUFEN) if (s.richtwert <= wertung) best = s.nr;
  return best;
}

// Stellung aus Startstellung ("startpos" oder FEN) und Zügen (UCI).
export function stellungVon(fen, moves = []) {
  const chess = fen && fen !== "startpos" ? new Chess(fen) : new Chess();
  for (const z of moves) {
    const p = parseUciMove(z);
    chess.move({ from: p.from, to: p.to, promotion: p.promotion });
  }
  return chess;
}

// Halbzüge seit Beginn einer Partie (aus Zugnummer und Farbe am Zug).
export function halbzug(chess) {
  return (chess.moveNumber() - 1) * 2 + (chess.turn() === "b" ? 1 : 0);
}

// Exponentiell verteilter Ziel-Verlust mit Mittelwert `mittel`, begrenzt auf `grenze`.
export function zielVerlust(s, rng) {
  return Math.min(s.grenze, -s.mittel * Math.log(1 - rng()));
}

// Kandidaten aus dem Suchergebnis: [{ zug, verlust, score }] in Rangfolge der Engine (nur legale Züge, ohne Doppelte).
export function kandidatenVon(ergebnis, legal) {
  const seen = new Set();
  const lines = ergebnis.lines.filter((l) => l.pv[0] && legal.includes(l.pv[0]) && !seen.has(l.pv[0]) && seen.add(l.pv[0]));
  if (!lines.length) return [];
  const top = Math.max(...lines.map((l) => scoreToCp(l.score, CAP)));
  return lines.map((l) => ({ zug: l.pv[0], verlust: Math.max(0, top - scoreToCp(l.score, CAP)) }));
}

// Eigene ungedeckte Figuren (ab Springer) nach dem Zug, die vorher nicht ungedeckt waren (oder die gezogene Figur selbst).
function neuUngedeckt(chess, verbose, farbe, vorher) {
  const c = new Chess(chess.fen());
  c.move({ from: verbose.from, to: verbose.to, promotion: verbose.promotion });
  if (c.isGameOver()) return [];
  return gefaehrdeteFiguren(c, farbe, { ohneBauern: true })
    .filter((f) => f.grund === "ungedeckt")
    .filter((f) => !vorher.has(f.square) || f.square === verbose.to);
}

// Wählt aus dem Suchergebnis den Zug. rng liefert Zahlen in [0, 1).
// ergebnis: { best, lines: [{ pv: [...], score }] } wie js/engine.js; legal: alle legalen Züge als UCI-Text.
// kontext (nur Fehlerstufen): { chess } die Stellung vor dem Zug (chess.js); ohne sie entfällt die Sehkraft-Ebene.
export function waehleZug(s, ergebnis, legal, rng = Math.random, kontext = {}) {
  if (!legal.length) return null;
  if (s.art !== "fehler") return ergebnis.best || legal[0];
  if (legal.length === 1) return legal[0];
  const kand = kandidatenVon(ergebnis, legal);
  if (!kand.length) return ergebnis.best && legal.includes(ergebnis.best) ? ergebnis.best : legal[0];
  const { chess } = kontext;
  const erlaubt = kand.filter((k) => k.verlust <= s.grenze);
  const pool0 = erlaubt.length ? erlaubt : [kand[0]];

  // Eröffnung: aus den drei besten Zügen der Engine (nur innerhalb der Grenze).
  if (chess && halbzug(chess) < s.eroeffnung) {
    const drei = pool0.slice(0, 3);
    let rest = rng() * drei.reduce((a, _, i) => a + EROEFFNUNG_GEWICHTE[i], 0);
    for (let i = 0; i < drei.length; i++) {
      rest -= EROEFFNUNG_GEWICHTE[i];
      if (rest < 0) return drei[i].zug;
    }
    return drei[0].zug;
  }

  let pool = pool0;
  const sieht = chess ? rng() < s.sehen : false;
  const siehtGross = chess ? rng() < s.sehenGross : false;
  if (sieht || siehtGross) {
    const verbose = new Map(chess.moves({ verbose: true }).map((m) => [uciMove(m), m]));
    const farbe = chess.turn();
    const vorher = new Set(gefaehrdeteFiguren(chess, farbe, { ohneBauern: true }).filter((f) => f.grund === "ungedeckt").map((f) => f.square));
    const neu = (k) => neuUngedeckt(chess, verbose.get(k.zug), farbe, vorher);
    if (siehtGross) {
      const ohneGross = pool.filter((k) => !neu(k).some((f) => f.type === "q" || f.type === "r"));
      if (ohneGross.length) pool = ohneGross;
    }
    if (sieht) {
      // Matt in 1 wird gespielt.
      const matt = legal.find((z) => verbose.get(z)?.san.endsWith("#"));
      if (matt) return matt;
      // Züge, die eine Figur ab Springer kostenlos einstellen, scheiden aus (außer es gäbe sonst keinen Zug).
      const sicher = pool.filter((k) => neu(k).length === 0);
      if (sicher.length) pool = sicher;
      // Eine freie gegnerische Figur (ab Springer, ungedeckt) wird genommen, wenn der Zug sicher ist.
      const gegner = farbe === "w" ? "b" : "w";
      const frei = new Set(gefaehrdeteFiguren(chess, gegner, { ohneBauern: true }).filter((f) => f.grund === "ungedeckt").map((f) => f.square));
      const nehmen = sicher.filter((k) => verbose.get(k.zug).captured && frei.has(verbose.get(k.zug).to));
      if (nehmen.length) return nehmen.sort((a, b) => WERT[verbose.get(b.zug).captured] - WERT[verbose.get(a.zug).captured] || a.verlust - b.verlust)[0].zug;
    }
  }
  const ziel = zielVerlust(s, rng);
  let beste = pool[0];
  for (const k of pool) if (Math.abs(k.verlust - ziel) < Math.abs(beste.verlust - ziel)) beste = k;
  return beste.zug;
}

// Stellt die Engine für die Stufe ein und holt den Zug der Stufe.
// pos: { fen, moves, legal }  -> { zug (UCI), engineBest, parsed }
export async function spieleZug(engine, nr, pos, rng = Math.random) {
  const s = stufe(nr);
  await engine.setOptions({
    UCI_LimitStrength: s.art === "elo",
    ...(s.art === "elo" ? { UCI_Elo: s.elo } : {}),
    "Skill Level": 20,
  });
  const such = { fen: pos.fen, moves: pos.moves || [] };
  const ergebnis = await engine.search(
    s.art === "fehler" ? { ...such, nodes: s.nodes, multipv: Math.min(s.multipv, pos.legal.length) } : { ...such, movetime: s.movetime, multipv: 1 },
  );
  const chess = s.art === "fehler" ? stellungVon(pos.fen, pos.moves || []) : null;
  const zug = waehleZug(s, ergebnis, pos.legal, rng, { chess });
  return { zug, engineBest: ergebnis.best, parsed: parseUciMove(zug) };
}
