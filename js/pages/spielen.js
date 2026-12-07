// Seite "Spielen": Startseite mit drei Wegen, Einstellungen, laufende Partie, Ende.
// Die Spielregeln kommen aus js/partie.js (chess.js), die Stärke aus js/stufen.js und die Engine aus js/engine.js.
import { Chess } from "../../vendor/chess.js/chess.js";
import { Chessground } from "../../vendor/chessground/chessground.min.js";
import { askPromotion } from "../ui/promotion.js";
import { toColor, computeDests, keepBoundsFresh } from "../ui/board-util.js";
import { store } from "../storage.js";
import { getEngine, uciMove, UNAVAILABLE_TEXT } from "../engine.js";
import { STUFEN, stufe as stufeDaten, stufenName, ungefaehreStaerke, STAERKE_HINWEIS, startStufe, spieleZug, GRUNDMATT_STUFE } from "../stufen.js";
import { neueAktive, stellung, legaleUci, ende, endeText, ausgang, farbName, kannZuruecknehmen, zuruecknehmen, eintrag, zugAnwenden, spielerAmZug, spielerZuege } from "../partie.js";
import { GRUNDMATT, VORTEIL_ARTEN, vorteilStart } from "../uebungen.js";
import { pruefeZug } from "../warnung.js";
import { SAETZE, uebernimmVorsatz } from "../vorsatz.js";
import { empfehlung } from "../empfehlung.js";
import { ladePgn } from "./brett.js";
import { zeigeRueckblick } from "./rueckblick.js";
import { baueAuswahl } from "../ui/auswahl.js";
import { kannEnPassant, regelhinweiseAn, EN_PASSANT_TEXT } from "../regelhinweis.js";
import { warnungStandard, warnungIstAutomatisch, zuruecknahmeStandard } from "../standards.js";

const $ = (id) => document.getElementById(id);
const VIEWS = ["sp-start", "sp-vorteil", "sp-grundmatt", "sp-lauf", "sp-ende", "sp-rueckblick"];
const GRUNDMATT_MS = 700; // kürzeste angezeigte Bedenkzeit bei den Grundmatts

let cg = null;
let sitz = null; // laufende Sitzung: { aktiv, chess, token, denkt, pruefen, fehler }
let letzte = null; // zuletzt beendeter Eintrag (für die Endseite)
let letzteUngesehen = false;
let setupWarnung = true;
let setupZurueck = false;

function zeige(id) {
  for (const v of VIEWS) $(v).hidden = v !== id;
}

function meldung(id, text) {
  $(id).textContent = text || "";
}

function setSwitch(btn, on, an, aus) {
  btn.setAttribute("aria-checked", String(on));
  btn.textContent = on ? an : aus;
}

// ---------- Routen ----------

export function onShowSpielen(path) {
  if (path === "spielen/lauf") return ladeLauf();
  if (path === "spielen/ende") {
    if (!letzte) return void (location.hash = "#/spielen");
    return zeigeEnde();
  }
  if (path.startsWith("spielen/rueckblick/")) {
    zeige("sp-rueckblick");
    return zeigeRueckblick(path.slice("spielen/rueckblick/".length));
  }
  if (path === "spielen/vorteil") return zeigeVorteil();
  if (path === "lernen/endspiel/grundmatt") return zeigeGrundmatt();
  return zeigeStart();
}

// ---------- Startseite: Partie starten ----------

const FARBEN = [
  { wert: "w", text: "Weiß" },
  { wert: "b", text: "Schwarz" },
  { wert: "z", text: "Zufall" },
];

// Große Schalter für Farbe und Stufe (Partie und Vorteil haben je einen Satz).
const auswahl = {};

function stufenOptionen(empfohlen) {
  return STUFEN.map((s) => ({ wert: s.nr, text: String(s.nr), label: `${stufenName(s.nr)}, ${ungefaehreStaerke(s.nr)}`, zusatz: s.nr === empfohlen ? "empfohlen" : "" }));
}

function aktivText(a) {
  const modus = { partie: "Partie", vorteil: "Vorteil verwerten", grundmatt: "Grundmatt", fortsetzung: "Fortsetzung ab Fehler" }[a.modus] || "Partie";
  return `Es läuft eine Übung: ${modus}, du spielst ${farbName(a.farbe)}, ${a.zuege.length} Halbzüge gespielt.`;
}

