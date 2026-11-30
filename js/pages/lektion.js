// Lektion ansehen: höchstens 5 Bildschirme (Idee, Beispiel, Aufgabe, Merksatz, Ende). Die Lektionen liegen als JSON in
// data/lektionen/ (Format: docs/LEKTIONEN.md). Das Brett ist dasselbe Chessground-Brett wie überall; die Regeln kommen aus chess.js.
// "Zug zeigen" spielt den Zug des Beispiels ab und markiert die betroffenen Felder; bei der Aufgabe zieht der Nutzer selbst.
import { Chess } from "../../vendor/chess.js/chess.js";
import { Chessground } from "../../vendor/chessground/chessground.min.js";
import { store } from "../storage.js";
import { markiereGesehen } from "../lernen.js";
import { keepBoundsFresh, toColor, computeDests } from "../ui/board-util.js";
import { ladeLektion } from "./lernen.js";

const $ = (id) => document.getElementById(id);

let lektion = null;
let nr = 0; // Nummer des Bildschirms (0 bis 4)
let cg = null;
let spiel = null; // chess.js-Stellung des gezeigten Beispiels
let falsch = 0; // falsche Versuche bei der Aufgabe
let gespielt = false; // Zug des Beispiels wurde gezeigt
let token = 0; // verwirft späte Antworten beim Seitenwechsel

const parseUci = (u) => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });

function brettAbbauen() {
  if (cg) {
    cg.destroy();
    cg = null;
    $("lk-board").className = "board";
    $("lk-board").innerHTML = "";
  }
}

