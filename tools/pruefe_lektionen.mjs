#!/usr/bin/env node
// Maschinelle Prüfung aller Lektionen in data/lektionen/ (Pflicht, läuft in tests/run-all.sh).
//
// Je Lektion: Aufbau (höchstens 5 Bildschirme, Reihenfolge, kurze Sätze, keine Emojis), und je Beispiel:
//   1. Stellung gültig, Zug legal (chess.js)
//   2. die Behauptung stimmt (Gabel, Fesselung, Matt in 1 usw. werden aus der Stellung berechnet)
//   3. die markierten Felder sind genau die betroffenen Figuren
//   4. Stockfish (vendor/stockfish, in Node): der gezeigte Zug ist höchstens 50 Centipawn schlechter als der beste;
//      bei einer Aufgabe sind genau die Züge als richtig eingetragen, die höchstens 50 Centipawn schlechter sind.
// Dazu: Ob eine Lektion eine Übung hat, folgt aus den Rätseln (mindestens 150 in den Bändern 400 bis 900).
//
// Aufruf: node tools/pruefe_lektionen.mjs [--ohne-engine] [--tiefe=14] [--ordner=data/lektionen] [--vorschlag]
//   --vorschlag: schreibt für jedes Beispiel die Züge, die die Engine als richtig ansieht (Hilfe beim Schreiben der Lektionen).
// Ausgang: 0 = alles bestanden, 1 = mindestens ein Fehler.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Chess } from "../vendor/chess.js/chess.js";
import { zielDesZuges } from "../js/eroeffnung.js";
import { pruefeAufbau, pruefeBeispieleOhneEngine, legaleZuege, mattZuege, behauptungsArten } from "./lektionen-lib.mjs";

const WURZEL = path.resolve(import.meta.dirname, "..");
export const TOLERANZ_CP = 50;
export const MIN_RAETSEL_FUER_UEBUNG = 150;
export const UEBUNGS_BAENDER = [400, 500, 600, 700, 800, 900];

export function ladeLektionen(ordner) {
  if (!fs.existsSync(ordner)) return { lektionen: [], index: null };
  const indexPfad = path.join(ordner, "index.json");
  const index = fs.existsSync(indexPfad) ? JSON.parse(fs.readFileSync(indexPfad, "utf8")) : null;
  const dateien = fs.readdirSync(ordner).filter((d) => d.endsWith(".json") && d !== "index.json").sort();
  const lektionen = [];
  for (const d of dateien) {
    const inhalt = JSON.parse(fs.readFileSync(path.join(ordner, d), "utf8"));
    if (inhalt && Array.isArray(inhalt.bildschirme)) lektionen.push({ datei: d, ...inhalt });
  }
  return { lektionen, index };
}

// Zahl der Rätsel je Thema in den leichten Bändern.
export function zaehleThemen(baender = UEBUNGS_BAENDER) {
  const zaehler = {};
  for (const b of baender) {
    const pfad = path.join(WURZEL, "data/puzzles", `band-${b}.json`);
    if (!fs.existsSync(pfad)) continue;
    for (const r of JSON.parse(fs.readFileSync(pfad, "utf8")).raetsel) for (const t of r[4]) zaehler[t] = (zaehler[t] || 0) + 1;
  }
  return zaehler;
}

function pruefeUebungsFlag(l, zaehler) {
  if (l.uebungsart) return []; // eigene Übung (Grundmatt, Entwicklung): nicht aus Themenrätseln abgeleitet
  const n = l.thema ? zaehler[l.thema] || 0 : 0;
  const soll = n >= MIN_RAETSEL_FUER_UEBUNG;
  if (l.uebung === soll) return [];
  return [`"uebung" ist ${l.uebung}, aber es gibt ${n} Rätsel zum Thema "${l.thema}" in den Bändern ${UEBUNGS_BAENDER[0]} bis ${UEBUNGS_BAENDER.at(-1)} (Mindestzahl ${MIN_RAETSEL_FUER_UEBUNG}): Soll ${soll}.`];
}

