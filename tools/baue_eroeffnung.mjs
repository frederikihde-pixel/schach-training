#!/usr/bin/env node
// Erzeugt die Stellungen für die Übung "Gute Entwicklungszüge" (data/lektionen/eroeffnung.json) mit Stockfish.
//
// Verfahren: Viele kurze Partien aus der Grundstellung, in denen abwechselnd Weiß und Schwarz eine der drei besten Züge der Engine wählt
// (zufällig, fester Startwert). So entstehen verschiedene, vernünftige Eröffnungen. Jede Stellung aus den ersten 10 Halbzügen ist ein Kandidat.
// Für die gewählten Stellungen wird neu gerechnet (größere Tiefe): Richtig sind alle Züge, die höchstens 40 Centipawn schlechter sind als der beste.
// Es bleiben Stellungen, in denen es mindestens einen und höchstens 6 richtige Züge gibt, die Bewertung ausgeglichen ist (höchstens 120 Centipawn)
// und mindestens ein richtiger Zug einem der drei Ziele dient (Mitte, Entwicklung, Rochade; js/eroeffnung.js), denn die Übung heißt "Gute Entwicklungszüge".
// Mit --nur-filtern wird keine Engine gestartet: Die vorhandene Datei wird nur mit diesem Ziel-Filter bereinigt.
// Die App rechnet das Ziel eines Zuges selbst aus dem Zug aus (js/eroeffnung.js); gespeichert werden Stellung, beste Züge und richtige Züge.
//
// Aufruf: node tools/baue_eroeffnung.mjs [--partien=70] [--anzahl=60] [--tiefe=14] [--nur-filtern]
import fs from "node:fs";
import path from "node:path";
import { Chess } from "../vendor/chess.js/chess.js";
import { starteEngine } from "./uci-node.mjs";
import { zielDesZuges } from "../js/eroeffnung.js";

const WURZEL = path.resolve(import.meta.dirname, "..");
const arg = (n, std) => Number((process.argv.find((a) => a.startsWith(`--${n}=`)) || `=${std}`).split("=")[1]);
const PARTIEN = arg("partien", 70);
const ANZAHL = arg("anzahl", 60);
const TIEFE = arg("tiefe", 14);
const HALBZUEGE = 10; // Stellungen vor dem 1. bis 10. Halbzug
const TOLERANZ = 40;
const MAX_RICHTIG = 6;
const MAX_BEWERTUNG = 120;

