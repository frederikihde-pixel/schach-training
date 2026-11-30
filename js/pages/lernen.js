// Seite "Lernen": drei Karten (Eröffnung, Mittelspiel, Endspiel) unter dem Rätsel-Training, und die Bereichsseiten mit der
// Liste der Schritte. Rechenlogik in js/lernpfad.js; die Lektionen-Liste steht in data/lektionen/index.json.
import { store } from "../storage.js";
import { BEREICHE, bereichTitel, schritteFuer, schrittStatus, naechsterSchrittImBereich, kartenStand, bereichStandZeile, themenImBereich, themenTreffer } from "../lernpfad.js";
import { themaZeile } from "../ui/thema-zeile.js";

const $ = (id) => document.getElementById(id);
const INDEX_URL = "data/lektionen/index.json";

let indexPromise = null;
let indexListe = [];
let indexFertig = false;

export const lektionenIndexGeladen = () => indexFertig;
export const lektionenIndexListe = () => indexListe;

// Liste der Lektionen (ohne Inhalt). Ohne lesbare Datei bleibt die Liste leer; die Seite funktioniert dann trotzdem.
export function ladeLektionenIndex() {
  indexPromise ||= fetch(INDEX_URL)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .then((j) => {
      indexListe = Array.isArray(j.lektionen) ? j.lektionen : [];
      indexFertig = true;
      return indexListe;
    })
    .catch(() => {
      indexPromise = null;
      return indexListe;
    });
  return indexPromise;
}

export function schritteGesamt() {
  return indexListe;
}

// ---------- Karten auf der Seite Lernen ----------

function zeichneKarten() {
  const state = store.get();
  for (const b of BEREICHE) {
    const el = $(`lernen-stand-${b.id}`);
    if (el) el.textContent = kartenStand(state, schritteFuer(b.id, indexListe));
  }
}

export function onShowLernenKarten() {
  zeichneKarten();
  ladeLektionenIndex().then(zeichneKarten);
}

// ---------- Bereichsseite ----------

let aktuellerBereich = null;

export function fuehreSchrittAus(s) {
  if (s.art === "lektion") location.hash = `#/lernen/lektion/${s.lektionId}`;
  else if (s.art === "grundmatt") location.hash = "#/lernen/endspiel/grundmatt";
  else if (s.art === "sicherheit") location.hash = "#/lernen/mittelspiel/sicherheit";
  else if (s.art === "entwicklung") location.hash = "#/lernen/eroeffnung/entwicklung";
  else if (s.art === "uebung") location.hash = `#/lernen/uebung/${s.thema}`;
}

function zeichneBereich() {
  const bereich = aktuellerBereich;
  if (!bereich) return;
  const state = store.get();
  const schritte = schritteFuer(bereich, indexListe);
  $("bereich-stand").textContent = kartenStand(state, schritte);
  const liste = $("bereich-schritte");
  liste.replaceChildren();
  const naechster = naechsterSchrittImBereich(state, schritte);
  for (const s of schritte) {
    const st = schrittStatus(state, s);
    const li = document.createElement("li");
    const knopf = document.createElement("button");
    knopf.type = "button";
    knopf.className = "schritt";
    knopf.dataset.schritt = s.id;
    const titel = document.createElement("span");
    titel.textContent = s.titel;
    const wort = document.createElement("span");
    wort.className = "schritt-status";
    wort.textContent = st.wort;
    knopf.append(titel, " ", wort);
    if (naechster && s.id === naechster.id) knopf.setAttribute("data-empfohlen", "");
    knopf.addEventListener("click", () => fuehreSchrittAus(s));
    li.append(knopf);
    liste.append(li);
  }
  const haupt = $("bereich-weiter");
  const hinweis = $("bereich-hinweis");
  const zusatz = bereich === "eroeffnung" ? " Ein festes Eröffnungssystem folgt später." : "";
  if (!schritte.length) {
    haupt.hidden = true;
    hinweis.textContent = "Hier gibt es noch keine Schritte. Sie kommen später dazu." + zusatz;
  } else if (naechster) {
    haupt.hidden = false;
    haupt.textContent = `Weiter: ${naechster.titel}`;
    haupt.onclick = () => fuehreSchrittAus(naechster);
    hinweis.textContent = "Du kannst jeden Schritt frei öffnen. Der Hauptknopf zeigt nur den nächsten." + zusatz;
  } else {
    haupt.hidden = true;
    hinweis.textContent = "Alle Schritte sind erledigt. Du kannst jeden wieder öffnen." + zusatz;
  }
}

export function onShowBereich(path) {
  aktuellerBereich = path.split("/")[1];
  $("bereich-schritte").replaceChildren();
  zeichneBereich();
  ladeLektionenIndex().then(zeichneBereich);
}

export function initLernen() {
  for (const b of BEREICHE) {
    const a = $(`lernen-karte-${b.id}`);
    if (a) a.querySelector("strong").textContent = bereichTitel(b.id);
  }
}

// ---------- Eine Lektion laden ----------

const lektionen = new Map(); // id -> Promise<Lektion>

// Lädt data/lektionen/<datei> laut Index. Wirft, wenn es die Lektion nicht gibt oder die Datei nicht lesbar ist.
export async function ladeLektion(id) {
  const liste = await ladeLektionenIndex();
  const eintrag = liste.find((e) => e.id === id);
  if (!eintrag) throw new Error("Diese Lektion gibt es nicht.");
  if (!lektionen.has(id)) {
    lektionen.set(
      id,
      fetch(`data/lektionen/${eintrag.datei}`)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json();
        })
        .catch((e) => {
          lektionen.delete(id);
          throw e;
        }),
    );
  }
  return lektionen.get(id);
}

// ---------- Abschnitt "Lernen" auf der Seite Fortschritt ----------

function zeichneFortschritt() {
  const liste = $("fl-liste");
  if (!liste) return;
  const state = store.get();
  liste.replaceChildren();
  for (const b of BEREICHE) {
    const li = document.createElement("li");
    li.className = "fl-zeile";
    const name = document.createElement("strong");
    name.textContent = b.titel;
    const text = document.createElement("span");
    text.textContent = bereichStandZeile(state, b.id, indexListe);
    li.append(name, text);
    liste.append(li);
  }
  const je = themenTreffer(state, [...themenImBereich("mittelspiel", indexListe), ...themenImBereich("endspiel", indexListe)]).je;
  const themen = $("fl-themen");
  themen.replaceChildren();
  $("fl-themen-leer").hidden = je.length > 0;
  for (const t of je) {
    const li = document.createElement("li");
    li.append(themaZeile(t.tag, { zusatz: `${t.ok} von ${t.n} richtig` }));
    themen.append(li);
  }
}

export function onShowLernenFortschritt() {
  zeichneFortschritt();
  ladeLektionenIndex().then(zeichneFortschritt);
}
