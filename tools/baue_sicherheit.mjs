#!/usr/bin/env node
// Wählt Stellungen für den Sicherheits-Check aus den leichten Rätselbändern (Lichess, CC0) und schreibt data/lektionen/sicherheit.json.
// Stellung = Rätsel nach dem ersten Zug (dem Zug des Gegners): Der Spieler ist am Zug, der Gegner hat gerade gezogen.
// Gespeichert werden nur Stellung, Id und Schwierigkeit; die Antworten werden in der App aus der Stellung berechnet (js/sicherheit.js).
// Feste Startzahl: gleiche Eingabe, gleiche Datei.
// Aufruf: node tools/baue_sicherheit.mjs [--je-stufe=32]
import fs from "node:fs";
import path from "node:path";
import { Chess } from "../vendor/chess.js/chess.js";
import { figurenInGefahr, aufgabeB, schwierigkeit } from "../js/sicherheit.js";

const WURZEL = path.resolve(import.meta.dirname, "..");
const jeStufe = Number((process.argv.find((a) => a.startsWith("--je-stufe=")) || "=32").split("=")[1]);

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
const zufall = startwert(20261129);

const kandidaten = { 1: [], 2: [], 3: [] };
for (const band of [400, 500, 600, 700, 800, 900]) {
  const roh = JSON.parse(fs.readFileSync(path.join(WURZEL, "data/puzzles", `band-${band}.json`), "utf8")).raetsel;
  for (const [id, fen, zuege, rating] of roh) {
    let c;
    try {
      c = new Chess(fen);
      const z = zuege.split(" ")[0];
      c.move({ from: z.slice(0, 2), to: z.slice(2, 4), promotion: z[4] });
    } catch (e) {
      continue;
    }
    const stellung = c.fen();
    const figuren = stellung.split(" ")[0].replace(/[^a-zA-Z]/g, "").length;
    if (figuren > 26) continue;
    const gefahr = figurenInGefahr(stellung);
    if (!gefahr || gefahr.length > 3) continue;
    const b = aufgabeB(stellung, { zufall: () => 0.5 });
    // Aufgabe A ohne Gefahr nur, wenn trotzdem eine Figur angegriffen und gut gedeckt ist (sonst wäre "keine" zu leicht zu raten).
    if (!gefahr.length) {
      const spieler = c.turn();
      const angegriffen = c.board().flat().some((f) => f && f.color === spieler && f.type !== "k" && f.type !== "p" && c.attackers(f.square, spieler === "w" ? "b" : "w").length > 0);
      if (!angegriffen) continue;
    }
    kandidaten[schwierigkeit(stellung, rating)].push({ id, fen: stellung, schwierigkeit: schwierigkeit(stellung, rating), gefahr: gefahr.length, b: !!b });
  }
}

const mische = (l) => l.map((x) => [zufall(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const gewaehlt = [];
for (const stufe of [1, 2, 3]) {
  const alle = mische(kandidaten[stufe]);
  // Etwa 70 Prozent mit Gefahr, 30 Prozent ohne; mindestens die Hälfte der Stellungen taugt auch für Aufgabe B.
  const mit = alle.filter((x) => x.gefahr > 0);
  const ohne = alle.filter((x) => x.gefahr === 0);
  const nOhne = Math.min(ohne.length, Math.round(jeStufe * 0.3));
  const nMit = jeStufe - nOhne;
  const auswahl = [...mit.filter((x) => x.b).slice(0, Math.ceil(nMit * 0.7)), ...mit.filter((x) => !x.b).slice(0, nMit)].slice(0, nMit);
  const rest = mit.filter((x) => !auswahl.includes(x));
  while (auswahl.length < nMit && rest.length) auswahl.push(rest.shift());
  gewaehlt.push(...auswahl, ...ohne.slice(0, nOhne));
  console.error(`Stufe ${stufe}: ${alle.length} Kandidaten (${mit.length} mit Gefahr, ${ohne.length} ohne), gewählt ${auswahl.length + nOhne}`);
}
gewaehlt.sort((a, b) => a.schwierigkeit - b.schwierigkeit || (a.id < b.id ? -1 : 1));
const datei = {
  version: 1,
  quelle: "Lichess-Rätsel (CC0), Stellung nach dem ersten Zug; erzeugt mit tools/baue_sicherheit.mjs",
  stellungen: gewaehlt.map(({ id, fen, schwierigkeit: s, gefahr, b }) => ({ id, fen, schwierigkeit: s, gefahr, b })),
};
fs.writeFileSync(path.join(WURZEL, "data/lektionen/sicherheit.json"), JSON.stringify(datei, null, 0).replace(/\},\{/g, "},\n{") + "\n");
console.error(`${gewaehlt.length} Stellungen geschrieben (${gewaehlt.filter((x) => x.b).length} mit Aufgabe B, ${gewaehlt.filter((x) => x.gefahr === 0).length} ohne Gefahr).`);
