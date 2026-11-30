#!/usr/bin/env node
// Erzeugt die Stellungen für die Übung "Gute Entwicklungszüge" (data/lektionen/eroeffnung.json) mit Stockfish.
//
// Verfahren: Viele kurze Partien aus der Grundstellung, in denen abwechselnd Weiß und Schwarz eine der drei besten Züge der Engine wählt
// (zufällig, fester Startwert). So entstehen verschiedene, vernünftige Eröffnungen. Jede Stellung aus den ersten 10 Halbzügen ist ein Kandidat.
// Für die gewählten Stellungen wird neu gerechnet (größere Tiefe). Bewertung eines Zuges (Regel seit Pull Request 15):
//   richtig  = höchstens die Toleranz (40 Centipawn) schlechter als der beste Zug UND der Zug dient einem der drei Ziele (Mitte, Entwicklung,
//              Rochade; js/eroeffnung.js). Randbauernzüge und Damenzüge dienen nie einem Ziel und sind deshalb nie "richtig".
//   spielbar = höchstens die Toleranz schlechter, aber ohne Ziel: Die App sagt dazu "spielbar, dient aber keinem der drei Ziele".
// Jede Stellung braucht mindestens einen richtigen Zug, möglichst zwei verschiedene. Gibt es bei 40 Centipawn weniger als zwei, wird die Toleranz
// für diese Stellung auf 60 erhöht, sofern das einen zweiten richtigen Zug bringt (oder überhaupt den ersten). Die Toleranz steht je Stellung in der Datei.
// Es bleiben Stellungen mit mindestens einem und höchstens 6 richtigen Zügen und ausgeglichener Bewertung (höchstens 120 Centipawn).
// Mit --neu-bewerten werden keine Stellungen erzeugt: Die vorhandenen Stellungen werden mit der Engine neu bewertet (gleiche Tiefe wie beim Bauen).
// Die App rechnet das Ziel eines Zuges selbst aus dem Zug aus (js/eroeffnung.js); gespeichert werden Stellung, beste Züge, richtige und spielbare Züge.
//
// Aufruf: node tools/baue_eroeffnung.mjs [--partien=70] [--anzahl=60] [--tiefe=14] [--neu-bewerten]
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
const TOLERANZ_MAX = 60;
const LISTE = 20; // so viele Züge je Stellung bewertet die Engine (MultiPV); die Liste muss lückenlos sein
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

// Bewertet eine Stellung mit der Engine nach der Regel oben. Gibt { beste, cp, toleranz, richtig, spielbar } zurück oder null, wenn die Stellung nicht taugt.
// richtig und spielbar stehen in der Reihenfolge der Engine (der beste zuerst).
async function bewerte(eng, fen, tiefe) {
  const lin = await eng.analysiere(fen, { tiefe, multipv: LISTE });
  if (lin.length < 3) return null;
  const beste = lin[0];
  const zuege = new Chess(fen).moves({ verbose: true });
  const hatZiel = (u) => {
    const m = zuege.find((x) => x.from === u.slice(0, 2) && x.to === u.slice(2, 4));
    return !!m && zielDesZuges(m) !== null;
  };
  const stufe = (tol) => {
    // Lückenlos? Der letzte Eintrag muss schlechter sein als die Toleranz, sonst fehlen eventuell gute Züge.
    if (lin.length === LISTE && lin[lin.length - 1].cp >= beste.cp - tol) return null;
    const gute = lin.filter((x) => x.cp >= beste.cp - tol).map((x) => x.zug);
    return { toleranz: tol, richtig: gute.filter(hatZiel), spielbar: gute.filter((u) => !hatZiel(u)) };
  };
  const a = stufe(TOLERANZ);
  const b = stufe(TOLERANZ_MAX);
  const ok = (x, min) => x && x.richtig.length >= min && x.richtig.length <= MAX_RICHTIG;
  const wahl = ok(a, 2) ? a : ok(b, 2) ? b : ok(a, 1) ? a : ok(b, 1) ? b : null;
  if (!wahl) return null;
  return { beste: beste.zug, cp: beste.cp, ...wahl };
}

