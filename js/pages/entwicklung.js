// Übung "Gute Entwicklungszüge": zehn Stellungen aus den ersten 10 Halbzügen (data/lektionen/eroeffnung.json, mit tools/baue_eroeffnung.mjs
// und Stockfish erzeugt). Richtig ist ein Zug nur, wenn er höchstens die Toleranz (40, bei Bedarf 60 Centipawn) schlechter ist als der beste UND einem der
// drei Ziele dient (Mitte, Entwicklung, Rochade); das Ziel wird aus dem Zug berechnet (js/eroeffnung.js). Es gibt drei Rückmeldungen:
//   richtig   (Ziel und gut):          "Richtig. <Zielsatz>", der eigene Zug als grüner Pfeil
//   spielbar  (gut, aber ohne Ziel):   "Nicht ganz. Der Zug ist spielbar, dient aber keinem der drei Ziele. Gut wäre zum Beispiel: ...", eigener Zug gelb, guter Zug grün
//   nicht gut (schlechter als die Toleranz): "Nicht ganz. Gut wäre zum Beispiel: ...", eigener Zug rot, guter Zug grün
// "Richtig." steht nie zusammen mit "dient keinem der drei Ziele": Die App prüft das Ziel selbst, auch wenn die Datei (alter Zwischenspeicher) es anders sagt.
import { Chess } from "../../vendor/chess.js/chess.js";
import { Chessground } from "../../vendor/chessground/chessground.min.js";
import { store } from "../storage.js";
import { registriereUebung, uebungStand } from "../lernen.js";
import { keepBoundsFresh, toColor, computeDests } from "../ui/board-util.js";
import { zielDesZuges, zielSatz, zielName } from "../eroeffnung.js";
import { sanDeutsch } from "../analyse.js";

const $ = (id) => document.getElementById(id);
const ANZAHL = 10;

let daten = null;
let aufgaben = [];
let nr = 0;
let richtige = 0;
let cg = null;
let spiel = null;
let aktuell = null;
let beantwortet = false;

function ladeStellungen() {
  daten ||= fetch("data/lektionen/eroeffnung.json")
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .then((j) => j.stellungen)
    .catch((e) => {
      daten = null;
      throw e;
    });
  return daten;
}

function zeige(view) {
  for (const id of ["en-start", "en-lauf", "en-ende"]) $(id).hidden = id !== view;
}

function zuletztText() {
  const { von, richtig } = uebungStand(store.get(), "entwicklung");
  return von ? `Zuletzt: ${richtig} von ${von} richtig.` : "Noch keine Entwicklungszüge geübt.";
}

export function onShowEntwicklung() {
  if (aufgaben.length && nr < aufgaben.length) return;
  $("en-zuletzt").textContent = zuletztText();
  $("en-meldung").textContent = "";
  zeige("en-start");
}

