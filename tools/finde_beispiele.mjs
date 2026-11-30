#!/usr/bin/env node
// Hilfe beim Schreiben der Lektionen: sucht in den leichten Rätselbändern (400 bis 900) Stellungen, in denen der erste Lösungszug eine
// Behauptung erfüllt (Matt in 1, ungedeckte Figur, Gabel, Fesselung, Spieß, Abzugsangriff, Matt in 2). Die Behauptung wird aus der Stellung
// berechnet (tools/lektionen-lib.mjs); der Aufbau der Rätsel: Der erste Zug in "zuege" ist der Gegnerzug, die Stellung für das Beispiel ist die
// nach diesem Zug. Das Ergebnis sind Kandidaten; ob sie in eine Lektion kommen, entscheidet danach tools/pruefe_lektionen.mjs (mit Engine).
//
// Aufruf: node tools/finde_beispiele.mjs --art=gabel [--max=12] [--max-rating=700] [--nur-ein-zug] [--mit-engine] [--figur=n] [--max-figuren=10]
import fs from "node:fs";
import path from "node:path";
import { Chess } from "../vendor/chess.js/chess.js";
import { pruefeBehauptung, dazwischen } from "./lektionen-lib.mjs";
import { pruefeMitEngine } from "./pruefe_lektionen.mjs";

const WURZEL = path.resolve(import.meta.dirname, "..");
const THEMA = { matt_in_1: "mateIn1", matt_in_2: "mateIn2", ungedeckt: "hangingPiece", gabel: "fork", fesselung: "pin", spiess: "skewer", abzugsangriff: "discoveredAttack" };

function uci(z) {
  return z.from + z.to + (z.promotion || "");
}

// Leitet aus der Stellung nach dem Zug mögliche Behauptungen ab und gibt die erste zurück, die stimmt (sonst null).
export function leiteAb(fen, zugUci, art) {
  const vorher = new Chess(fen);
  const nachher = new Chess(fen);
  const z = nachher.move({ from: zugUci.slice(0, 2), to: zugUci.slice(2, 4), promotion: zugUci[4] });
  const ich = z.color;
  const er = ich === "w" ? "b" : "w";
  const brett = nachher.board().flat().filter(Boolean);
  const meine = brett.filter((f) => f.color === ich);
  const seine = brett.filter((f) => f.color === er);
  const versuche = [];
  if (art === "matt_in_1" || art === "matt_in_2") versuche.push({ art });
  if (art === "ungedeckt") versuche.push({ art, feld: z.to });
  if (art === "gabel") {
    const ziele = seine.filter((f) => nachher.attackers(f.square, ich).includes(z.to)).map((f) => f.square);
    const gut = ziele.filter((t) => pruefeBehauptung(fen, zugUci, { art, ziele: [t, t] }).fehler.every((x) => !x.includes(`${t}`) || /mindestens|Figur auf/.test(x)));
    versuche.push({ art, ziele: gut.length >= 2 ? gut : ziele });
    for (let i = 0; i < ziele.length; i++) for (let j = i + 1; j < ziele.length; j++) versuche.push({ art, ziele: [ziele[i], ziele[j]] });
  }
  if (art === "fesselung" || art === "spiess" || art === "abzugsangriff") {
    for (const s of meine.filter((f) => ["b", "r", "q"].includes(f.type))) {
      for (const y of seine) {
        const linie = dazwischen(s.square, y.square);
        if (!linie) continue;
        const dazw = linie.felder.filter((f) => nachher.get(f));
        if (art === "abzugsangriff") versuche.push({ art, angreifer: s.square, ziel: y.square });
        else if (dazw.length === 1) versuche.push(art === "fesselung" ? { art, angreifer: s.square, gefesselt: dazw[0], dahinter: y.square } : { art, angreifer: s.square, vorne: dazw[0], hinten: y.square });
      }
    }
  }
  for (const b of versuche) {
    const r = pruefeBehauptung(fen, zugUci, b);
    if (r.ok) return { behauptung: b, markiert: r.felder };
  }
  return null;
}

async function main() {
  const args = process.argv.slice(2);
  const wert = (n, std) => (args.find((a) => a.startsWith(`--${n}=`)) || `=${std}`).split("=")[1];
  const art = wert("art", "");
  if (!THEMA[art]) {
    console.error(`--art=${Object.keys(THEMA).join("|")}`);
    process.exit(2);
  }
  const max = Number(wert("max", 12));
  const maxRating = Number(wert("max-rating", 700));
  const nurEinZug = args.includes("--nur-ein-zug");
  const mitEngine = args.includes("--mit-engine");
  const figur = wert("figur", "");
  const maxFiguren = Number(wert("max-figuren", 99));
  const kandidaten = [];
  for (const band of [400, 500, 600, 700, 800, 900]) {
    if (band > maxRating) break;
    const roh = JSON.parse(fs.readFileSync(path.join(WURZEL, "data/puzzles", `band-${band}.json`), "utf8")).raetsel;
    for (const [id, fen, zuege, rating, themen] of roh) {
      if (!themen.includes(THEMA[art]) || rating > maxRating) continue;
      if (fen.split(" ")[0].replace(/[^a-zA-Z]/g, "").length > maxFiguren) continue;
      const liste = zuege.split(" ");
      if (nurEinZug && liste.length !== 2) continue;
      try {
        const c = new Chess(fen);
        c.move({ from: liste[0].slice(0, 2), to: liste[0].slice(2, 4), promotion: liste[0][4] });
        const ab = leiteAb(c.fen(), liste[1], art);
        const gezogen = c.get(liste[1].slice(0, 2));
        if (figur && (!gezogen || gezogen.type !== figur)) continue;
        if (ab) kandidaten.push({ puzzle: id, rating, fen: c.fen(), zug: liste[1], zuegeInRaetsel: liste.length - 1, ...ab });
      } catch (e) {
        /* Rätsel passt nicht, überspringen */
      }
    }
  }
  kandidaten.sort((a, b) => a.zuegeInRaetsel - b.zuegeInRaetsel || a.rating - b.rating);
  let eng = null;
  if (mitEngine) eng = (await import("./uci-node.mjs")).starteEngine();
  let n = 0;
  for (const k of kandidaten) {
    if (n >= max) break;
    if (eng) {
      const r = await pruefeMitEngine(eng, k, { tiefe: 14 });
      if (r.fehler.length) continue;
      k.richtig = r.gut;
    }
    console.log(JSON.stringify(k));
    n += 1;
  }
  if (eng) await eng.schliessen();
  console.error(`${kandidaten.length} Kandidaten, ${n} ausgegeben`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) main();