function startwert(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const zufall = startwert(20261130);
const kurz = (fen) => fen.split(" ").slice(0, 4).join(" "); // Stellung ohne Zugzähler

// Dient mindestens ein richtiger Zug einem der drei Ziele?
function hatZielzug(fen, richtig) {
  const c = new Chess(fen);
  const zuege = c.moves({ verbose: true });
  return richtig.some((u) => {
    const m = zuege.find((x) => x.from === u.slice(0, 2) && x.to === u.slice(2, 4));
    return m && zielDesZuges(m) !== null;
  });
}

const DATEI = path.join(WURZEL, "data/lektionen/eroeffnung.json");
function statistik(stellungen) {
  const ply = {};
  for (const k of stellungen) ply[k.ply] = (ply[k.ply] || 0) + 1;
  const linien = new Set(stellungen.map((k) => String(k.linie).split(" ").slice(0, 4).join(" ")));
  const ersteZuege = new Set(stellungen.map((k) => String(k.linie).split(" ")[0]));
  return `${stellungen.length} Stellungen; ${linien.size} verschiedene Eröffnungslinien (erste vier Halbzüge), erste Züge ${[...ersteZuege].join(", ")}; je Halbzug: ${JSON.stringify(ply)}`;
}

if (process.argv.includes("--nur-filtern")) {
  const alt = JSON.parse(fs.readFileSync(DATEI, "utf8"));
  const vorher = alt.stellungen.length;
  alt.stellungen = alt.stellungen.filter((k) => hatZielzug(k.fen, k.richtig)).map((k, i) => ({ ...k, id: `e${String(i + 1).padStart(2, "0")}` }));
  fs.writeFileSync(DATEI, JSON.stringify(alt).replace(/\},\{/g, "},\n{") + "\n");
  console.error(`${vorher - alt.stellungen.length} Stellungen ohne Zielzug entfernt. ${statistik(alt.stellungen)}`);
  process.exit(0);
}

const eng = starteEngine();
const kandidaten = new Map(); // kurze FEN -> { fen, linie (Zugfolge bis hier), ply }
for (let g = 0; g < PARTIEN; g++) {
  const chess = new Chess();
  const linie = [];
  for (let ply = 0; ply < HALBZUEGE; ply++) {
    const fen = chess.fen();
    if (!kandidaten.has(kurz(fen))) kandidaten.set(kurz(fen), { fen, linie: [...linie], ply });
    const lin = await eng.analysiere(fen, { tiefe: 10, multipv: 3 });
    if (!lin.length) break;
    const wahl = lin[Math.floor(zufall() * lin.length)];
    const z = chess.move({ from: wahl.zug.slice(0, 2), to: wahl.zug.slice(2, 4), promotion: wahl.zug[4] });
    linie.push(z.san);
  }
}
console.error(`${kandidaten.size} verschiedene Stellungen aus ${PARTIEN} Partien`);

// Neu rechnen, filtern
const geeignet = [];
for (const k of kandidaten.values()) {
  if (k.ply === 0) continue; // die Grundstellung ist keine Übung (zu viele gute Züge)
  const lin = await eng.analysiere(k.fen, { tiefe: TIEFE, multipv: 20 });
  if (lin.length < 3) continue;
  const beste = lin[0];
  if (Math.abs(beste.cp) > MAX_BEWERTUNG) continue;
  const richtig = lin.filter((x) => x.cp >= beste.cp - TOLERANZ).map((x) => x.zug);
  if (richtig.length < 1 || richtig.length > MAX_RICHTIG) continue;
  // Liste lückenlos? Der letzte Eintrag muss schlechter sein als die Toleranz, sonst fehlen eventuell richtige Züge.
  if (lin[lin.length - 1].cp >= beste.cp - TOLERANZ && lin.length === 20) continue;
  if (!hatZielzug(k.fen, richtig)) continue;
  geeignet.push({ ...k, beste: beste.zug, cp: beste.cp, richtig: richtig.sort() });
}
console.error(`${geeignet.length} geeignet (mindestens 1, höchstens ${MAX_RICHTIG} richtige Züge, ausgeglichen)`);

// Auswahl: gleichmäßig über die Halbzüge verteilt, möglichst verschiedene Eröffnungen (erste vier Halbzüge der Linie)
const mische = (l) => l.map((x) => [zufall(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const nachPly = new Map();
for (const k of mische(geeignet)) (nachPly.get(k.ply) || nachPly.set(k.ply, []).get(k.ply)).push(k);
const gewaehlt = [];
const eroeffnungen = new Map();
const plies = [...nachPly.keys()].sort((a, b) => a - b);
for (let runde = 0; gewaehlt.length < ANZAHL && runde < 200; runde++) {
  let neu = false;
  for (const ply of plies) {
    if (gewaehlt.length >= ANZAHL) break;
    const liste = nachPly.get(ply);
    // bevorzugt eine Stellung aus einer Eröffnung, die noch selten vorkommt
    liste.sort((a, b) => (eroeffnungen.get(a.linie.slice(0, 4).join(" ")) || 0) - (eroeffnungen.get(b.linie.slice(0, 4).join(" ")) || 0));
    const k = liste.shift();
    if (!k) continue;
    const e = k.linie.slice(0, 4).join(" ");
    eroeffnungen.set(e, (eroeffnungen.get(e) || 0) + 1);
    gewaehlt.push(k);
    neu = true;
  }
  if (!neu) break;
}
gewaehlt.sort((a, b) => a.ply - b.ply || (a.fen < b.fen ? -1 : 1));
await eng.schliessen();

const datei = {
  version: 1,
  quelle: "Stellungen aus Engine-Partien (Stockfish, abwechselnd zufällig einer der drei besten Züge), erzeugt mit tools/baue_eroeffnung.mjs",
  toleranz: TOLERANZ,
  stellungen: gewaehlt.map((k, i) => ({ id: `e${String(i + 1).padStart(2, "0")}`, fen: k.fen, ply: k.ply, linie: k.linie.join(" "), beste: k.beste, bewertung: k.cp, richtig: k.richtig })),
};
fs.writeFileSync(DATEI, JSON.stringify(datei).replace(/\},\{/g, "},\n{") + "\n");
console.error(`geschrieben: ${statistik(gewaehlt)}`);