export function pruefeIndex(index, lektionen) {
  if (!index) return lektionen.length ? ["index.json fehlt."] : [];
  const fehler = [];
  const ids = new Set(lektionen.map((l) => l.id));
  const gelistet = new Set();
  for (const e of index.lektionen || []) {
    gelistet.add(e.id);
    const l = lektionen.find((x) => x.id === e.id);
    if (!l) fehler.push(`index.json nennt "${e.id}", aber es gibt keine Lektion mit dieser id.`);
    else if (l.datei !== e.datei || l.bereich !== e.bereich || l.titel !== e.titel || l.thema !== e.thema || l.uebung !== e.uebung || (l.uebungsart || null) !== (e.uebungsart || null)) fehler.push(`index.json passt nicht zur Lektion "${e.id}" (Datei, Bereich, Titel, Thema, Übung oder Übungsart).`);
  }
  for (const id of ids) if (!gelistet.has(id)) fehler.push(`Lektion "${id}" fehlt in index.json.`);
  if (ids.size !== lektionen.length) fehler.push("Zwei Lektionen haben dieselbe id.");
  return fehler;
}

// Engine-Prüfung eines Beispiels. eng = Objekt aus tools/uci-node.mjs. Gibt Fehlertexte und die Züge nahe am besten zurück.
export async function pruefeMitEngine(eng, ex, { tiefe = 14 } = {}) {
  const legale = legaleZuege(ex.fen);
  const multipv = Math.min(legale.length, 40);
  const linien = await eng.analysiere(ex.fen, { tiefe, multipv });
  const fehler = [];
  if (!linien.length) return { fehler: ["Die Engine hat keine Bewertung geliefert."], gut: [] };
  const beste = linien[0].cp;
  const gut = linien.filter((x) => x.cp >= beste - TOLERANZ_CP).map((x) => x.zug).sort();
  const meine = linien.find((x) => x.zug === ex.zug);
  if (!meine) fehler.push(`Die Engine zählt ${ex.zug} nicht zu den besten ${multipv} Zügen.`);
  else if (beste - meine.cp > TOLERANZ_CP) fehler.push(`Der Zug ${ex.zug} ist ${beste - meine.cp} Centipawn schlechter als der beste (${linien[0].zug}, erlaubt ${TOLERANZ_CP}).`);
  const arten = ex.behauptung ? behauptungsArten(ex) : [];
  if (ex.mattIn !== undefined) {
    // Länge des schnellsten Matts und die Liste der richtigen Züge prüft pruefeMattSchnell.
  } else if (Array.isArray(ex.richtig) && arten.includes("matt_in_1")) {
    // Bei Matt in 1 zählt jeder Zug, der sofort Matt setzt, als richtig. Die Engine kann das nicht unterscheiden: Sie bewertet jeden Zug, der
    // ein erzwungenes Matt behält, gleich (Matt zählt 1000). Die Liste wird deshalb aus den Regeln geprüft, der gezeigte Zug aber weiter mit der Engine.
    const soll = mattZuege(ex.fen).join(" ");
    if ([...ex.richtig].sort().join(" ") !== soll) fehler.push(`Die Liste "richtig" (${[...ex.richtig].sort().join(" ")}) stimmt nicht mit den Zügen überein, die Matt setzen (${soll}).`);
  } else if (Array.isArray(ex.richtig) && arten.includes("ziel")) {
    // Aufgabe zu einem Eröffnungsziel ("Besetze die Mitte"): richtig sind die Züge, die höchstens 50 Centipawn schlechter sind als der beste UND
    // dem Ziel der Aufgabe dienen (js/eroeffnung.js). In ruhigen Eröffnungsstellungen sind viele Züge ähnlich gut; sie sollen hier nicht zählen.
    const chess = new Chess(ex.fen);
    const zuege = chess.moves({ verbose: true });
    const zielAufgabe = (Array.isArray(ex.behauptung) ? ex.behauptung : [ex.behauptung]).find((x) => x.art === "ziel").ziel;
    const soll = gut.filter((u) => {
      const m = zuege.find((x) => x.from === u.slice(0, 2) && x.to === u.slice(2, 4));
      return m && zielDesZuges(m) === zielAufgabe;
    });
    if (linien.length === multipv && legale.length > multipv && linien[linien.length - 1].cp >= beste - TOLERANZ_CP) fehler.push("Zu viele gleich gute Züge, um die Liste der richtigen Züge zu prüfen.");
    else if ([...ex.richtig].sort().join(" ") !== soll.join(" ")) fehler.push(`Die Liste "richtig" (${[...ex.richtig].sort().join(" ")}) stimmt nicht mit den guten Zügen für das Ziel "${zielAufgabe}" überein (${soll.join(" ")}).`);
    if (!ex.richtig.includes(ex.zug)) fehler.push('Der gezeigte Zug steht nicht in "richtig".');
  } else if (Array.isArray(ex.richtig)) {
    const lueckenhaft = linien.length === multipv && legale.length > multipv && linien[linien.length - 1].cp >= beste - TOLERANZ_CP;
    if (lueckenhaft) fehler.push("Zu viele gleich gute Züge, um die Liste der richtigen Züge zu prüfen.");
    else if ([...ex.richtig].sort().join(" ") !== gut.join(" ")) fehler.push(`Die Liste "richtig" (${[...ex.richtig].sort().join(" ")}) stimmt nicht mit den guten Zügen der Engine überein (${gut.join(" ")}).`);
    if (!ex.richtig.includes(ex.zug)) fehler.push('Der gezeigte Zug steht nicht in "richtig".');
  }
  return { fehler, gut, beste: linien[0] };
}