function baueBrett(ex, { interaktiv }) {
  brettAbbauen();
  spiel = new Chess(ex.fen);
  const farbe = toColor(spiel.turn());
  cg = Chessground($("lk-board"), {
    fen: ex.fen,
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
  keepBoundsFresh($("lk-board"), () => cg);
  $("lk-seite").textContent = spiel.turn() === "w" ? "Weiß am Zug" : "Schwarz am Zug";
}

function markiere(ex) {
  cg.setAutoShapes(ex.markiert.map((feld) => ({ orig: feld, brush: "yellow" })));
}

// Spielt den Zug des Beispiels auf dem Brett ab und markiert die betroffenen Felder.
function spieleBeispielzug(ex) {
  const z = spiel.move(parseUci(ex.zug));
  cg.move(z.from, z.to);
  cg.set({ fen: spiel.fen(), turnColor: toColor(spiel.turn()), check: spiel.isCheck() ? toColor(spiel.turn()) : false, lastMove: [z.from, z.to] });
  markiere(ex);
  gespielt = true;
}

function nachZug(von, nach) {
  const ex = lektion.beispiele[lektion.bildschirme[nr].beispiel];
  const uci = von + nach;
  const legal = spiel.moves({ verbose: true }).find((m) => m.from === von && m.to === nach);
  if (!legal) return;
  const mitUmwandlung = uci + (legal.promotion ? "q" : "");
  const ok = ex.richtig.includes(mitUmwandlung);
  if (ok) {
    spiel.move({ from: von, to: nach, promotion: legal.promotion ? "q" : undefined });
    cg.set({ fen: spiel.fen(), turnColor: toColor(spiel.turn()), check: spiel.isCheck() ? toColor(spiel.turn()) : false, movable: { color: undefined, dests: new Map() } });
    markiere(ex);
    gespielt = true;
    meldung("Richtig. " + ex.erklaerung);
    $("lk-loesung").hidden = true;
    return;
  }
  falsch += 1;
  const t = token;
  meldung("Das war es noch nicht. Versuch es noch einmal.");
  setTimeout(() => {
    if (t !== token || !cg) return;
    cg.set({ fen: spiel.fen(), turnColor: toColor(spiel.turn()), lastMove: undefined, movable: { color: toColor(spiel.turn()), dests: computeDests(spiel) } });
  }, 600);
  $("lk-loesung").hidden = falsch < 2;
}

function meldung(text) {
  $("lk-meldung").textContent = text || "";
}

// ---------- Bildschirme ----------

function zeige() {
  token += 1;
  const b = lektion.bildschirme[nr];
  const ex = b.beispiel !== undefined ? lektion.beispiele[b.beispiel] : null;
  $("lk-fortschritt").textContent = `Bildschirm ${nr + 1} von ${lektion.bildschirme.length}`;
  $("lk-text").replaceChildren();
  $("lk-seite").textContent = "";
  $("lk-brett").hidden = !ex;
  $("lk-loesung").hidden = true;
  $("lk-zeigen").hidden = true;
  $("lk-ueben").hidden = true;
  $("lk-weiter").hidden = false;
  $("lk-zurueck").hidden = nr === 0;
  $("lk-weiter").textContent = "Weiter";
  meldung("");
  gespielt = false;
  falsch = 0;
  if (!ex) brettAbbauen();
  const absatz = (text, klasse = "") => {
    const p = document.createElement("p");
    if (klasse) p.className = klasse;
    p.textContent = text;
    $("lk-text").append(p);
  };
  if (b.art === "idee") {
    for (const satz of b.text) absatz(satz, "lektion-text");
  } else if (b.art === "beispiel") {
    baueBrett(ex, { interaktiv: false });
    $("lk-zeigen").hidden = false;
    $("lk-zeigen").textContent = "Zug zeigen";
  } else if (b.art === "aufgabe") {
    absatz(b.aufgabe || "Du bist dran. Finde den Zug.", "lektion-text");
    baueBrett(ex, { interaktiv: true });
  } else if (b.art === "merksatz") {
    absatz("Merke dir", "muted");
    absatz(b.text, "lektion-merksatz");
  } else if (b.art === "ende") {
    absatz(lektion.uebung ? "Jetzt kannst du es üben." : "Zu dieser Lektion gibt es keine Übung.", "lektion-text");
    markiereGesehen(store.get(), lektion.id, store.now());
    store.save();
    zeigeEnde();
  }
  // Je Bildschirm genau ein gefüllter Hauptknopf: "Zug zeigen" oder "Üben", sonst "Weiter".
  $("lk-weiter").className = $("lk-zeigen").hidden && $("lk-ueben").hidden ? "btn-haupt" : "";
}

// Gehört diese Lektion zur Tagessitzung von heute (Lektion zuerst)? Dann führt das Ende zu den Rätseln.
function imTagesablauf() {
  const lauf = store.get().tagessitzung.lauf;
  return !!lauf && lauf.phase === "lektion" && !!lauf.lektion && lauf.lektion.id === lektion.id;
}

function zeigeEnde() {
  const ueben = $("lk-ueben");
  const tag = imTagesablauf();
  ueben.hidden = tag || !lektion.uebung;
  $("lk-weiter").textContent = tag ? "Weiter mit den Rätseln" : lektion.uebung ? "Später" : "Fertig";
}

function weiter() {
  if (lektion.bildschirme[nr].art === "ende") {
    if (imTagesablauf()) {
      document.dispatchEvent(new CustomEvent("tagessitzung-lektion-fertig"));
      return;
    }
    location.hash = `#/lernen/${lektion.bereich}`;
    return;
  }
  nr += 1;
  zeige();
}

function ueben() {
  if (lektion.uebungsart === "entwicklung") location.hash = "#/lernen/eroeffnung/entwicklung";
  else if (lektion.uebungsart && lektion.uebungsart.startsWith("grundmatt-")) location.hash = "#/lernen/endspiel/grundmatt";
  else location.hash = `#/lernen/uebung/${lektion.thema}`;
}

export async function onShowLektion(path) {
  const id = path.split("/")[2];
  const t = ++token;
  $("lk-fehler").hidden = true;
  $("lk-inhalt").hidden = true;
  brettAbbauen();
  try {
    const l = await ladeLektion(id);
    if (t !== token) return;
    lektion = l;
    nr = 0;
    $("lk-inhalt").hidden = false;
    $("app-titel").textContent = l.titel;
    $("btn-zurueck").setAttribute("href", `#/lernen/${l.bereich}`);
    zeige();
  } catch (e) {
    if (t !== token) return;
    $("lk-fehler").hidden = false;
    $("lk-fehler").textContent = "Diese Lektion konnte nicht geladen werden. Prüfe die Verbindung und versuche es noch einmal.";
  }
}

export function initLektion() {
  $("lk-weiter").addEventListener("click", weiter);
  $("lk-zurueck").addEventListener("click", () => {
    if (nr > 0) {
      nr -= 1;
      zeige();
    }
  });
  $("lk-ueben").addEventListener("click", ueben);
  $("lk-zeigen").addEventListener("click", () => {
    const b = lektion.bildschirme[nr];
    const ex = lektion.beispiele[b.beispiel];
    if (!gespielt) {
      spieleBeispielzug(ex);
      meldung(ex.erklaerung);
      $("lk-zeigen").textContent = "Noch einmal";
    } else {
      baueBrett(ex, { interaktiv: false });
      meldung("");
      gespielt = false;
      $("lk-zeigen").textContent = "Zug zeigen";
    }
  });
  $("lk-loesung").addEventListener("click", () => {
    const b = lektion.bildschirme[nr];
    const ex = lektion.beispiele[b.beispiel];
    baueBrett(ex, { interaktiv: false });
    spieleBeispielzug(ex);
    meldung("Der Zug ist: " + ex.erklaerung);
    $("lk-loesung").hidden = true;
  });
}
