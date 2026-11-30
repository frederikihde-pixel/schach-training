// Tagessitzung (Anbindung an die Seiten): stellt die Rätsel zusammen, führt durch die Phasen und zeigt "Für heute erledigt".
// Die Regeln stehen in js/tagessitzung.js und docs/TAGESSITZUNG.md.
// Ablauf: (optional) neue Lektion -> Rätsel (in der Sitzung von taktik.aktiv, mit Etikett je Rätsel) -> (optional) kurzer
// Sicherheits-Check mit 3 Aufgaben -> "Für heute erledigt". Der Stand der Phase liegt in tagessitzung.lauf, die Rätsel in taktik.aktiv;
// nach einem Neuladen geht es an derselben Stelle mit denselben Rätseln weiter.
import { store } from "../storage.js";
import { dayKey, dueCards } from "../leitner.js";
import { empfohlenerSchritt } from "../lernpfad.js";
import { offeneRueckblicke } from "../rueckblick.js";
import { istGesehen } from "../lernen.js";
import { bereiteVor, baueListe, mehrUeben, CHECK_ANZAHL } from "../tagessitzung.js";
import { ladeLektionenIndex, fuehreSchrittAus } from "./lernen.js";
import { holeKandidaten, fortsetzenSitzung, startFromStatistik, startHappen } from "./taktik.js";
import { startKurzCheck } from "./sicherheit.js";
import { themaZeile } from "../ui/thema-zeile.js";
import { tageSeitLetzterPartie, PARTIE_PAUSE_TAGE } from "../heute.js";

const $ = (id) => document.getElementById(id);
const heute = () => dayKey(store.now());
const nowIso = () => store.now().toISOString();

// Stellt die Tagessitzung zusammen und startet sie. Wirft einen Fehler, wenn die Rätsel nicht geladen werden können.
export async function startTagessitzung({ ohneLektion = false } = {}) {
  const lektionen = await ladeLektionenIndex();
  const d = store.get();
  const tag = heute();
  const faellig = dueCards(d.taktik.karten, tag);
  const lern = empfohlenerSchritt(d, lektionen);
  const vor = bereiteVor(d, { heute: tag, faellig, lern, lektionen, ohneLektion });
  const [neuLernschritt, neuAllgemein, schwaeche] = await Promise.all([
    vor.lernThema ? holeKandidaten(vor.lernThema, vor.quoten.lernschritt) : [],
    holeKandidaten("", vor.groesse),
    vor.schwaecheTag ? holeKandidaten(vor.schwaecheTag, vor.quoten.schwaeche) : [],
  ]);
  const plan = baueListe(vor, { neuLernschritt, neuAllgemein, schwaeche });
  if (!plan.length) return false;
  store.update((x) => {
    x.taktik.aktiv = { typ: "sitzung", plan, index: 0, ergebnisse: [], filter: "", start: nowIso(), tag: { datum: tag, hinweis: vor.hinweis } };
    const ts = x.tagessitzung;
    ts.rueckstau = vor.rueckstau;
    if (vor.schwaecheTag) ts.schwaeche.push({ datum: tag, tag: vor.schwaecheTag });
    if (vor.lektion) ts.lektionDatum = tag;
    ts.lauf = {
      datum: tag,
      phase: vor.lektion ? "lektion" : "raetsel",
      lektion: vor.lektion,
      schwaeche: vor.schwaecheTag,
      check: vor.check ? { anzahl: CHECK_ANZAHL, status: "offen" } : null,
      hinweis: vor.hinweis,
      ergebnis: null,
    };
  });
  fortsetzen();
  return true;
}

// Macht an der Stelle weiter, an der die Tagessitzung stehen geblieben ist.
export function fortsetzen() {
  const d = store.get();
  const lauf = d.tagessitzung.lauf;
  if (lauf && lauf.phase === "check") return void startKurzCheck();
  if (lauf && lauf.phase === "lektion") {
    if (lauf.lektion && !istGesehen(d, lauf.lektion.id)) {
      location.hash = `#/lernen/lektion/${lauf.lektion.id}`;
      return;
    }
    store.update((x) => {
      x.tagessitzung.lauf.phase = "raetsel";
    });
  }
  fortsetzenSitzung();
}

function schliesse() {
  store.update((x) => {
    const lauf = x.tagessitzung.lauf;
    const e = (lauf && lauf.ergebnis) || { n: 0, ok: 0 };
    x.tagessitzung.erledigt.push({
      datum: heute(),
      n: e.n,
      ok: e.ok,
      lektion: lauf && lauf.lektion ? lauf.lektion.id : null,
      schwaeche: (lauf && lauf.schwaeche) || null,
      check: lauf && lauf.check && lauf.check.status === "fertig" ? { richtig: lauf.check.richtig, von: lauf.check.von } : null,
    });
    x.tagessitzung.lauf = null;
  });
  document.dispatchEvent(new CustomEvent("daten-geaendert"));
  location.hash = "#/heute/erledigt";
}

