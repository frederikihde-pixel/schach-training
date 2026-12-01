// Seite "Rückblick": Fortschritt der Analyse, Liste der Fehler, Brett mit der Stelle (gleiches Brett und gleiche
// Designs wie der Rest der App), Erklärung und "Als Rätsel üben".
import { Chess } from "../../vendor/chess.js/chess.js";
import { Chessground } from "../../vendor/chessground/chessground.min.js";
import { store } from "../storage.js";
import { rueckblick } from "../rueckblick.js";
import { ART_TEXT, PHASE_TEXT } from "../analyse.js";
import { raetselFuerEintrag } from "../eigene.js";
import { dayKey } from "../leitner.js";
import { keepBoundsFresh, toColor } from "../ui/board-util.js";
import { SAETZE, SATZ_IDS, vorsatzZeile, vorschlag, waehleVorsatz } from "../vorsatz.js";
import { stufenName } from "../stufen.js";
import { farbName } from "../partie.js";
import { datumText } from "./partien-liste.js";
import { startEigenesRaetsel } from "./taktik.js";
import { fortsetzungAktiv, starteFortsetzung } from "../fortsetzung.js";
import { eroeffnungsCheck } from "../eroeffnungscheck.js";
import { mitSitzungsFrage } from "../ui/sitzung-frage.js";
import { ANTWORTEN, SICHTBAR, musterText, reihenfolge, setzeEinschaetzung, vergleichText, wendepunkt, zaehleUrsachen } from "../fokus.js";

const $ = (id) => document.getElementById(id);

let aktuelleId = null;
let cg = null;
let index = 0; // Eintrag in der Detailansicht
let nachZug = false;
let ordnung = []; // Indizes der Einträge in der angezeigten Reihenfolge (Patzer, verpasste Chance, Fehler)
let wende = null;
let vorFenAktuell = null; // Stellung vor dem Zug des gerade gezeigten Eintrags
let gewaehlt = null; // im Rückblick ausgewählter Vorsatz (noch nicht übernommen)

function spiel(id) {
  const sp = store.get().spielen;
  return sp.partien.find((p) => p.id === id) || sp.versuche.find((p) => p.id === id) || null;
}

function teile(show) {
  for (const id of ["rb-frage", "rb-fortschritt", "rb-fehler", "rb-andere", "rb-ergebnis", "rb-detail"]) $(id).hidden = !show.includes(id);
}

const AUSGANG = { gewonnen: "gewonnen", remis: "remis", verloren: "verloren" };

// ---------- Einstieg ----------

export function zeigeRueckblick(id) {
  aktuelleId = id;
  const p = spiel(id);
  $("rb-btn-liste").hidden = false;
  if (!p || p.modus === "grundmatt") {
    $("rb-kopf").textContent = "Diese Partie gibt es nicht mehr oder sie lässt sich nicht analysieren.";
    teile([]);
    return;
  }
  $("rb-kopf").textContent = `${datumText(p.datum)}, ${stufenName(p.stufe)}, ${farbName(p.farbe)}, ${AUSGANG[p.ausgang]}`;
  const fertig = rueckblick.eintrag(id);
  if (fertig) return zeigeErgebnis(fertig);
  const st = rueckblick.status();
  if (st && st.id !== id) {
    teile(["rb-andere"]);
    $("rb-andere-link").setAttribute("href", `#/spielen/rueckblick/${st.id}`);
    return;
  }
  // Noch nicht analysiert: erst die Frage "Woran lag es für dich?", dann beginnt die Analyse (der Nutzer hat den Rückblick selbst geöffnet).
  if (!st && (p.einschaetzung ?? null) === null) return zeigeFrage();
  rueckblick.starte({ id, pgn: p.pgn, farbe: p.farbe });
  zeigeFortschritt();
}

function zeigeFrage() {
  teile(["rb-frage"]);
  const box = $("rb-antworten");
  box.innerHTML = "";
  for (const a of ANTWORTEN) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = a.text;
    if (a.id === "uebersprungen") b.className = "btn-quiet";
    b.addEventListener("click", () => antworte(a.id));
    box.appendChild(b);
  }
}

function antworte(wert) {
  const id = aktuelleId;
  store.update((d) => {
    setzeEinschaetzung(d, id, wert);
  });
  const p = spiel(id);
  rueckblick.starte({ id, pgn: p.pgn, farbe: p.farbe });
  zeigeFortschritt();
}