// Startstufe: Empfehlung aus den letzten Partien, sonst nach der Chess.com-Wertung aus den Einstellungen, sonst Stufe 2.
function empfohleneStufe(d, mitEmpfehlung) {
  const emp = mitEmpfehlung ? empfehlung(d.spielen.partien) : null;
  const wert = d.einstellungen.chesscomWertung;
  return { emp, stufe: emp ? emp.stufe : wert ? startStufe(wert) : 2, nachWertung: !emp && !!wert };
}

function stufeInfo(el, nr, nachWertung = false) {
  el.textContent = `${stufenName(nr)}: ${ungefaehreStaerke(nr)}${nachWertung ? " (nach deiner Wertung vorgeschlagen)" : ""}`;
}

function zeigeStart() {
  zeige("sp-start");
  const d = store.get();
  const a = d.spielen.aktiv;
  $("sp-fortsetzen").hidden = !a;
  $("sp-neu").hidden = !!a;
  $("sp-verwerfen-frage").hidden = true;
  if (a) $("sp-fortsetzen-text").textContent = aktivText(a);
  $("sp-letzte").hidden = !(letzteUngesehen && letzte);
  if (!$("sp-letzte").hidden) {
    const e = letzte.eintrag;
    $("sp-letzte-text").textContent = e.modus === "grundmatt" ? "Deine letzte Übung ist beendet." : endeText({ ergebnis: e.ergebnis, grund: e.grund }, e.farbe);
  }
  if (a) return;
  const { emp, stufe: start, nachWertung } = empfohleneStufe(d, true);
  auswahl.farbe.set("z");
  auswahl.stufe = baueAuswahl($("sp-stufe"), stufenOptionen(start), { wert: start, onChange: (nr) => stufeInfo($("sp-stufe-info"), nr) });
  stufeInfo($("sp-stufe-info"), start, nachWertung);
  $("sp-stufe-hinweis").textContent = STAERKE_HINWEIS;
  const e = $("sp-empfehlung");
  e.hidden = !emp;
  if (emp) e.textContent = emp.satz;
  setupZurueck = zuruecknahmeStandard(d);
  setupWarnung = warnungStandard(d);
  setSwitch($("sp-sw-zurueck"), setupZurueck, "Zug zurücknehmen: an", "Zug zurücknehmen: aus");
  setSwitch($("sp-sw-warnung"), setupWarnung, "Patzer-Warnung: an", "Patzer-Warnung: aus");
  $("sp-warn-info").textContent =
    warnungIstAutomatisch(d) && !warnungStandard(d) ? "Du hast schon 3 Partien begonnen. Deshalb ist die Warnung zunächst aus. Du kannst sie einschalten." : "";
  $("sp-optionen").open = false;
  meldung("sp-setup-meldung", "");
}

function farbeWaehlen(wert) {
  return wert === "z" ? (Math.random() < 0.5 ? "w" : "b") : wert;
}

function setupEvents() {
  auswahl.farbe = baueAuswahl($("sp-farbe"), FARBEN, { wert: "z" });
  $("sp-sw-zurueck").addEventListener("click", () => {
    setupZurueck = !setupZurueck;
    setSwitch($("sp-sw-zurueck"), setupZurueck, "Zug zurücknehmen: an", "Zug zurücknehmen: aus");
  });
  $("sp-sw-warnung").addEventListener("click", () => {
    setupWarnung = !setupWarnung;
    setSwitch($("sp-sw-warnung"), setupWarnung, "Patzer-Warnung: an", "Patzer-Warnung: aus");
  });
  $("sp-btn-start").addEventListener("click", () => {
    starte(neueAktive({ modus: "partie", farbe: farbeWaehlen(auswahl.farbe.get()), stufe: auswahl.stufe.get(), zuruecknahme: setupZurueck, warnung: setupWarnung }));
  });
}

// ---------- Vorteil verwerten ----------

let vorteilZurueck = false;
let vorteilWarnung = true;

