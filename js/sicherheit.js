// Sicherheits-Check ohne Engine und ohne DOM: Welche Figuren des Spielers am Zug kann der Gegner gewinnen, und welcher Zug
// des Gegners droht? Alles wird mit chess.js aus der Stellung berechnet. Der Spieler ist am Zug; für die Rechnung wird der Zug
// gedanklich dem Gegner gegeben (Nullzug), als wäre er jetzt dran. Das ist nur möglich, wenn der Spieler nicht im Schach steht.
//
// Material: Bauer 1, Springer und Läufer 3, Turm 5, Dame 9. "In Gefahr" heißt: Der Gegner gewinnt durch Schlagen auf dem Feld
// Material, wenn beide Seiten richtig weiterschlagen (Tauschrechnung mit den legalen Zügen, also mit Fesselungen und Abzügen).
import { Chess } from "../vendor/chess.js/chess.js";
import { WERT } from "./material.js";

const MATT_WERT = 1000;

// Dieselbe Stellung, aber der Gegner ist am Zug. Gibt null zurück, wenn das nicht geht (Spieler steht im Schach, ungültige Stellung).
export function mitGegnerAmZug(fen) {
  const teile = fen.trim().split(/\s+/);
  if (teile.length < 4) return null;
  const jetzt = new Chess(fen);
  if (jetzt.isCheck()) return null;
  teile[1] = teile[1] === "w" ? "b" : "w";
  teile[3] = "-"; // en passant gilt nach dem Seitenwechsel nicht mehr
  try {
    return new Chess(teile.join(" "));
  } catch (e) {
    return null;
  }
}

// Was der am Zug befindliche Spieler durch Schlagen auf `feld` gewinnt (mindestens 0, er muss nicht schlagen).
export function tauschGewinn(chess, feld) {
  let beste = 0;
  for (const z of chess.moves({ verbose: true })) {
    if (z.to !== feld || !z.captured) continue;
    chess.move(z);
    const gewinn = WERT[z.captured] - tauschGewinn(chess, feld);
    chess.undo();
    if (gewinn > beste) beste = gewinn;
  }
  return beste;
}

// Figuren (nicht König, nicht Bauern) des Spielers am Zug, die der Gegner gewinnen kann.
// Ergebnis: [{ square, type, grund: "ungedeckt" | "schwach gedeckt", gewinn }]. null, wenn die Stellung nicht passt.
export function figurenInGefahr(fen) {
  const gegner = mitGegnerAmZug(fen);
  if (!gegner) return null;
  const spieler = gegner.turn() === "w" ? "b" : "w";
  const out = [];
  for (const reihe of gegner.board()) {
    for (const f of reihe) {
      if (!f || f.color !== spieler || f.type === "k" || f.type === "p") continue;
      const gewinn = tauschGewinn(gegner, f.square);
      if (gewinn <= 0) continue;
      const deckung = gegner.attackers(f.square, spieler).length;
      out.push({ square: f.square, type: f.type, grund: deckung ? "schwach gedeckt" : "ungedeckt", gewinn });
    }
  }
  return out.sort((a, b) => (a.square < b.square ? -1 : 1));
}

// Züge des Gegners (wenn er jetzt dran wäre), die Matt setzen oder Material gewinnen, nach Wert: stärkste zuerst.
// Ergebnis: [{ uci, from, to, san, wert, matt, schlaegt, zieher }]
export function drohungen(fen) {
  const gegner = mitGegnerAmZug(fen);
  if (!gegner) return null;
  const out = [];
  for (const z of gegner.moves({ verbose: true })) {
    gegner.move(z);
    const matt = gegner.isCheckmate();
    let wert = 0;
    if (matt) wert = MATT_WERT;
    else if (z.captured) wert = WERT[z.captured] - tauschGewinn(gegner, z.to);
    gegner.undo();
    if (wert > 0) out.push({ uci: z.from + z.to + (z.promotion || ""), from: z.from, to: z.to, san: z.san, wert, matt, schlaegt: z.captured || null, zieher: z.piece });
  }
  return out.sort((a, b) => b.wert - a.wert || (a.uci < b.uci ? -1 : 1));
}