function zeigeFortschritt() {
  const st = rueckblick.status();
  if (!st || st.id !== aktuelleId) return;
  if (st.fehler && !st.laeuft) {
    teile(["rb-fortschritt", "rb-fehler"]);
    $("rb-fehler-text").textContent = `Die Analyse wurde unterbrochen (${st.fehler}). Sie kann bei Stellung ${st.fertig + 1} von ${st.gesamt} weitergehen.`;
  } else {
    teile(["rb-fortschritt"]);
  }
  if (st.zweite && st.fertig >= st.gesamt) {
    const n = st.zweite.gesamt;
    $("rb-fortschritt-text").textContent = `Prüfe ${n} ${n === 1 ? "markierten Zug" : "markierte Züge"} genauer (${st.zweite.fertig} von ${n})`;
    $("rb-balken").max = Math.max(1, n);
    $("rb-balken").value = st.zweite.fertig;
    return;
  }
  $("rb-fortschritt-text").textContent = `Stellung ${Math.min(st.fertig + 1, st.gesamt)} von ${st.gesamt}`;
  $("rb-balken").max = st.gesamt;
  $("rb-balken").value = st.fertig;
}

// ---------- Ergebnis ----------

function zeigeErgebnis(a) {
  teile(["rb-ergebnis"]);
  const s = a.summe;
  const p = spiel(aktuelleId);
  $("rb-ausgang").textContent = p ? `Ergebnis: ${AUSGANG[p.ausgang]}${p.grund ? ` (${p.grund})` : ""}` : "";
  wende = wendepunkt(a);
  $("rb-wende").textContent = wende.text;
  $("rb-btn-wende").hidden = wende.index < 0;
  const ursachen = zaehleUrsachen(a.eintraege);
  $("rb-muster").textContent = musterText(ursachen);
  const vergleich = p ? vergleichText(p.einschaetzung ?? null, ursachen) : null;
  $("rb-vergleich").hidden = !vergleich;
  $("rb-vergleich").textContent = vergleich || "";
  $("rb-zusammen").textContent = `${s.patzer} ${s.patzer === 1 ? "Patzer" : "Patzer"}, ${s.fehler} ${s.fehler === 1 ? "Fehler" : "Fehler"}, ${s.chancen} verpasste ${s.chancen === 1 ? "Chance" : "Chancen"}`;
  const leer = $("rb-leer");
  leer.hidden = a.eintraege.length > 0;
  leer.textContent = "Die Analyse hat keine groben Fehler gefunden. Kleine Ungenauigkeiten zeigt sie nicht an.";
  const ul = $("rb-liste");
  ul.innerHTML = "";
  ordnung = reihenfolge(a.eintraege);
  ordnung.forEach((i, pos) => {
    const e = a.eintraege[i];
    const li = document.createElement("li");
    li.hidden = pos >= SICHTBAR;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "rb-eintrag";
    const titel = document.createElement("strong");
    titel.textContent = `Zug ${e.nr}: ${e.san} (${ART_TEXT[e.art]})`;
    const sub = document.createElement("span");
    sub.textContent = e.text;
    b.append(titel, sub);
    b.addEventListener("click", () => zeigeDetail(i));
    li.appendChild(b);
    ul.appendChild(li);
  });
  const vz = p ? vorsatzZeile(p.vorsatzAus || null, a) : null;
  $("rb-vorsatz-zeile").hidden = !vz;
  $("rb-vorsatz-zeile").textContent = vz || "";
  zeigeCheck(a);
  zeigeVorsatz(a, p);
  const mehr = $("rb-btn-mehr");
  mehr.hidden = ordnung.length <= SICHTBAR;
  mehr.setAttribute("aria-expanded", "false");
  mehr.textContent = `Weitere ${ordnung.length - SICHTBAR} anzeigen`;
}

// Eröffnungs-Check: vier Prüfungen der ersten Züge, aus den Zügen berechnet (ohne Engine). Nur bei Partien aus der Grundstellung.
function zeigeCheck(a) {
  const c = eroeffnungsCheck(a.startFen, a.zuegeUci, a.farbe);
  $("rb-check").hidden = !c.anwendbar;
  const dl = $("rb-check-liste");
  dl.innerHTML = "";
  for (const p of c.punkte) {
    const row = document.createElement("div");
    const dt = document.createElement("dt");
    dt.textContent = p.text;
    const dd = document.createElement("dd");
    dd.textContent = p.ja ? "ja" : "nein";
    row.append(dt, dd);
    dl.appendChild(row);
  }
  $("rb-check-kurz").hidden = !c.kurz;
}