// Schnellstes Matt (Endspiel-Methoden-Lektionen): Die Engine liefert für jeden legalen Zug eine Bewertung; Züge mit Matt zählen nach der Länge des Matts.
// Der gewünschte Zug muss zu den Zügen gehören, die das Matt am schnellsten erzwingen, und das sind höchstens zwei. `mattIn` und `richtig` müssen genau
// dazu passen. Ein Zug in ein Patt hat kein Matt und fällt dadurch von selbst heraus.
export async function pruefeMattSchnell(eng, ex, { tiefe } = {}) {
  const legale = legaleZuege(ex.fen);
  // Matt in N braucht eine Suchtiefe von deutlich mehr als 2N Halbzügen; bei zu kleiner Tiefe meldet die Engine ein längeres Matt. Darum wird mit zwei Tiefen
  // gerechnet, und beide müssen dasselbe ergeben (Länge und schnellste Züge).
  const t1 = tiefe || Math.max(26, 2 * (ex.mattIn || 1) + 6);
  const rechne = async (t) => {
    // Alle legalen Züge (MultiPV): Mit weniger Linien meldet die Engine oft ein zu langes Matt (gemessen), nur die volle Liste ist verlässlich.
    const linien = await eng.analysiere(ex.fen, { tiefe: t, multipv: legale.length });
    const matte = linien.filter((x) => x.score && x.score.type === "mate" && x.score.value > 0);
    if (!matte.length) return null;
    const n = Math.min(...matte.map((x) => x.score.value));
    return { n, schnell: matte.filter((x) => x.score.value === n).map((x) => x.zug).sort() };
  };
  const a = await rechne(t1);
  if (!a) return { fehler: [`Die Engine findet bei Tiefe ${t1} kein erzwungenes Matt.`], schnell: [] };
  const b = await rechne(t1 + 4);
  const fehler = [];
  if (!b || b.n !== a.n || b.schnell.join(" ") !== a.schnell.join(" ")) return { fehler: [`Das Ergebnis hängt von der Suchtiefe ab (Tiefe ${t1}: Matt in ${a.n}, ${a.schnell.join(" ")}; Tiefe ${t1 + 4}: ${b ? `Matt in ${b.n}, ${b.schnell.join(" ")}` : "kein Matt"}).`], schnell: a.schnell, n: a.n };
  const { n, schnell } = a;
  if (ex.mattIn !== n) fehler.push(`Das schnellste Matt ist Matt in ${n}, eingetragen ist "mattIn": ${ex.mattIn}.`);
  if (schnell.length > 2) fehler.push(`${schnell.length} Züge erzwingen das Matt in ${n} (${schnell.join(" ")}); erlaubt sind höchstens zwei.`);
  if (!schnell.includes(ex.zug)) fehler.push(`Der Zug ${ex.zug} gehört nicht zu den schnellsten Mattzügen (${schnell.join(" ")}).`);
  if (Array.isArray(ex.richtig) && [...ex.richtig].sort().join(" ") !== schnell.join(" ")) fehler.push(`Die Liste "richtig" (${[...ex.richtig].sort().join(" ")}) stimmt nicht mit den schnellsten Mattzügen überein (${schnell.join(" ")}).`);
  return { fehler, schnell, n };
}