const DATEI = path.join(WURZEL, "data/lektionen/eroeffnung.json");
function statistik(stellungen) {
  const ply = {};
  for (const k of stellungen) ply[k.ply] = (ply[k.ply] || 0) + 1;
  const linien = new Set(stellungen.map((k) => String(k.linie).split(" ").slice(0, 4).join(" ")));
  const ersteZuege = new Set(stellungen.map((k) => String(k.linie).split(" ")[0]));
  return `${stellungen.length} Stellungen; ${linien.size} verschiedene Eröffnungslinien (erste vier Halbzüge), erste Züge ${[...ersteZuege].join(", ")}; je Halbzug: ${JSON.stringify(ply)}`;
}

if (process.argv.includes("--neu-bewerten")) {
  const alt = JSON.parse(fs.readFileSync(DATEI, "utf8"));
  const eng2 = starteEngine();
  const bericht = { stellungen: alt.stellungen.length, entfernt: [], richtigVorher: 0, richtigNachher: 0, spielbar: 0, geaendert: 0, ohneAenderung: 0, zweiOderMehr: 0, toleranz60: 0, abweichungVomAlten: [] };
  const neu = [];
  for (const k of alt.stellungen) {
    const b = await bewerte(eng2, k.fen, TIEFE);
    bericht.richtigVorher += k.richtig.length;
    if (!b) {
      bericht.entfernt.push(k.id);
      continue;
    }
    // Kontrolle: Stimmen die alten richtigen Züge (40 Centipawn, ohne Zielfilter) mit der neuen Bewertung überein? Alle neuen Züge müssen im alten Satz stehen
    // oder (bei 60) knapp daneben liegen; Abweichungen werden gemeldet, damit sie auffallen.
    const alleNeu = new Set([...b.richtig, ...b.spielbar]);
    const fehlt = k.richtig.filter((u) => !alleNeu.has(u));
    if (b.toleranz === TOLERANZ && (fehlt.length || [...alleNeu].some((u) => !k.richtig.includes(u)))) bericht.abweichungVomAlten.push({ id: k.id, alt: k.richtig.join(" "), neu: [...alleNeu].join(" ") });
    const gleich = JSON.stringify(k.richtig.slice().sort()) === JSON.stringify(b.richtig.slice().sort()) && b.toleranz === TOLERANZ;
    if (gleich) bericht.ohneAenderung += 1;
    else bericht.geaendert += 1;
    bericht.richtigNachher += b.richtig.length;
    bericht.spielbar += b.spielbar.length;
    if (b.richtig.length >= 2) bericht.zweiOderMehr += 1;
    if (b.toleranz === TOLERANZ_MAX) bericht.toleranz60 += 1;
    neu.push({ id: k.id, fen: k.fen, ply: k.ply, linie: k.linie, beste: b.beste, bewertung: b.cp, toleranz: b.toleranz, richtig: b.richtig, spielbar: b.spielbar });
  }
  await eng2.schliessen();
  const datei2 = { ...alt, version: 2, toleranz: TOLERANZ, toleranzMax: TOLERANZ_MAX, stellungen: neu.map((k, i) => ({ ...k, id: `e${String(i + 1).padStart(2, "0")}` })) };
  fs.writeFileSync(DATEI, JSON.stringify(datei2).replace(/\},\{/g, "},\n{") + "\n");
  console.error(JSON.stringify(bericht, null, 1));
  console.error(statistik(neu));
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
  const b = await bewerte(eng, k.fen, TIEFE);
  if (!b || Math.abs(b.cp) > MAX_BEWERTUNG) continue;
  geeignet.push({ ...k, ...b });
}
console.error(`${geeignet.length} geeignet (mindestens 1, höchstens ${MAX_RICHTIG} richtige Züge mit Ziel, ausgeglichen)`);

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
  version: 2,
  quelle: "Stellungen aus Engine-Partien (Stockfish, abwechselnd zufällig einer der drei besten Züge), erzeugt mit tools/baue_eroeffnung.mjs",
  toleranz: TOLERANZ,
  toleranzMax: TOLERANZ_MAX,
  stellungen: gewaehlt.map((k, i) => ({ id: `e${String(i + 1).padStart(2, "0")}`, fen: k.fen, ply: k.ply, linie: k.linie.join(" "), beste: k.beste, bewertung: k.cp, toleranz: k.toleranz, richtig: k.richtig, spielbar: k.spielbar })),
};
fs.writeFileSync(DATEI, JSON.stringify(datei).replace(/\},\{/g, "},\n{") + "\n");
console.error(`geschrieben: ${statistik(gewaehlt)}`);