// Auswahl des Vorsatzes: vorausgewählt ist der Vorschlag zur häufigsten Ursache (oder der schon übernommene Vorsatz).
function zeigeVorsatz(a, p) {
  const schon = p && p.vorsatz && SAETZE[p.vorsatz.satz] ? p.vorsatz.satz : null;
  gewaehlt = schon || vorschlag(a);
  const box = $("rb-vorsatz-liste");
  box.innerHTML = "";
  for (const id of SATZ_IDS) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.satz = id;
    b.textContent = SAETZE[id].satz;
    b.setAttribute("aria-pressed", String(id === gewaehlt));
    b.addEventListener("click", () => {
      gewaehlt = id;
      for (const x of box.children) x.setAttribute("aria-pressed", String(x.dataset.satz === id));
      $("rb-vorsatz-status").textContent = "";
    });
    box.appendChild(b);
  }
  $("rb-vorsatz-status").textContent = schon ? `Übernommen für die nächste Partie: ${SAETZE[schon].kurz}.` : "";
}

function speichereVorsatz(satz) {
  const a = rueckblick.eintrag(aktuelleId);
  if (!a) return;
  store.update((d) => {
    waehleVorsatz(d, aktuelleId, satz, a);
  });
  $("rb-vorsatz-status").textContent = satz ? `Übernommen für die nächste Partie: ${SAETZE[satz].kurz}.` : "Kein Vorsatz für die nächste Partie.";
}

function mehrUmschalten() {
  const offen = $("rb-btn-mehr").getAttribute("aria-expanded") !== "true";
  [...$("rb-liste").children].forEach((li, pos) => {
    li.hidden = !offen && pos >= SICHTBAR;
  });
  $("rb-btn-mehr").setAttribute("aria-expanded", String(offen));
  $("rb-btn-mehr").textContent = offen ? "Weniger anzeigen" : `Weitere ${ordnung.length - SICHTBAR} anzeigen`;
}

// Das Brett wird bei jedem Öffnen der Detailansicht neu aufgebaut, wenn die Seite sichtbar ist. Eine Brettgröße, die
// Chessground gemerkt hat, während die Seite versteckt war, ergäbe sonst falsch berechnete Pfeile.
function baueBrett(farbe) {
  if (cg) {
    cg.destroy();
    cg = null;
    $("rb-board").className = "board";
    $("rb-board").innerHTML = "";
  }
  cg = Chessground($("rb-board"), {
    coordinates: true,
    viewOnly: true,
    disableContextMenu: true,
    blockTouchScroll: false,
    highlight: { lastMove: true, check: true },
    animation: { enabled: false },
    drawable: { enabled: false, visible: true },
  });
  keepBoundsFresh($("rb-board"), () => cg);
  void farbe;
  return cg;
}

function zeigeDetail(i) {
  const a = rueckblick.eintrag(aktuelleId);
  if (!a || !a.eintraege[i]) return;
  index = i;
  nachZug = false;
  teile(["rb-detail"]);
  baueBrett(a.farbe);
  zeichneDetail();
  window.scrollTo(0, 0);
}

