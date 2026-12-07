// Seite "Fortschritt > Woran du arbeiten solltest": zeigt die Rechnung aus js/auswertung.js. Texte und Zahlen kommen von dort.
import { store } from "../storage.js";
import { stufenName } from "../stufen.js";
import { datenbasis, standText, arbeitsfelder, KEIN_FELD_TEXT, fehlerOrte, ursachenVerteilung, ergebnisse, entwicklung, eroeffnungQuoten, ehrlicherHinweis, LETZTE_PARTIEN } from "../auswertung.js";

const $ = (id) => document.getElementById(id);
const komma = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");
const prozent = (x) => `${Math.round(x * 100)} %`;

function el(name, text = null, cls = null) {
  const e = document.createElement(name);
  if (text !== null) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}

function zeile(dl, name, wert) {
  const row = el("div");
  row.append(el("dt", name), el("dd", wert));
  dl.append(row);
}

function hinweis(box, text) {
  if (text) box.append(el("p", text, "muted"));
}

function renderFelder(basis) {
  const box = $("aw-felder");
  box.innerHTML = "";
  if (basis.stand === "zu_wenig") {
    box.append(el("p", standText(basis), "heute-text"));
    return;
  }
  const liste = arbeitsfelder(basis);
  if (!liste.length) box.append(el("p", KEIN_FELD_TEXT, "heute-text"));
  for (const f of liste) {
    const karte = el("section", null, "aw-feld");
    karte.dataset.feld = f.id;
    karte.append(el("h3", f.titel, "aw-feld-titel"), el("p", f.satz));
    const knoepfe = el("div", null, "aw-knoepfe");
    for (const k of f.knoepfe) {
      const a = el("a", k.text, "btn-link");
      a.href = k.hash;
      knoepfe.append(a);
    }
    karte.append(knoepfe);
    box.append(karte);
  }
  hinweis(box, standText(basis));
}

function renderOrte(basis) {
  const dl = $("aw-orte");
  dl.innerHTML = "";
  const o = fehlerOrte(basis);
  const namen = { eroeffnung: "Eröffnung (Zug 1 bis 10)", mittelspiel: "Mittelspiel", endspiel: "Endspiel (wenige Figuren)" };
  for (const [k, v] of Object.entries(o.phasen)) zeile(dl, namen[k], `${komma(v.patzer)} Patzer, ${komma(v.fehler)} Fehler je Partie`);
  const ep = $("aw-erster");
  ep.textContent = o.erstePatzer ? `Dein erster Patzer kommt im Mittel in Zug ${Math.round(o.erstePatzer.mittel)} (aus ${o.erstePatzer.partien} ${o.erstePatzer.partien === 1 ? "Partie" : "Partien"} mit Patzer).` : "In diesen Partien gab es keinen Patzer.";
}

// Einfache Balken: Länge und Zahl daneben, sodass man sie auch ohne Farbe lesen kann.
function renderUrsachen(basis) {
  const box = $("aw-ursachen");
  box.innerHTML = "";
  const v = ursachenVerteilung(basis);
  for (const u of v.liste) {
    const zeileEl = el("div", null, "aw-balken-zeile");
    const kopf = el("div", null, "aw-balken-kopf");
    kopf.append(el("span", u.text), el("strong", `${komma(u.jePartie ?? 0)} je Partie (${u.anzahl})`));
    const spur = el("div", null, "aw-balken-spur");
    const fuell = el("div", null, "aw-balken-fuell");
    fuell.style.width = v.hoechstens > 0 ? `${Math.round(((u.jePartie ?? 0) / v.hoechstens) * 100)}%` : "0%";
    spur.append(fuell);
    zeileEl.append(kopf, spur);
    box.append(zeileEl);
  }
}

function renderErgebnisse(basis) {
  const e = ergebnisse(basis);
  const dl = $("aw-ergebnisse");
  dl.innerHTML = "";
  const text = (x) => `${x.gewonnen} gewonnen, ${x.remis} remis, ${x.verloren} verloren`;
  for (const f of e.farbe) zeile(dl, `${f.text} (${f.n} ${f.n === 1 ? "Partie" : "Partien"})`, text(f));
  for (const s of e.stufen) zeile(dl, `${stufenName(s.stufe)} (${s.n} ${s.n === 1 ? "Partie" : "Partien"})`, text(s));
  $("aw-ergebnisse-hinweis").textContent = e.stand === "sicher" ? "" : "Das sind noch wenige Partien. Die Zahlen sind nicht sicher.";
}

function renderEntwicklung(basis) {
  const t = $("aw-entwicklung");
  const e = entwicklung(basis);
  t.textContent = e ? e.text : "Die Entwicklung erscheint ab 10 Partien mit Rückblick.";
}

function renderEroeffnung(basis) {
  const dl = $("aw-eroeffnung");
  dl.innerHTML = "";
  const q = eroeffnungQuoten(basis);
  for (const x of q) zeile(dl, x.text, x.von ? `in ${x.ja} von ${x.von} Partien (${prozent(x.ja / x.von)})` : "zu wenig Daten");
}

export function renderAuswertung() {
  const sp = store.get().spielen;
  const warnung = $("aw-gruppe").value === "mit";
  const basis = datenbasis(sp, { warnung });
  $("aw-basis").textContent = `Es zählen die letzten ${LETZTE_PARTIEN} Partien der gewählten Gruppe. Mit Rückblick: ${basis.n}.`;
  renderFelder(basis);
  renderOrte(basis);
  renderUrsachen(basis);
  renderErgebnisse(basis);
  renderEntwicklung(basis);
  renderEroeffnung(basis);
}

export function onShowAuswertung() {
  renderAuswertung();
}

export function initAuswertung() {
  const hn = $("aw-hinweis-liste");
  for (const s of ehrlicherHinweis) hn.append(el("li", s));
  $("aw-gruppe").addEventListener("change", renderAuswertung);
  document.addEventListener("daten-geaendert", () => {
    if (!$("page-auswertung").hidden) renderAuswertung();
  });
}
