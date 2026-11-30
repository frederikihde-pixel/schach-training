#!/usr/bin/env node
// Hilfe beim Schreiben der Endspiel-Lektionen (Dame oder Turm gegen König): sucht Stellungen, in denen ein Zug die gewünschten Behauptungen erfüllt UND
// zu den höchstens zwei Zügen gehört, die das Matt am schnellsten erzwingen (Matt in N aus der Engine). Die Behauptungen werden aus der Stellung berechnet
// (tools/lektionen-lib.mjs). Das Ergebnis sind Kandidaten; ob sie in eine Lektion kommen, entscheidet danach tools/pruefe_lektionen.mjs.
//
// Aufruf: node tools/finde_endspiel.mjs --figur=q --behauptung='[{"art":"kasten"}]' --n=4-9 [--anzahl=6] [--zugfigur=q] [--versuche=3000] [--seed=1] [--patt] [--alle]
import { Chess } from "../vendor/chess.js/chess.js";
import { pruefeBehauptung, kastenGroesse } from "./lektionen-lib.mjs";
import { pruefeMattSchnell } from "./pruefe_lektionen.mjs";
import { starteEngine } from "./uci-node.mjs";

const arg = (n, std) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `=${std}`).split("=").slice(1).join("=");
const figur = arg("figur", "q");
const behauptung = JSON.parse(arg("behauptung", '[{"art":"matt_in_1"}]'));
const [nMin, nMax] = arg("n", "1-8").split("-").map(Number);
const anzahl = Number(arg("anzahl", 6));
const zugfigur = arg("zugfigur", "");
const versuche = Number(arg("versuche", 4000));
const mitPatt = process.argv.includes("--patt");
// Mit --alle müssen ALLE schnellsten Mattzüge die Behauptungen erfüllen (für Aufgaben, deren Text genau diese Art Zug verlangt).
const alleZuege = process.argv.includes("--alle");
let seed = Number(arg("seed", 1)) >>> 0;
const zufall = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const felder = [];
for (const f of "abcdefgh") for (const r of "12345678") felder.push(f + r);
const pick = () => felder[Math.floor(zufall() * 64)];
const nah = (a, b) => Math.abs(a.charCodeAt(0) - b.charCodeAt(0)) <= 1 && Math.abs(Number(a[1]) - Number(b[1])) <= 1;

const eng = starteEngine();
let gefunden = 0;
let geprueft = 0;
for (let i = 0; i < versuche && gefunden < anzahl; i++) {
  const wk = pick(), bk = pick(), f = pick();
  if (new Set([wk, bk, f]).size < 3 || nah(wk, bk)) continue;
  const c = new Chess();
  c.clear();
  c.put({ type: "k", color: "w" }, wk);
  c.put({ type: "k", color: "b" }, bk);
  c.put({ type: figur, color: "w" }, f);
  const fen = c.fen();
  let weiss;
  try {
    weiss = new Chess(fen);
    if (new Chess(fen.replace(" w ", " b ")).isCheck()) continue; // Schwarz darf nicht im Schach stehen
  } catch (e) {
    continue;
  }
  if (weiss.isGameOver()) continue;
  // Züge, die alle Behauptungen erfüllen
  const passend = weiss.moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion || "")).filter((u) => (!zugfigur || weiss.get(u.slice(0, 2)).type === zugfigur) && pruefeBehauptung(fen, u, behauptung).ok);
  if (!passend.length) continue;
  // Mit --patt: Es soll einen Zug geben, der den Gegner patt setzt (für Aufgaben "Patt vermeiden").
  let pattZug = null;
  if (mitPatt) {
    for (const m of weiss.moves({ verbose: true })) {
      weiss.move(m);
      const patt = weiss.isStalemate();
      weiss.undo();
      if (patt) {
        pattZug = m.from + m.to;
        break;
      }
    }
    if (!pattZug) continue;
  }
  geprueft += 1;
  const lin = await eng.analysiere(fen, { tiefe: 2 * nMax + 10, multipv: weiss.moves().length });
  const matte = lin.filter((x) => x.score && x.score.type === "mate" && x.score.value > 0);
  if (!matte.length) continue;
  const n = Math.min(...matte.map((x) => x.score.value));
  if (n < nMin || n > nMax) continue;
  const schnell = matte.filter((x) => x.score.value === n).map((x) => x.zug).sort();
  if (schnell.length > 2) continue;
  const zug = schnell.find((u) => passend.includes(u));
  if (!zug) continue;
  if (alleZuege && !schnell.every((u) => passend.includes(u))) continue;
  const nach = new Chess(fen);
  nach.move({ from: zug.slice(0, 2), to: zug.slice(2, 4), promotion: zug[4] });
  const b = behauptung.map((x) => (x.art === "kasten" ? { ...x, vorher: kastenGroesse(new Chess(fen), "w"), nachher: kastenGroesse(nach, "w") } : x));
  console.log(JSON.stringify({ fen, zug, mattIn: n, richtig: schnell, behauptung: b, ...(pattZug ? { pattZug } : {}) }));
  gefunden += 1;
}
await eng.schliessen();
console.error(`${geprueft} Stellungen mit passendem Zug geprüft, ${gefunden} gefunden`);
void pruefeMattSchnell;