function zeichneDetail() {
  const a = rueckblick.eintrag(aktuelleId);
  const e = a.eintraege[index];
  const c = new Chess(a.startFen);
  for (const u of a.zuegeUci.slice(0, e.ply)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const vorFen = c.fen();
  vorFenAktuell = vorFen;
  c.move({ from: e.uci.slice(0, 2), to: e.uci.slice(2, 4), promotion: e.uci[4] });
  const nachFen = c.fen();
  const fen = nachZug ? nachFen : vorFen;
  const aktuell = new Chess(fen);
  cg.state.dom.bounds.clear();
  cg.set({
    fen,
    orientation: a.farbe === "w" ? "white" : "black",
    turnColor: toColor(aktuell.turn()),
    check: aktuell.isCheck() ? toColor(aktuell.turn()) : false,
    lastMove: nachZug ? [e.uci.slice(0, 2), e.uci.slice(2, 4)] : undefined,
    viewOnly: true,
  });
  cg.setAutoShapes(
    nachZug
      ? []
      : [
          { orig: e.uci.slice(0, 2), dest: e.uci.slice(2, 4), brush: "red" },
          { orig: e.best.slice(0, 2), dest: e.best.slice(2, 4), brush: "green" },
        ],
  );
  $("rb-detail-titel").textContent = `Zug ${e.nr}: ${e.san}`;
  $("rb-detail-art").textContent = `${ART_TEXT[e.art]}, ${PHASE_TEXT[e.phase]}`;
  $("rb-legende").textContent = nachZug ? "So stand es nach deinem Zug." : `Rot: dein Zug (${e.san}). Grün: besserer Zug (${e.bestSan}).`;
  $("rb-text").textContent = e.text;
  $("rb-btn-vor").disabled = !nachZug;
  $("rb-btn-nach").disabled = nachZug;
  const pos = ordnung.indexOf(index);
  $("rb-btn-zurueck-stelle").disabled = pos <= 0;
  $("rb-btn-weiter-stelle").disabled = pos < 0 || pos >= ordnung.length - 1;
  $("rb-meldung").textContent = "";
  $("rb-neu-frage").hidden = true;
}

function alsRaetsel() {
  const a = rueckblick.eintrag(aktuelleId);
  const e = a.eintraege[index];
  const meldung = (t) => {
    $("rb-meldung").textContent = t;
  };
  mitSitzungsFrage("Rätsel üben", () => {
    let p = null;
    store.update((d) => {
      p = raetselFuerEintrag(d, a, e, { today: dayKey(store.now()), nowIso: store.now().toISOString() });
    });
    if (!p) return meldung("Für diese Stelle gibt es kein eindeutiges Rätsel: Mehrere Züge sind etwa gleich gut, oder es gab keinen Zug des Gegners davor.");
    startEigenesRaetsel(p);
  });
}

// "Ab hier neu spielen": neue Partie gegen den Computer aus der Stellung vor diesem Zug (Farbe und Stufe wie in der Partie).
function neuSpielen(ersetzen = false) {
  const a = rueckblick.eintrag(aktuelleId);
  const p = spiel(aktuelleId);
  const e = a && a.eintraege[index];
  if (!a || !p || !e || !vorFenAktuell) return;
  const aktiv = fortsetzungAktiv({ partie: p, analyse: a, eintrag: e, vorFen: vorFenAktuell, now: store.now() });
  let ok = false;
  store.update((d) => {
    ok = starteFortsetzung(d, aktiv, { ersetzen });
  });
  if (!ok) {
    $("rb-neu-frage").hidden = false;
    return;
  }
  location.hash = "#/spielen/lauf";
}

// ---------- Ereignisse ----------

export function initRueckblick() {
  $("rb-btn-vor").addEventListener("click", () => {
    nachZug = false;
    zeichneDetail();
  });
  $("rb-btn-nach").addEventListener("click", () => {
    nachZug = true;
    zeichneDetail();
  });
  $("rb-btn-zurueck-stelle").addEventListener("click", () => zeigeDetail(ordnung[Math.max(0, ordnung.indexOf(index) - 1)]));
  $("rb-btn-weiter-stelle").addEventListener("click", () => zeigeDetail(ordnung[Math.min(ordnung.length - 1, ordnung.indexOf(index) + 1)]));
  $("rb-btn-mehr").addEventListener("click", mehrUmschalten);
  $("rb-vorsatz-ok").addEventListener("click", () => speichereVorsatz(gewaehlt));
  $("rb-vorsatz-nein").addEventListener("click", () => speichereVorsatz(null));
  $("rb-btn-wende").addEventListener("click", () => {
    if (wende && wende.index >= 0) zeigeDetail(wende.index);
  });
  $("rb-btn-liste").addEventListener("click", () => {
    const a = rueckblick.eintrag(aktuelleId);
    if (a) zeigeErgebnis(a);
  });
  $("rb-btn-raetsel").addEventListener("click", alsRaetsel);
  $("rb-btn-neu").addEventListener("click", () => neuSpielen(false));
  $("rb-neu-ja").addEventListener("click", () => neuSpielen(true));
  $("rb-neu-nein").addEventListener("click", () => {
    $("rb-neu-frage").hidden = true;
  });
  $("rb-btn-abbrechen").addEventListener("click", () => {
    rueckblick.abbrechen();
    location.hash = "#/fortschritt";
  });
  $("rb-btn-nochmal").addEventListener("click", () => {
    rueckblick.fortsetzen();
    zeigeFortschritt();
  });
  rueckblick.auf((e) => {
    if (e.id !== aktuelleId || location.hash !== `#/spielen/rueckblick/${aktuelleId}`) return;
    if (e.typ === "fertig") {
      const a = rueckblick.eintrag(aktuelleId);
      if (a) zeigeErgebnis(a);
    } else if (e.typ === "fortschritt" || e.typ === "pruefung" || e.typ === "fehler") zeigeFortschritt();
  });
  // Nach App-Wechsel oder Neuladen: unterbrochene Analyse fortsetzen
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) rueckblick.fortsetzen();
  });
}