function zeigeVorteil() {
  zeige("sp-vorteil");
  const d = store.get();
  const { stufe: start, nachWertung } = empfohleneStufe(d, false);
  auswahl.vtArt.set("dame");
  auswahl.vtFarbe.set("z");
  auswahl.vtStufe = baueAuswahl($("vt-stufe"), stufenOptionen(start), { wert: start, onChange: (nr) => stufeInfo($("vt-stufe-info"), nr) });
  stufeInfo($("vt-stufe-info"), start, nachWertung);
  vorteilZurueck = zuruecknahmeStandard(d);
  vorteilWarnung = warnungStandard(d);
  setSwitch($("vt-sw-zurueck"), vorteilZurueck, "Zug zurücknehmen: an", "Zug zurücknehmen: aus");
  setSwitch($("vt-sw-warnung"), vorteilWarnung, "Patzer-Warnung: an", "Patzer-Warnung: aus");
  $("vt-optionen").open = false;
}

function vorteilEvents() {
  auswahl.vtArt = baueAuswahl($("vt-art"), Object.entries(VORTEIL_ARTEN).map(([k, v]) => ({ wert: k, text: v.kurz, label: v.name })), { wert: "dame" });
  auswahl.vtFarbe = baueAuswahl($("vt-farbe"), FARBEN, { wert: "z" });
  $("vt-sw-zurueck").addEventListener("click", () => {
    vorteilZurueck = !vorteilZurueck;
    setSwitch($("vt-sw-zurueck"), vorteilZurueck, "Zug zurücknehmen: an", "Zug zurücknehmen: aus");
  });
  $("vt-sw-warnung").addEventListener("click", () => {
    vorteilWarnung = !vorteilWarnung;
    setSwitch($("vt-sw-warnung"), vorteilWarnung, "Patzer-Warnung: an", "Patzer-Warnung: aus");
  });
  $("vt-btn-start").addEventListener("click", () => {
    const farbe = farbeWaehlen(auswahl.vtFarbe.get());
    const art = auswahl.vtArt.get();
    starte(neueAktive({ modus: "vorteil", farbe, stufe: auswahl.vtStufe.get(), startFen: vorteilStart(art, farbe), zuruecknahme: vorteilZurueck, warnung: vorteilWarnung, extra: { art } }));
  });
}

// ---------- Grundmatts ----------

function zeigeGrundmatt() {
  zeige("sp-grundmatt");
  $("gm-optionen").open = false;
  $("gm-methode").open = false; // Standard: zu (die Methode ist beim ersten Versuch nicht zwingend)
  fuelleStellungen();
}

// Methode-Karte: die Schritte der gewählten Figur als nummerierte Liste (data/lektionen/methode.json, dieselben Schritte wie in den Lektionen).
let methoden = null;
function ladeMethoden() {
  methoden ||= fetch("data/lektionen/methode.json")
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .catch(() => {
      methoden = null;
      return null;
    });
  return methoden;
}

async function zeigeMethode(art) {
  const m = await ladeMethoden();
  const liste = $("gm-methode-liste");
  const schritte = m && m[art] ? m[art].schritte : [];
  liste.replaceChildren(...schritte.map((text) => Object.assign(document.createElement("li"), { textContent: text })));
  $("gm-methode").hidden = schritte.length === 0;
}

function gezaehlteStellungen(art) {
  const versuche = store.get().spielen.versuche.filter((v) => v.modus === "grundmatt" && v.art === art);
  return GRUNDMATT[art].stellungen.map((_, i) => versuche.filter((v) => v.stellungNr === i).length);
}

function fuelleStellungen() {
  const art = auswahl.gmArt.get();
  const sel = $("gm-stellung");
  const gezaehlt = gezaehlteStellungen(art);
  const naechste = gezaehlt.indexOf(Math.min(...gezaehlt));
  sel.innerHTML = "";
  sel.add(new Option(`Nächste Stellung (Nr. ${naechste + 1})`, "auto"));
  GRUNDMATT[art].stellungen.forEach((_, i) => sel.add(new Option(`Stellung ${i + 1}${gezaehlt[i] ? ` (${gezaehlt[i]}x geübt)` : ""}`, String(i))));
  $("gm-info").textContent = `${GRUNDMATT[art].name}: in höchstens ${GRUNDMATT[art].referenz} Zügen erzwingbar.`;
  zeigeMethode(art);
}