// Ruhige Alternativen für die Auswahl: legale Züge des Gegners ohne Gewinn (auch ohne Schach), bevorzugt Schlagzüge, die Material verlieren.
export function ablenker(fen, richtigeUci, { anzahl = 2, zufall = Math.random } = {}) {
  const gegner = mitGegnerAmZug(fen);
  if (!gegner) return [];
  const verlust = [];
  const ruhig = [];
  for (const z of gegner.moves({ verbose: true })) {
    const uci = z.from + z.to + (z.promotion || "");
    if (richtigeUci.includes(uci)) continue;
    gegner.move(z);
    const gibtSchach = gegner.isCheck();
    const matt = gegner.isCheckmate();
    const gewinn = z.captured ? WERT[z.captured] - tauschGewinn(gegner, z.to) : 0;
    gegner.undo();
    if (matt || gibtSchach || gewinn > 0 || z.promotion || z.flags.includes("k") || z.flags.includes("q")) continue;
    const eintrag = { uci, from: z.from, to: z.to, san: z.san, schlaegt: z.captured || null, zieher: z.piece };
    (z.captured ? verlust : ruhig).push(eintrag);
  }
  const mische = (liste) => liste.map((x) => [zufall(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return [...mische(verlust), ...mische(ruhig)].slice(0, anzahl);
}

const NOM = { p: "Der Bauer", n: "Der Springer", b: "Der Läufer", r: "Der Turm", q: "Die Dame", k: "Der König" };
const AKK = { p: "den Bauern", n: "den Springer", b: "den Läufer", r: "den Turm", q: "die Dame", k: "den König" };
export const figurNom = (t) => NOM[t];

// Ein Zug in einfachen Worten: "Der Springer auf c3 schlägt den Läufer auf e5." Der Gegner zieht von `from` nach `to`.
export function zugText(z, { matt = false } = {}) {
  if (matt) return `${NOM[z.zieher]} auf ${z.from} setzt Matt auf ${z.to}.`;
  if (z.schlaegt) return `${NOM[z.zieher]} auf ${z.from} schlägt ${AKK[z.schlaegt]} auf ${z.to}.`;
  return `${NOM[z.zieher]} auf ${z.from} geht nach ${z.to}.`;
}

// Auswertung von Aufgabe A: richtig, wenn genau die Figuren in Gefahr angetippt wurden.
export function bewerteGefahr(gefahrFelder, getippt) {
  const soll = new Set(gefahrFelder);
  const ist = new Set(getippt);
  const fehlend = [...soll].filter((f) => !ist.has(f)).sort();
  const zuViel = [...ist].filter((f) => !soll.has(f)).sort();
  return { richtig: !fehlend.length && !zuViel.length, fehlend, zuViel, getroffen: [...ist].filter((f) => soll.has(f)).sort() };
}

// Eine Aufgabe B: die Drohung (jeder Zug mit dem höchsten Wert zählt als richtig, einer wird gezeigt) und drei Wahlmöglichkeiten.
export function aufgabeB(fen, { zufall = Math.random } = {}) {
  const d = drohungen(fen);
  if (!d || !d.length) return null;
  const top = d.filter((x) => x.wert === d[0].wert);
  const gezeigt = top[Math.floor(zufall() * top.length)];
  const falsche = ablenker(fen, top.map((x) => x.uci), { anzahl: 2, zufall });
  if (falsche.length < 2) return null;
  const optionen = [{ ...gezeigt, richtig: true }, ...falsche.map((x) => ({ ...x, richtig: false }))].map((x) => [zufall(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return { richtig: gezeigt, richtigeZuege: top.map((x) => x.uci), optionen };
}

// Taugt die Stellung für Aufgabe A? (Spieler nicht im Schach, höchstens 3 Figuren in Gefahr.)
export function tauglichA(fen) {
  const g = figurenInGefahr(fen);
  return !!g && g.length <= 3;
}

// Taugt die Stellung für Aufgabe B? (eindeutige Drohung und zwei Alternativen, die nichts gewinnen)
export function tauglichB(fen) {
  const b = aufgabeB(fen, { zufall: () => 0.5 });
  return !!b;
}

// Schwierigkeit aus der Stellung und der Rätselwertung: 1 leicht, 2 mittel, 3 schwer.
export function schwierigkeit(fen, rating) {
  const figuren = fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").length;
  if (rating <= 500 && figuren <= 14) return 1;
  if (rating <= 700 && figuren <= 22) return 2;
  return 3;
}

// Stellungen aus eigenen Partien: Stellungen vor einem eigenen Zug (ab Halbzug 8), in denen etwas in Gefahr ist oder droht.
// partien: [{ id, pgn, farbe: "w" | "b" }]. Gibt [{ id, fen, quelle: "partie", schwierigkeit: 2 }] zurück.
export function eigeneStellungen(partien, { max = 30 } = {}) {
  const out = [];
  for (const p of partien || []) {
    if (!p || !p.pgn || (p.farbe !== "w" && p.farbe !== "b")) continue;
    let spiel;
    try {
      spiel = new Chess();
      spiel.loadPgn(p.pgn);
    } catch (e) {
      continue;
    }
    const zuege = spiel.history({ verbose: true });
    const c = new Chess();
    for (let i = 0; i < zuege.length; i++) {
      if (i >= 8 && c.turn() === p.farbe) {
        const fen = c.fen();
        const g = figurenInGefahr(fen);
        if (g && g.length && g.length <= 3 && out.length < max) out.push({ id: `${p.id}:${i}`, fen, quelle: "partie", schwierigkeit: 2 });
      }
      c.move(zuege[i]);
    }
  }
  return out;
}

// Stellt einen Durchgang zusammen: `anzahl` Aufgaben, leichte zuerst. Abwechselnd A und B (B nur, wo es taugt). Stellungen aus den
// Durchgängen davor (`kuerzlich`: Ids) werden gemieden, solange genug andere da sind. Höchstens `eigeneMax` Aufgaben aus eigenen Partien.
export function baueDurchgang(stellungen, { eigene = [], anzahl = 10, zufall = Math.random, kuerzlich = [], eigeneMax = 2 } = {}) {
  const mische = (liste) => liste.map((x) => [zufall(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const frisch = (liste) => {
    const neu = liste.filter((s) => !kuerzlich.includes(s.id));
    return neu.length >= anzahl ? neu : liste;
  };
  const pool = mische(frisch(stellungen));
  const eigenWahl = mische(eigene.filter((s) => !kuerzlich.includes(s.id))).slice(0, eigeneMax);
  const stufen = [1, 1, 1, 2, 2, 2, 2, 3, 3, 3];
  const wahl = [];
  const benutzt = new Set();
  const nimm = (s) => {
    wahl.push(s);
    benutzt.add(s.id);
  };
  eigenWahl.forEach(nimm);
  for (const stufe of stufen.slice(0, anzahl)) {
    if (wahl.length >= anzahl) break;
    const s = pool.find((x) => !benutzt.has(x.id) && x.schwierigkeit === stufe) || pool.find((x) => !benutzt.has(x.id));
    if (s) nimm(s);
  }
  wahl.sort((a, b) => a.schwierigkeit - b.schwierigkeit);
  return wahl.slice(0, anzahl).map((s, i) => {
    const art = i % 2 === 0 ? "A" : "B";
    return { ...s, art: art === "B" && !tauglichB(s.fen) ? "A" : art };
  });
}
