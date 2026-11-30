// Sicherheits-Check: zehn Aufgaben, leichte zuerst. A: Tippe die eigenen Figuren an, die der Gegner ohne Verlust schlagen kann.
// B: Welcher Zug des Gegners droht? (drei Züge zur Auswahl). Die Antworten werden aus der Stellung berechnet (js/sicherheit.js),
// es braucht keine Engine. Ergebnis ruhig als "7 von 10".
import { Chess } from "../../vendor/chess.js/chess.js";
import { Chessground } from "../../vendor/chessground/chessground.min.js";
import { store } from "../storage.js";
import { registriereSicherheit, sicherheitLetzte } from "../lernen.js";
import { keepBoundsFresh, toColor } from "../ui/board-util.js";
import { baueDurchgang, eigeneStellungen, figurenInGefahr, bewerteGefahr, aufgabeB, zugText, figurNom } from "../sicherheit.js";

const $ = (id) => document.getElementById(id);
const ANZAHL = 10;
const KURZ_ANZAHL = 3;

let daten = null; // Promise der Stellungen
let aufgaben = [];
let nr = 0;
let richtige = 0;
let cg = null;
let aktuell = null; // { art, fen, spieler, gefahr | b }
let getippt = new Set();
let beantwortet = false;
let kurz = false; // kurzer Durchgang der Tagessitzung (3 Aufgaben, kein Eintrag im Lernpfad)
let kurzAngefordert = false;

// Von der Tagessitzung: einen kurzen Durchgang mit 3 Aufgaben starten.
export function startKurzCheck() {
  kurzAngefordert = true;
  location.hash = "#/lernen/mittelspiel/sicherheit";
}

function ladeStellungen() {
  daten ||= fetch("data/lektionen/sicherheit.json")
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
  for (const id of ["si-start", "si-lauf", "si-ende"]) $(id).hidden = id !== view;
}

function zuletztText() {
  const letzte = sicherheitLetzte(store.get(), 3);
  if (!letzte.length) return "Noch kein Durchgang gemacht.";
  return `Letzte Durchgänge: ${letzte.map((x) => `${x.richtig} von ${x.von}`).join(", ")}.`;
}

export function onShowSicherheit() {
  if (kurzAngefordert) {
    kurzAngefordert = false;
    kurz = true;
    aufgaben = [];
    startDurchgang();
    return;
  }
  if (aufgaben.length && nr < aufgaben.length) return; // laufender Durchgang bleibt stehen
  kurz = false;
  $("si-zuletzt").textContent = zuletztText();
  $("si-meldung").textContent = "";
  zeige("si-start");
}

async function startDurchgang() {
  $("si-meldung").textContent = "";
  let stellungen;
  try {
    stellungen = await ladeStellungen();
  } catch (e) {
    $("si-meldung").textContent = "Die Aufgaben konnten nicht geladen werden. Prüfe die Verbindung und versuche es noch einmal.";
    return;
  }
  const d = store.get();
  const kuerzlich = sicherheitLetzte(d, 2).flatMap((x) => x.ids || []);
  aufgaben = baueDurchgang(stellungen.map((s) => ({ ...s, quelle: "puzzle" })), { eigene: eigeneStellungen(d.spielen.partien), anzahl: kurz ? KURZ_ANZAHL : ANZAHL, kuerzlich });
  nr = 0;
  richtige = 0;
  zeigeAufgabe();
}

function baueBrett(fen, farbe) {
  if (cg) {
    cg.destroy();
    cg = null;
    $("si-board").className = "board";
    $("si-board").innerHTML = "";
  }
  cg = Chessground($("si-board"), {
    fen,
    orientation: farbe,
    turnColor: farbe,
    coordinates: true,
    viewOnly: true,
    disableContextMenu: true,
    blockTouchScroll: false,
    highlight: { lastMove: false, check: false },
    animation: { enabled: false },
    drawable: { enabled: false, visible: true },
  });
  keepBoundsFresh($("si-board"), () => cg);
}

function zeigeAufgabe() {
  const a = aufgaben[nr];
  const chess = new Chess(a.fen);
  const farbe = toColor(chess.turn());
  const spielerName = chess.turn() === "w" ? "Weiß" : "Schwarz";
  aktuell = { art: a.art, fen: a.fen, spieler: chess.turn() };
  $("si-lauf").classList.toggle("si-b", a.art === "B");
  getippt = new Set();
  beantwortet = false;
  zeige("si-lauf");
  $("si-fortschritt").textContent = `Aufgabe ${nr + 1} von ${aufgaben.length}${a.quelle === "partie" ? ", aus deiner Partie" : ""}`;
  $("si-seite").textContent = `Du bist am Zug: ${spielerName}.`;
  $("si-rueckmeldung").textContent = "";
  $("si-rueckmeldung").hidden = true;
  $("si-frage").hidden = false;
  $("si-weiter").hidden = true;
  baueBrett(a.fen, farbe);
  if (a.art === "A") {
    aktuell.gefahr = figurenInGefahr(a.fen);
    $("si-frage").textContent = "Tippe alle Figuren von dir an, die der Gegner schlagen kann, ohne etwas zu verlieren. Bauern zählen hier nicht. Ist keine in Gefahr, tippe gleich auf Fertig.";
    $("si-optionen").hidden = true;
    $("si-aktionen").hidden = false;
    $("si-fertig").hidden = false;
  } else {
    aktuell.b = aufgabeB(a.fen);
    $("si-frage").textContent = "Welcher Zug des Gegners droht, wenn er am Zug wäre?";
    $("si-fertig").hidden = true;
    $("si-aktionen").hidden = true;
    $("si-optionen").hidden = false;
    $("si-optionen").querySelectorAll(".si-option").forEach((b, i) => {
      b.disabled = false;
      b.removeAttribute("data-ergebnis");
      b.textContent = zugText(aktuell.b.optionen[i], { matt: aktuell.b.optionen[i].matt });
    });
  }
}