function grundmattEvents() {
  auswahl.gmArt = baueAuswahl($("gm-art"), Object.entries(GRUNDMATT).map(([k, v]) => ({ wert: k, text: v.kurz, label: v.name })), { wert: "dame", onChange: fuelleStellungen });
  $("gm-btn-start").addEventListener("click", () => {
    const art = auswahl.gmArt.get();
    let nr = $("gm-stellung").value;
    if (nr === "auto") {
      const gezaehlt = gezaehlteStellungen(art);
      nr = gezaehlt.indexOf(Math.min(...gezaehlt));
    } else nr = Number(nr);
    starte(neueAktive({ modus: "grundmatt", farbe: "w", stufe: GRUNDMATT_STUFE, startFen: GRUNDMATT[art].stellungen[nr], zuruecknahme: false, warnung: false, extra: { art, stellungNr: nr } }));
  });
}

// ---------- Sitzung starten, fortsetzen, verwerfen ----------

function starte(aktiv) {
  store.update((d) => {
    uebernimmVorsatz(d, aktiv);
    d.spielen.aktiv = aktiv;
    if (aktiv.modus !== "grundmatt") d.spielen.gestartet += 1;
  });
  sitz = null;
  if (location.hash === "#/spielen/lauf") ladeLauf();
  else location.hash = "#/spielen/lauf";
}

function verwerfen() {
  store.update((d) => {
    d.spielen.aktiv = null;
  });
  if (sitz) sitz.token = -1;
  sitz = null;
  zeigeStart();
}

// ---------- Brett und Lauf ----------

function baueBrett() {
  if (cg) return cg;
  cg = Chessground($("sp-board"), {
    fen: new Chess().fen(),
    coordinates: true,
    blockTouchScroll: true,
    disableContextMenu: true,
    highlight: { lastMove: true, check: true },
    animation: { enabled: true, duration: 180 },
    movable: { free: false, color: undefined, showDests: true, dests: new Map(), events: { after: beiZug } },
    draggable: { enabled: true, showGhost: true },
    selectable: { enabled: true },
    premovable: { enabled: false },
    events: { select: beiAuswahl },
  });
  keepBoundsFresh($("sp-board"), () => cg);
  return cg;
}

function ladeLauf() {
  const aktiv = store.get().spielen.aktiv;
  if (!aktiv) return void (location.hash = "#/spielen");
  zeige("sp-lauf");
  baueBrett();
  if (!sitz || sitz.aktiv.id !== aktiv.id) {
    let chess;
    try {
      chess = stellung(aktiv);
    } catch (err) {
      store.update((d) => {
        d.spielen.aktiv = null;
      });
      location.hash = "#/spielen";
      return;
    }
    sitz = { aktiv, chess, token: Math.random(), denkt: false, pruefen: false, fehler: false, wartetWarnung: false };
  }
  const modus = { partie: "Partie", vorteil: "Vorteil verwerten", grundmatt: "Grundmatt", fortsetzung: "Fortsetzung ab Fehler" }[aktiv.modus];
  $("sp-lauf-titel").textContent = aktiv.modus === "vorteil" ? `${modus}: ${VORTEIL_ARTEN[aktiv.art].kurz}` : aktiv.modus === "fortsetzung" && aktiv.fortsetzung ? `${modus}: Zug ${aktiv.fortsetzung.nr}` : modus;
  $("sp-lauf-stufe").textContent = aktiv.modus === "grundmatt" ? `Referenz: ${GRUNDMATT[aktiv.art].referenz} Züge` : stufenName(aktiv.stufe);
  $("sp-aufgeben-text").textContent = aktiv.modus === "grundmatt" ? "Wirklich aufgeben? Der Versuch zählt dann als Misserfolg." : "Wirklich aufgeben? Die Partie zählt dann als verloren.";
  const vs = aktiv.vorsatzAus && SAETZE[aktiv.vorsatzAus.satz];
  $("sp-vorsatz").hidden = !vs;
  if (vs) $("sp-vorsatz-text").textContent = vs.satz;
  $("sp-warnung").hidden = !sitz.wartetWarnung;
  $("sp-fehler").hidden = !sitz.fehler;
  $("sp-aufgeben-frage").hidden = true;
  meldung("sp-lauf-meldung", "");
  rendern(true);
  if (!pruefeEnde() && !spielerAmZug(sitz.aktiv, sitz.chess) && !sitz.denkt) computerZug();
}

function gesperrt() {
  return !sitz || sitz.denkt || sitz.pruefen || sitz.wartetWarnung || sitz.fehler;
}

