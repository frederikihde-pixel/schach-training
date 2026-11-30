// Übung "Gute Entwicklungszüge": zehn Stellungen aus den ersten 10 Halbzügen (data/lektionen/eroeffnung.json, mit tools/baue_eroeffnung.mjs
// und Stockfish erzeugt). Richtig ist jeder Zug, der höchstens 40 Centipawn schlechter ist als der beste. Nach der Antwort steht in einem Satz,
// welchem Ziel der Zug dient (Mitte, Entwicklung, Rochade); das Ziel wird aus dem Zug berechnet (js/eroeffnung.js).
import { Chess } from "../../vendor/chess.js/chess.js";
import { Chessground } from "../../vendor/chessground/chessground.min.js";
import { store } from "../storage.js";
import { registriereUebung, uebungStand } from "../lernen.js";
import { keepBoundsFresh, toColor, computeDests } from "../ui/board-util.js";
import { zielSatz } from "../eroeffnung.js";
import { zugText } from "../sicherheit.js";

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

function nachZug(von, nach) {
  if (beantwortet) return;
  const legal = spiel.moves({ verbose: true }).find((m) => m.from === von && m.to === nach);
  if (!legal) return;
  beantwortet = true;
  const uci = von + nach + (legal.promotion ? "q" : "");
  const ok = aktuell.richtig.includes(uci);
  if (ok) richtige += 1;
  store.update((d) => registriereUebung(d, "entwicklung", ok, store.now(), aktuell.id));
  // Brett wieder in die Ausgangsstellung, Pfeile zeigen den eigenen und den besten Zug
  const farbe = toColor(spiel.turn());
  cg.set({ fen: aktuell.fen, turnColor: farbe, lastMove: undefined, movable: { color: undefined, dests: new Map() } });
  const formen = [{ orig: von, dest: nach, brush: ok ? "green" : "red" }];
  const beste = aktuell.beste;
  if (!ok) formen.push({ orig: beste.slice(0, 2), dest: beste.slice(2, 4), brush: "green" });
  cg.setAutoShapes(formen);
  const eigener = legal;
  let text = `${ok ? "Richtig." : "Nicht ganz."} ${zielSatz(eigener)}`;
  if (!ok) {
    const b = spiel.moves({ verbose: true }).find((m) => m.from === beste.slice(0, 2) && m.to === beste.slice(2, 4));
    text += ` Gut wäre zum Beispiel: ${zugText({ zieher: b.piece, from: b.from, to: b.to, schlaegt: b.captured || null })}`;
  }
  $("en-frage").hidden = true;
  $("en-rueckmeldung").textContent = text;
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