// ---------- Aufgabe A: Felder antippen ----------

function zeichneAuswahl() {
  cg.setAutoShapes([...getippt].map((orig) => ({ orig, brush: "blue" })));
}

function brettGetippt(e) {
  if (!aktuell || aktuell.art !== "A" || beantwortet) return;
  const key = cg.getKeyAtDomPos([e.clientX, e.clientY]);
  if (!key) return;
  const chess = new Chess(aktuell.fen);
  const f = chess.get(key);
  if (!f || f.color !== aktuell.spieler || f.type === "k") return;
  if (f.type === "p") return; // Bauern zählen hier nicht (steht in der Aufgabe)
  if (getippt.has(key)) getippt.delete(key);
  else getippt.add(key);
  zeichneAuswahl();
}

function auswertenA() {
  if (beantwortet) return;
  beantwortet = true;
  const soll = aktuell.gefahr.map((x) => x.square);
  const r = bewerteGefahr(soll, [...getippt]);
  const formen = [
    ...r.getroffen.map((orig) => ({ orig, brush: "green" })),
    ...r.fehlend.map((orig) => ({ orig, brush: "yellow" })),
    ...r.zuViel.map((orig) => ({ orig, brush: "red" })),
  ];
  cg.setAutoShapes(formen);
  if (r.richtig) richtige += 1;
  const zeilen = [];
  zeilen.push(r.richtig ? "Richtig." : "Nicht ganz.");
  if (!aktuell.gefahr.length) zeilen.push("Keine Figur von dir war in Gefahr.");
  for (const g of aktuell.gefahr) zeilen.push(`${figurNom(g.type)} auf ${g.square} war in Gefahr (${g.grund}).`);
  if (r.zuViel.length) zeilen.push(`Rot: ${r.zuViel.join(", ")} war nicht in Gefahr.`);
  zeigeRueckmeldung(zeilen.join(" "));
  $("si-fertig").hidden = true;
  $("si-weiter").hidden = false;
}

// Die Rückmeldung steht an der Stelle der Frage (über dem Brett), damit das Brett und die Knöpfe nicht rutschen.
function zeigeRueckmeldung(text) {
  $("si-frage").hidden = true;
  $("si-rueckmeldung").textContent = text;
  $("si-rueckmeldung").hidden = false;
}

// ---------- Aufgabe B: Zug wählen ----------

function auswertenB(i) {
  if (beantwortet) return;
  beantwortet = true;
  const b = aktuell.b;
  const gewaehlt = b.optionen[i];
  const ok = gewaehlt.richtig;
  if (ok) richtige += 1;
  const formen = [{ orig: b.richtig.from, dest: b.richtig.to, brush: "green" }];
  if (!ok) formen.push({ orig: gewaehlt.from, dest: gewaehlt.to, brush: "red" });
  cg.setAutoShapes(formen);
  $("si-optionen").querySelectorAll(".si-option").forEach((btn, k) => {
    btn.disabled = true;
    if (b.optionen[k].richtig) btn.setAttribute("data-ergebnis", "richtig");
    else if (k === i) btn.setAttribute("data-ergebnis", "falsch");
  });
  zeigeRueckmeldung(ok ? `Richtig. ${zugText(b.richtig, { matt: b.richtig.matt })}` : `Nicht ganz. Die Drohung war: ${zugText(b.richtig, { matt: b.richtig.matt })}`);
  $("si-optionen").hidden = true;
  $("si-aktionen").hidden = false;
  $("si-fertig").hidden = true;
  $("si-weiter").hidden = false;
}

// ---------- Weiter und Ende ----------

function weiter() {
  nr += 1;
  if (nr < aufgaben.length) return zeigeAufgabe();
  if (kurz) {
    // Kurzer Durchgang der Tagessitzung: zählt nicht als Durchgang des Lernpfads, das Ergebnis geht an die Tagessitzung.
    kurz = false;
    document.dispatchEvent(new CustomEvent("tagessitzung-check-fertig", { detail: { richtig: richtige, von: aufgaben.length } }));
    return;
  }
  store.update((d) => registriereSicherheit(d, richtige, aufgaben.length, store.now(), aufgaben.map((a) => a.id)));
  zeige("si-ende");
  $("si-ergebnis").textContent = `${richtige} von ${aufgaben.length}`;
  $("si-ende-text").textContent = "Das Ergebnis ist nur für dich. Mach den Durchgang gern später noch einmal, es kommen andere Stellungen.";
}

export function initSicherheit() {
  $("si-start-btn").addEventListener("click", startDurchgang);
  $("si-nochmal").addEventListener("click", () => {
    aufgaben = [];
    startDurchgang();
  });
  $("si-fertig").addEventListener("click", auswertenA);
  $("si-weiter").addEventListener("click", weiter);
  $("si-board").addEventListener("click", brettGetippt);
  $("si-optionen").querySelectorAll(".si-option").forEach((b, i) => b.addEventListener("click", () => auswertenB(i)));
}