function rendern(erstes = false) {
  if (!sitz || !cg) return;
  const { aktiv, chess } = sitz;
  const zuEnde = !!ende(chess, aktiv);
  const amZug = spielerAmZug(aktiv, chess);
  const sperre = gesperrt() || zuEnde || !amZug;
  const history = chess.history({ verbose: true });
  const letzter = history.length ? history[history.length - 1] : null;
  hinweisZeigen(false);
  cg.selectSquare(null);
  cg.set({
    fen: chess.fen(),
    orientation: aktiv.farbe === "w" ? "white" : "black",
    turnColor: toColor(chess.turn()),
    check: chess.isCheck() ? toColor(chess.turn()) : false,
    lastMove: letzter ? [letzter.from, letzter.to] : undefined,
    animation: { enabled: !erstes },
    movable: { color: sperre ? undefined : toColor(aktiv.farbe), dests: sperre ? new Map() : computeDests(chess) },
  });
  statusAktualisieren();
}

function statusAktualisieren() {
  if (!sitz) return;
  const { aktiv, chess } = sitz;
  const zuEnde = !!ende(chess, aktiv);
  const amZug = spielerAmZug(aktiv, chess);
  let status;
  if (zuEnde) status = "";
  else if (sitz.denkt) status = "Computer denkt";
  else if (sitz.pruefen) status = "Dein Zug wird geprüft";
  else if (sitz.wartetWarnung) status = "Dein Zug wartet auf deine Entscheidung";
  else if (sitz.fehler) status = "Der Computer kann nicht ziehen";
  else if (amZug) status = `Du bist am Zug (${farbName(aktiv.farbe)})${chess.isCheck() ? ". Schach." : ""}`;
  else status = "Computer ist am Zug";
  $("sp-lauf-status").textContent = status;
  $("sp-btn-zurueck").hidden = !aktiv.zuruecknahme;
  $("sp-btn-zurueck").disabled = gesperrt() || !kannZuruecknehmen(aktiv, chess);
}

function sperreBrettOhneRueckblick() {
  // Das Brett zeigt weiter den gezogenen Stein (kein Zurückspringen während der Prüfung), ist aber gesperrt.
  cg.set({ movable: { color: undefined, dests: new Map() } });
  statusAktualisieren();
}

function speichern() {
  store.save();
}

function pruefeEnde() {
  const e = ende(sitz.chess, sitz.aktiv);
  if (!e) return false;
  beende(e);
  return true;
}

function beende(e) {
  const { aktiv } = sitz;
  const eint = eintrag(aktiv, e, { now: store.now() });
  store.update((d) => {
    if (aktiv.modus === "partie") d.spielen.partien.push(eint);
    else d.spielen.versuche.push(eint);
    d.spielen.aktiv = null;
  });
  letzte = { eintrag: eint };
  if (sitz) sitz.token = -1;
  sitz = null;
  if (location.hash === "#/spielen/lauf") location.hash = "#/spielen/ende";
  else letzteUngesehen = true; // beendet, während eine andere Seite offen war: die Startseite weist darauf hin
}

// ---------- Zug des Spielers ----------

// Regelhinweis: Wählt der Spieler einen Bauern, der jetzt en passant schlagen kann, erscheint unter dem Brett eine ruhige Zeile.
// Sie blockiert nichts und verschwindet, sobald etwas anderes gewählt oder gezogen wird.
function hinweisZeigen(an) {
  const el = $("sp-regelhinweis");
  el.textContent = an ? EN_PASSANT_TEXT : "";
  el.hidden = !an;
}

function beiAuswahl(feld) {
  let an = false;
  if (sitz && !gesperrt() && regelhinweiseAn(store.get())) {
    const { aktiv, chess } = sitz;
    const figur = chess.get(feld);
    an = !!figur && figur.type === "p" && figur.color === aktiv.farbe && spielerAmZug(aktiv, chess) && !ende(chess, aktiv) && kannEnPassant(chess, feld);
  }
  hinweisZeigen(an);
}

function beiZug(orig, dest) {
  if (!sitz || gesperrt()) return rendern();
  const { chess } = sitz;
  const kandidaten = chess.moves({ verbose: true }).filter((m) => m.from === orig && m.to === dest);
  if (!kandidaten.length) return rendern();
  if (kandidaten.some((m) => m.promotion)) {
    cg.set({ movable: { color: undefined } });
    askPromotion(toColor(chess.turn()), (piece) => zugVersuchen(orig + dest + piece));
    return;
  }
  zugVersuchen(orig + dest);
}