// Zehn Stellungen: nicht die der letzten zehn Antworten, wenn genug andere da sind; aufsteigend nach Halbzug (die frühen sind leichter).
export function waehleAufgaben(stellungen, { kuerzlich = [], anzahl = ANZAHL, zufall = Math.random } = {}) {
  const mische = (l) => l.map((x) => [zufall(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const neu = stellungen.filter((s) => !kuerzlich.includes(s.id));
  const pool = neu.length >= anzahl ? neu : stellungen;
  return mische(pool).slice(0, anzahl).sort((a, b) => a.ply - b.ply);
}

async function startDurchgang() {
  $("en-meldung").textContent = "";
  let stellungen;
  try {
    stellungen = await ladeStellungen();
  } catch (e) {
    $("en-meldung").textContent = "Die Stellungen konnten nicht geladen werden. Prüfe die Verbindung und versuche es noch einmal.";
    return;
  }
  const kuerzlich = (store.get().lernen.uebungen.entwicklung || []).map((x) => x.id).filter(Boolean);
  aufgaben = waehleAufgaben(stellungen, { kuerzlich });
  nr = 0;
  richtige = 0;
  zeigeAufgabe();
}

function baueBrett(fen, farbe, interaktiv) {
  if (cg) {
    cg.destroy();
    cg = null;
    $("en-board").className = "board";
    $("en-board").innerHTML = "";
  }
  spiel = new Chess(fen);
  cg = Chessground($("en-board"), {
    fen,
    orientation: farbe,
    turnColor: farbe,
    coordinates: true,
    disableContextMenu: true,
    blockTouchScroll: interaktiv,
    viewOnly: !interaktiv,
    highlight: { lastMove: true, check: true },
    animation: { enabled: true, duration: 200 },
    movable: { free: false, color: interaktiv ? farbe : undefined, dests: interaktiv ? computeDests(spiel) : new Map(), showDests: true, events: { after: nachZug } },
    draggable: { enabled: interaktiv, showGhost: true },
    selectable: { enabled: interaktiv },
    premovable: { enabled: false },
    drawable: { enabled: false, visible: true },
  });
  keepBoundsFresh($("en-board"), () => cg);
}

function zeigeAufgabe() {
  aktuell = aufgaben[nr];
  beantwortet = false;
  const chess = new Chess(aktuell.fen);
  zeige("en-lauf");
  $("en-fortschritt").textContent = `Aufgabe ${nr + 1} von ${aufgaben.length}`;
  $("en-seite").textContent = `Du bist am Zug: ${chess.turn() === "w" ? "Weiß" : "Schwarz"}.`;
  $("en-frage").hidden = false;
  $("en-rueckmeldung").hidden = true;
  $("en-rueckmeldung").textContent = "";
  $("en-weiter").hidden = true;
  baueBrett(aktuell.fen, toColor(chess.turn()), true);
  // Für die Tests: welche Stellung gerade gezeigt wird.
  $("en-board").dataset.id = aktuell.id;
  $("en-board").dataset.fen = aktuell.fen;
}

// Die Rückmeldung zu einem Zug: { fall: "richtig" | "spielbar" | "schlecht", text, eigenerPfeil, beispiel } (rein aus Stellung und Zug berechnet).
// aufgabe: { fen, richtig, spielbar?, beste }; legal: der gezogene Zug als verbose-Zug; zuege: alle legalen Züge der Stellung.
export function rueckmeldung(aufgabe, legal, zuege) {
  const uci = legal.from + legal.to + (legal.promotion ? "q" : "");
  const hatZiel = zielDesZuges(legal) !== null;
  const gut = aufgabe.richtig.includes(uci) || (aufgabe.spielbar || []).includes(uci); // engine-gut (innerhalb der Toleranz)
  const fall = hatZiel && aufgabe.richtig.includes(uci) ? "richtig" : gut && !hatZiel ? "spielbar" : "schlecht";
  // Der Beispielzug kommt aus den richtigen Zügen (die haben ein Ziel); der erste ist der beste.
  const finde = (u) => zuege.find((m) => m.from === u.slice(0, 2) && m.to === u.slice(2, 4));
  const beispielZug = aufgabe.richtig.map(finde).find((m) => m && zielDesZuges(m) !== null) || finde(aufgabe.beste);
  const beispiel = beispielZug ? `${sanDeutsch(beispielZug.san)} (${zielName(beispielZug) || "Entwicklung"})` : "";
  const gutWaere = beispiel ? ` Gut wäre zum Beispiel: ${beispiel}.` : "";
  const text =
    fall === "richtig"
      ? `Richtig. ${zielSatz(legal)}`
      : fall === "spielbar"
        ? `Nicht ganz. Der Zug ist spielbar, dient aber keinem der drei Ziele.${gutWaere}`
        : `Nicht ganz.${gutWaere}`;
  return { fall, text, eigenerPfeil: { richtig: "green", spielbar: "yellow", schlecht: "red" }[fall], beispielZug: fall === "richtig" ? null : beispielZug };
}

function nachZug(von, nach) {
  if (beantwortet) return;
  const zuege = spiel.moves({ verbose: true });
  const legal = zuege.find((m) => m.from === von && m.to === nach);
  if (!legal) return;
  beantwortet = true;
  const r = rueckmeldung(aktuell, legal, zuege);
  const ok = r.fall === "richtig";
  if (ok) richtige += 1;
  store.update((d) => registriereUebung(d, "entwicklung", ok, store.now(), aktuell.id));
  // Brett wieder in die Ausgangsstellung. Pfeile: der eigene Zug (grün, gelb oder rot) und, wenn er nicht richtig war, der gute Zug grün.
  const farbe = toColor(spiel.turn());
  cg.set({ fen: aktuell.fen, turnColor: farbe, lastMove: undefined, movable: { color: undefined, dests: new Map() } });
  const formen = [{ orig: von, dest: nach, brush: r.eigenerPfeil }];
  if (r.beispielZug) formen.push({ orig: r.beispielZug.from, dest: r.beispielZug.to, brush: "green" });
  cg.setAutoShapes(formen);
  $("en-frage").hidden = true;
  $("en-rueckmeldung").textContent = r.text;
  $("en-rueckmeldung").hidden = false;
  $("en-weiter").hidden = false;
}

function weiter() {
  nr += 1;
  if (nr < aufgaben.length) return zeigeAufgabe();
  zeige("en-ende");
  $("en-ergebnis").textContent = `${richtige} von ${aufgaben.length}`;
}

export function initEntwicklung() {
  $("en-start-btn").addEventListener("click", startDurchgang);
  $("en-nochmal").addEventListener("click", () => {
    aufgaben = [];
    startDurchgang();
  });
  $("en-weiter").addEventListener("click", weiter);
}