// ---------- Für heute erledigt ----------

let lektionenIndex = [];

function fakt(dl, name, wert) {
  const dt = document.createElement("dt");
  dt.textContent = name;
  const dd = document.createElement("dd");
  dd.textContent = wert;
  dl.append(dt, dd);
}

function zeichneMehr() {
  const d = store.get();
  const tage = tageSeitLetzterPartie(d, store.now());
  const liste = mehrUeben({
    lern: empfohlenerSchritt(d, lektionenIndex),
    partieNoetig: tage === null || tage >= PARTIE_PAUSE_TAGE,
    rueckblickOffen: offeneRueckblicke(d.spielen).length,
    faelligZahl: dueCards(d.taktik.karten, heute()).length,
  });
  const ul = $("te-mehr-liste");
  ul.replaceChildren();
  for (const m of liste) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "neben";
    b.textContent = m.text;
    b.addEventListener("click", () => {
      if (m.id === "wiederholungen") startHappen();
      else if (m.id === "sitzung") startFromStatistik("sitzung");
      else if (m.id === "lernschritt") fuehreSchrittAus(m.schritt);
      else if (m.id === "rueckblick") location.hash = "#/fortschritt";
      else location.hash = "#/spielen";
    });
    li.append(b);
    ul.append(li);
  }
}

function zeichneEnde() {
  const d = store.get();
  const eintrag = [...d.tagessitzung.erledigt].reverse().find((e) => e.datum === heute());
  const fakten = $("te-fakten");
  fakten.replaceChildren();
  $("te-thema").replaceChildren();
  $("te-mehr").hidden = !eintrag;
  $("te-mehr").setAttribute("aria-expanded", "false");
  $("te-mehr-liste").hidden = true;
  if (!eintrag) {
    $("te-text").textContent = "Heute ist noch keine Tagessitzung erledigt.";
    return;
  }
  $("te-text").textContent = "Die Tagessitzung ist erledigt. Mehr musst du heute nicht tun.";
  fakt(fakten, "Rätsel richtig", `${eintrag.ok} von ${eintrag.n}`);
  if (eintrag.lektion) {
    const l = lektionenIndex.find((x) => x.id === eintrag.lektion);
    fakt(fakten, "Neue Lektion", l ? l.titel : eintrag.lektion);
  }
  if (eintrag.check) fakt(fakten, "Sicherheits-Check", `${eintrag.check.richtig} von ${eintrag.check.von}`);
  if (eintrag.schwaeche) {
    // Das Schwäche-Thema von heute ist tippbar und startet eine Übung dazu.
    const li = document.createElement("li");
    li.append(themaZeile(eintrag.schwaeche, { zusatz: "Schwäche-Thema von heute" }));
    $("te-thema").append(li);
  }
}

export function onShowTagesende() {
  zeichneEnde();
  ladeLektionenIndex().then((liste) => {
    lektionenIndex = liste;
    if (!$("page-tagesende").hidden) zeichneEnde();
  });
}

export function initTagessitzung() {
  document.addEventListener("tagessitzung-lektion-fertig", () => {
    store.update((x) => {
      if (x.tagessitzung.lauf) x.tagessitzung.lauf.phase = "raetsel";
    });
    fortsetzenSitzung();
  });
  document.addEventListener("tagessitzung-raetsel-fertig", (e) => {
    const lauf = store.get().tagessitzung.lauf;
    if (e.detail.vorzeitig) {
      // Vorzeitig beendet: kein "erledigt", die Zusammenfassung der Sitzung erscheint wie sonst.
      store.update((x) => {
        x.tagessitzung.lauf = null;
      });
      return;
    }
    store.update((x) => {
      if (x.tagessitzung.lauf) x.tagessitzung.lauf.ergebnis = { n: e.detail.summary.n, ok: e.detail.summary.ok };
    });
    if (lauf && lauf.check && lauf.check.status === "offen") {
      store.update((x) => {
        x.tagessitzung.lauf.phase = "check";
      });
      startKurzCheck();
    } else {
      schliesse();
    }
  });
  document.addEventListener("tagessitzung-check-fertig", (e) => {
    store.update((x) => {
      const lauf = x.tagessitzung.lauf;
      if (lauf && lauf.check) lauf.check = { ...lauf.check, status: "fertig", richtig: e.detail.richtig, von: e.detail.von };
    });
    schliesse();
  });
  $("te-mehr").addEventListener("click", () => {
    const offen = $("te-mehr-liste").hidden;
    if (offen) zeichneMehr();
    $("te-mehr-liste").hidden = !offen;
    $("te-mehr").setAttribute("aria-expanded", String(offen));
  });
}

