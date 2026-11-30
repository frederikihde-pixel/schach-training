#!/usr/bin/env node
// Prüft die Datei der Übung "Gute Entwicklungszüge" (data/lektionen/eroeffnung.json) mit der Engine, für ALLE Stellungen:
//  - jeder richtige Zug ist legal, hat ein Ziel (Mitte, Entwicklung, Rochade; js/eroeffnung.js) und liegt innerhalb der Toleranz der Stellung
//    (höchstens 40, bei Bedarf 60 Centipawn schlechter als der beste Zug);
//  - jeder spielbare Zug liegt innerhalb der Toleranz, hat aber kein Ziel;
//  - die Listen sind vollständig: Jeder andere Zug innerhalb der Toleranz fehlt nicht (sonst bekäme ein guter Zug die Rückmeldung "nicht gut");
//  - der beste Zug der Engine stimmt mit dem gespeicherten überein.
// Gleiche Einstellungen wie tools/baue_eroeffnung.mjs (Tiefe 14, 20 Linien), also reproduzierbar. Aufruf: node tools/pruefe_eroeffnung.mjs [--tiefe=14]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Chess } from "../vendor/chess.js/chess.js";
import { starteEngine } from "./uci-node.mjs";
import { zielDesZuges } from "../js/eroeffnung.js";

const DATEI = path.resolve(import.meta.dirname, "../data/lektionen/eroeffnung.json");
const TIEFE = Number((process.argv.find((a) => a.startsWith("--tiefe=")) || "=14").split("=")[1]);
const LISTE = 20;

export async function pruefeAlle(stellungen, { tiefe = TIEFE } = {}) {
  const fehler = [];
  const anzahl = Math.max(1, Math.min(4, os.cpus().length, stellungen.length));
  const engines = Array.from({ length: anzahl }, () => starteEngine());
  let naechste = 0;
  const arbeiter = async (eng) => {
    for (;;) {
      const k = stellungen[naechste++];
      if (!k) return;
      const zuege = new Chess(k.fen).moves({ verbose: true });
      const m = (u) => zuege.find((x) => x.from === u.slice(0, 2) && x.to === u.slice(2, 4));
      const lin = await eng.analysiere(k.fen, { tiefe, multipv: LISTE });
      const beste = lin[0];
      const cp = (u) => (lin.find((x) => x.zug === u) || {}).cp;
      const grenze = beste.cp - k.toleranz;
      if (beste.zug !== k.beste) fehler.push(`${k.id}: bester Zug ${beste.zug}, gespeichert ${k.beste}`);
      if (lin.length === LISTE && lin[lin.length - 1].cp >= grenze) fehler.push(`${k.id}: Liste nicht lückenlos (die Toleranz ${k.toleranz} reicht über 20 Züge hinaus)`);
      for (const u of k.richtig) {
        if (!m(u)) fehler.push(`${k.id}: richtiger Zug ${u} ist nicht legal`);
        else if (zielDesZuges(m(u)) === null) fehler.push(`${k.id}: richtiger Zug ${u} dient keinem Ziel`);
        else if (cp(u) === undefined || cp(u) < grenze) fehler.push(`${k.id}: richtiger Zug ${u} liegt außerhalb der Toleranz ${k.toleranz} (${cp(u)} gegen ${beste.cp})`);
      }
      for (const u of k.spielbar) {
        if (!m(u)) fehler.push(`${k.id}: spielbarer Zug ${u} ist nicht legal`);
        else if (zielDesZuges(m(u)) !== null) fehler.push(`${k.id}: spielbarer Zug ${u} hat ein Ziel und gehört zu "richtig"`);
        else if (cp(u) === undefined || cp(u) < grenze) fehler.push(`${k.id}: spielbarer Zug ${u} liegt außerhalb der Toleranz`);
      }
      const bekannt = new Set([...k.richtig, ...k.spielbar]);
      for (const x of lin) if (x.cp >= grenze && !bekannt.has(x.zug)) fehler.push(`${k.id}: guter Zug ${x.zug} fehlt in richtig und spielbar`);
    }
  };
  try {
    await Promise.all(engines.map(arbeiter));
  } finally {
    await Promise.all(engines.map((e) => e.schliessen()));
  }
  return fehler;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const d = JSON.parse(fs.readFileSync(DATEI, "utf8"));
  const fehler = await pruefeAlle(d.stellungen);
  for (const f of fehler) console.log(`FEHLER  ${f}`);
  console.log(`Entwicklungszüge: ${d.stellungen.length} Stellungen, ${fehler.length ? fehler.length + " Fehler" : "alle bestanden"}`);
  process.exit(fehler.length ? 1 : 0);
}