// Prüft alles. Gibt { lektionen, beispiele, bestanden, durchgefallen, berichte } zurück.
export async function pruefeAlles({ ordner = path.join(WURZEL, "data/lektionen"), mitEngine = true, tiefe = 14, vorschlag = false, log = () => {} } = {}) {
  const { lektionen, index } = ladeLektionen(ordner);
  const zaehler = zaehleThemen();
  const berichte = [];
  let beispiele = 0;
  let durchgefallen = 0;
  for (const f of pruefeIndex(index, lektionen)) berichte.push({ lektion: "(index.json)", fehler: [f] });
  // Erst alles ohne Engine prüfen und die Beispiele sammeln, die die Engine brauchen; dann mit mehreren Engines gleichzeitig (höchstens 4, je ein Prozess).
  const aufgaben = [];
  const ergebnisse = []; // in der Reihenfolge der Beispiele
  for (const l of lektionen) {
    const fehlerLektion = [...pruefeAufbau(l), ...pruefeUebungsFlag(l, zaehler)];
    if (fehlerLektion.length) berichte.push({ lektion: l.id, fehler: fehlerLektion });
    if (fehlerLektion.some((t) => /fen|Stellung/.test(t))) continue; // ungültige Stellung: Beispiele nicht weiter prüfen
    for (const { index: i, fehler } of pruefeBeispieleOhneEngine(l)) {
      beispiele += 1;
      const eintrag = { lektion: l.id, beispiel: i, ex: l.beispiele[i], fehler: [...fehler], hinweis: "" };
      ergebnisse.push(eintrag);
      if (mitEngine && eintrag.fehler.length === 0) aufgaben.push(eintrag);
    }
  }
  if (aufgaben.length) {
    const { starteEngine } = await import("./uci-node.mjs");
    const anzahl = Math.max(1, Math.min(4, os.cpus().length, aufgaben.length));
    const engines = Array.from({ length: anzahl }, () => starteEngine());
    let naechste = 0;
    try {
      await Promise.all(
        engines.map(async (eng) => {
          for (;;) {
            const eintrag = aufgaben[naechste++];
            if (!eintrag) return;
            const r = await pruefeMitEngine(eng, eintrag.ex, { tiefe });
            eintrag.fehler.push(...r.fehler);
            if (eintrag.ex.mattIn !== undefined) eintrag.fehler.push(...(await pruefeMattSchnell(eng, eintrag.ex)).fehler);
            if (vorschlag) eintrag.hinweis = `  ${eintrag.lektion} Beispiel ${eintrag.beispiel}: gute Züge laut Engine: ${r.gut.join(" ")} (bester ${r.beste && r.beste.zug}, Bewertung ${r.beste && r.beste.cp})`;
          }
        }),
      );
    } finally {
      await Promise.all(engines.map((e) => e.schliessen()));
    }
  }
  for (const e of ergebnisse) {
    if (e.hinweis) log(e.hinweis);
    if (e.fehler.length) {
      durchgefallen += 1;
      berichte.push({ lektion: e.lektion, beispiel: e.beispiel, fehler: e.fehler });
    }
  }
  return { lektionen: lektionen.length, beispiele, bestanden: beispiele - durchgefallen, durchgefallen, berichte, mitEngine: !!mitEngine };
}

async function main() {
  const args = process.argv.slice(2);
  const wert = (n) => (args.find((a) => a.startsWith(`--${n}=`)) || "").split("=")[1];
  const ordner = wert("ordner") ? path.resolve(wert("ordner")) : path.join(WURZEL, "data/lektionen");
  const erg = await pruefeAlles({ ordner, mitEngine: !args.includes("--ohne-engine"), tiefe: Number(wert("tiefe")) || 14, vorschlag: args.includes("--vorschlag"), log: console.log });
  for (const b of erg.berichte) for (const f of b.fehler) console.log(`FEHLER ${b.lektion}${b.beispiel !== undefined ? ` Beispiel ${b.beispiel}` : ""}: ${f}`);
  console.log(`Lektionen: ${erg.lektionen}, Beispiele: ${erg.beispiele}, bestanden: ${erg.bestanden}, durchgefallen: ${erg.durchgefallen}${erg.mitEngine ? "" : " (ohne Engine)"}`);
  process.exit(erg.berichte.length ? 1 : 0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) main();