async function zugVersuchen(uci) {
  const s = sitz;
  const { aktiv, chess } = s;
  if (aktiv.warnung && aktiv.modus !== "grundmatt") {
    s.pruefen = true;
    sperreBrettOhneRueckblick();
    const test = new Chess(chess.fen());
    zugAnwenden(test, uci);
    let urteil;
    try {
      urteil = await pruefeZug(test, getEngine());
    } catch (err) {
      urteil = { warnen: false };
    }
    if (sitz !== s) return;
    s.pruefen = false;
    if (urteil.warnen) {
      aktiv.warnungen += 1;
      speichern();
      s.wartetWarnung = true;
      s.offenerZug = uci;
      statusAktualisieren();
      $("sp-warnung-text").textContent = urteil.text;
      $("sp-warnung").hidden = false;
      return;
    }
  }
  spielerZug(uci);
}

function spielerZug(uci) {
  const s = sitz;
  zugAnwenden(s.chess, uci);
  s.aktiv.zuege.push(uci);
  speichern();
  rendern();
  if (!pruefeEnde()) computerZug();
}

// ---------- Zug des Computers ----------

function warte(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function computerZug() {
  const s = sitz;
  if (!s || s.denkt) return;
  s.denkt = true;
  s.fehler = false;
  $("sp-fehler").hidden = true;
  rendern();
  const { aktiv, chess } = s;
  const t0 = performance.now();
  let zug;
  try {
    const legal = legaleUci(chess);
    const r = await spieleZug(getEngine(), aktiv.stufe, { fen: aktiv.startFen, moves: aktiv.zuege, legal });
    zug = r.zug;
  } catch (err) {
    if (sitz !== s) return;
    s.denkt = false;
    s.fehler = true;
    $("sp-fehler-text").textContent = err && err.message ? err.message : UNAVAILABLE_TEXT;
    $("sp-fehler").hidden = false;
    rendern();
    return;
  }
  const mindest = aktiv.modus === "grundmatt" ? GRUNDMATT_MS : stufeDaten(aktiv.stufe).minMs;
  const rest = mindest - (performance.now() - t0);
  if (rest > 0) await warte(rest);
  if (sitz !== s || s.token < 0) return;
  s.denkt = false;
  zugAnwenden(s.chess, zug);
  aktiv.zuege.push(zug);
  speichern();
  rendern();
  pruefeEnde();
}

// ---------- Knöpfe im Lauf ----------

function laufEvents() {
  $("sp-warn-aendern").addEventListener("click", () => {
    if (!sitz) return;
    sitz.wartetWarnung = false;
    sitz.offenerZug = null;
    $("sp-warnung").hidden = true;
    rendern();
  });
  $("sp-warn-trotzdem").addEventListener("click", () => {
    if (!sitz || !sitz.offenerZug) return;
    const uci = sitz.offenerZug;
    sitz.aktiv.trotzdem += 1;
    sitz.wartetWarnung = false;
    sitz.offenerZug = null;
    $("sp-warnung").hidden = true;
    spielerZug(uci);
  });
  $("sp-btn-nochmal").addEventListener("click", () => {
    if (!sitz) return;
    sitz.fehler = false;
    $("sp-fehler").hidden = true;
    computerZug();
  });
  $("sp-btn-zurueck").addEventListener("click", () => {
    if (!sitz || gesperrt()) return;
    if (zuruecknehmen(sitz.aktiv)) {
      sitz.chess = stellung(sitz.aktiv);
      speichern();
      rendern();
    }
  });
  $("sp-btn-aufgeben").addEventListener("click", () => {
    $("sp-aufgeben-frage").hidden = false;
  });
  $("sp-btn-aufgeben-nein").addEventListener("click", () => {
    $("sp-aufgeben-frage").hidden = true;
  });
  $("sp-btn-aufgeben-ja").addEventListener("click", () => {
    if (!sitz) return;
    $("sp-aufgeben-frage").hidden = true;
    sitz.aktiv.aufgegeben = true;
    pruefeEnde();
  });
}

// ---------- Ende ----------

function fact(dl, name, wert) {
  const row = document.createElement("div");
  const dt = document.createElement("dt");
  dt.textContent = name;
  const dd = document.createElement("dd");
  dd.textContent = wert;
  row.append(dt, dd);
  dl.appendChild(row);
}

const AUSGANG_TEXT = { gewonnen: "gewonnen", remis: "remis", verloren: "verloren" };

function zeigeEnde() {
  letzteUngesehen = false;
  zeige("sp-ende");
  const e = letzte.eintrag;
  const grundmatt = e.modus === "grundmatt";
  $("sp-ende-titel").textContent = grundmatt ? "Übung beendet" : "Partie beendet";
  if (grundmatt) {
    $("sp-ende-text").textContent = e.matt
      ? `Matt gesetzt in ${e.mattIn} Zügen.`
      : `Kein Matt: ${e.grund === "Aufgabe" ? "aufgegeben" : e.grund === "Matt" ? "Matt gegen dich" : e.grund}.`;
  } else {
    $("sp-ende-text").textContent = endeText({ ergebnis: e.ergebnis, grund: e.grund }, e.farbe);
  }
  const dl = $("sp-ende-fakten");
  dl.innerHTML = "";
  fact(dl, "Ergebnis", AUSGANG_TEXT[e.ausgang]);
  fact(dl, "Grund", e.grund);
  fact(dl, "Meine Farbe", farbName(e.farbe));
  fact(dl, "Stufe", grundmatt ? "8 (Verteidigung)" : stufenName(e.stufe));
  fact(dl, "Meine Züge", String(e.zuege));
  if (grundmatt) fact(dl, "Referenz", `höchstens ${GRUNDMATT[e.art].referenz} Züge bis zum Matt`);
  if (e.modus === "partie" || e.modus === "vorteil" || e.modus === "fortsetzung") fact(dl, "Patzer-Warnung", e.warnung ? `an (${e.warnungen}x angezeigt, ${e.trotzdem}x Trotzdem)` : "aus");
  $("sp-ende-ansehen").onclick = (ev) => {
    ev.preventDefault();
    try {
      ladePgn(e.pgn, { farbe: e.farbe });
      location.hash = "#/einstellungen/brett";
    } catch (err) {
      meldung("sp-ende-meldung", "Die Partie konnte nicht ins Brett geladen werden.");
    }
  };
  $("sp-ende-pgn").onclick = async () => {
    try {
      await navigator.clipboard.writeText(e.pgn);
      meldung("sp-ende-meldung", "PGN kopiert.");
    } catch (err) {
      meldung("sp-ende-meldung", "Kopieren ist hier nicht möglich.");
    }
  };
  const rb = $("sp-ende-rueckblick");
  rb.hidden = grundmatt;
  $("sp-ende-rueckblick-link").setAttribute("href", `#/spielen/rueckblick/${e.id}`);
  const neu = $("sp-ende-neu");
  neu.textContent = { partie: "Neue Partie", vorteil: "Neue Übung", grundmatt: "Nächste Übung", fortsetzung: "Neue Partie" }[e.modus];
  neu.setAttribute("href", { partie: "#/spielen/partie", vorteil: "#/spielen/vorteil", grundmatt: "#/lernen/endspiel/grundmatt", fortsetzung: "#/spielen/partie" }[e.modus]);
  meldung("sp-ende-meldung", "");
}

// ---------- Start ----------

export function initSpielen() {
  setupEvents();
  vorteilEvents();
  grundmattEvents();
  laufEvents();
  $("sp-btn-fortsetzen").addEventListener("click", () => {
    location.hash = "#/spielen/lauf";
  });
  $("sp-btn-verwerfen").addEventListener("click", () => {
    $("sp-verwerfen-frage").hidden = false;
  });
  $("sp-btn-verwerfen-nein").addEventListener("click", () => {
    $("sp-verwerfen-frage").hidden = true;
  });
  $("sp-btn-verwerfen-ja").addEventListener("click", verwerfen);
  document.addEventListener("daten-geaendert", () => {
    sitz = null;
  });
  // Nach einem App-Wechsel: Ist der Computer am Zug und denkt nicht (etwa weil die Engine im Hintergrund
  // beendet wurde), wird der Zug nachgeholt.
  document.addEventListener("visibilitychange", () => {
    if (document.hidden || !sitz || location.hash !== "#/spielen/lauf") return;
    if (sitz.denkt || sitz.pruefen || sitz.wartetWarnung || sitz.fehler) return;
    if (ende(sitz.chess, sitz.aktiv) || spielerAmZug(sitz.aktiv, sitz.chess)) return;
    computerZug();
  });
}

export { uciMove, ausgang, spielerZuege };
