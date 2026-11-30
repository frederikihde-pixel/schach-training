// Tagessitzung: eine feste Zusammenstellung für den Tag, reine Logik ohne DOM (der Zufall wird von außen übergeben).
// Sie baut auf js/session.js (Zufall), js/leitner.js (Fälligkeit), js/stats.js (Themen) und js/lernpfad.js (nächster Schritt) auf.
// Die Regeln stehen in docs/TAGESSITZUNG.md. Keine Punkte, keine Serien: Es zählt nur, was heute dran ist.

import { addDays, dayKey } from "./leitner.js";
import { shuffled } from "./session.js";
import { EIGENER_FEHLER, MIN_ATTEMPTS } from "./stats.js";
import { themeLabel } from "./themes.js";

export const GROESSEN = Object.freeze({ kurz: 6, normal: 10, lang: 15 });
export const GROESSEN_NAMEN = Object.freeze({ kurz: "Kurz", normal: "Normal", lang: "Lang" });
export const EIGENE_MAX = 3; // höchstens so viele eigene Fehler am Anfang der Wiederholungen
export const RUECKSTAU_AB = 20; // mehr fällige Karten als das: Rückstau
export const RUECKSTAU_BIS = 10; // erst bei weniger fälligen Karten als das endet der Rückstau
export const RUECKSTAU_MAX = 6; // bei Rückstau höchstens so viele Wiederholungen pro Tag
export const SCHWAECHE_TAGE = 30; // Zeitraum für die schwachen Themen
export const SCHWAECHE_KANDIDATEN = 3; // unter den drei schwächsten Themen wird gewechselt
export const MINUTEN_PRO_RAETSEL = 0.8; // Schätzung: 10 Rätsel sind etwa 8 Minuten
export const MINUTEN_LEKTION = 2;
export const MINUTEN_CHECK = 2;
export const CHECK_BIS_STAERKE = 1000; // der kurze Sicherheits-Check kommt nur unter dieser Taktikstärke
export const CHECK_ANZAHL = 3;
export const MEHR_UEBEN_MAX = 3;
export const HAPPEN_ANZAHL = 5; // der kleine Happen: bis zu 5 Wiederholungen, keine neuen Rätsel
export const MINUTEN_PRO_WIEDERHOLUNG = 0.6; // bekannte Rätsel gehen schneller: 5 Wiederholungen sind etwa 3 Minuten
export const RUECKSTAU_HINWEIS = "Einige Wiederholungen warten. Eine kurze Runde reicht.";

export const groesseVon = (einstellung) => GROESSEN[einstellung] || GROESSEN.normal;

// Wiederholungen (höchstens), neue Rätsel zum Lernschritt und schwache Themen (je Zahl der Rätsel). Beispiel Normal: 4, 3, 3.
export function quoten(groesse, rueckstau = false) {
  let wiederholung = Math.round(groesse * 0.4);
  const schwaeche = Math.round(groesse * 0.3);
  if (rueckstau) wiederholung = Math.max(wiederholung, Math.min(RUECKSTAU_MAX, groesse - 2));
  return { wiederholung, schwaeche, lernschritt: Math.max(0, groesse - wiederholung - schwaeche) };
}

// Der Rückstau beginnt bei mehr als 20 fälligen Karten und endet erst bei weniger als 10 (dazwischen bleibt es, wie es war).
export function aktualisiereRueckstau(alt, faelligZahl) {
  if (faelligZahl > RUECKSTAU_AB) return true;
  if (faelligZahl < RUECKSTAU_BIS) return false;
  return !!alt;
}

// Erst die eigenen Fehler (höchstens 3), dann die übrigen fälligen Karten, die ältesten zuerst. `faellig` ist schon nach Alter sortiert (dueCards).
export function waehleWiederholungen(faellig, max, { eigeneMax = EIGENE_MAX } = {}) {
  const eigene = faellig.filter((c) => c.raetsel.eigen).slice(0, Math.min(eigeneMax, max));
  const ids = new Set(eigene.map((c) => c.raetsel.id));
  const rest = faellig.filter((c) => !ids.has(c.raetsel.id)).slice(0, Math.max(0, max - eigene.length));
  return [...eigene, ...rest].map((c) => ({
    art: "wiederholung",
    puzzle: c.raetsel,
    etikett: c.raetsel.eigen ? "Eigener Fehler" : "Wiederholung",
    quelle: "wiederholung",
  }));
}

// Der kleine Happen: bis zu 5 Wiederholungen ohne neue Rätsel, zuerst alle eigenen Fehler (bis zu 5), dann die ältesten fälligen Karten.
// Gibt die Rätsel-Liste für eine Sitzung zurück (leer, wenn nichts fällig ist).
export function waehleHappen(faellig) {
  return waehleWiederholungen(faellig, HAPPEN_ANZAHL, { eigeneMax: HAPPEN_ANZAHL });
}

export const happenMinuten = (anzahl) => Math.max(1, Math.round(anzahl * MINUTEN_PRO_WIEDERHOLUNG));

// Beschriftung des Happens, ohne die Gesamtzahl der fälligen Karten: "Noch 5 Wiederholungen (ca. 3 Minuten)". null, wenn nichts fällig ist.
export function happenText(faelligZahl) {
  const n = Math.min(HAPPEN_ANZAHL, faelligZahl);
  if (n <= 0) return null;
  const m = happenMinuten(n);
  return `Noch ${n} ${n === 1 ? "Wiederholung" : "Wiederholungen"} (ca. ${m} ${m === 1 ? "Minute" : "Minuten"})`;
}

// Die heutige Portion für Heute: so viele Wiederholungen, wie die Tagessitzung wirklich nimmt (höchstens 4 oder 6), und davon eigene Fehler.
export function heutigePortion(d, faellig) {
  const q = quoten(groesseVon(d.einstellungen.tagessitzung), aktualisiereRueckstau(d.tagessitzung.rueckstau, faellig.length));
  const items = waehleWiederholungen(faellig, q.wiederholung);
  return { n: items.length, eigene: items.filter((i) => i.puzzle.eigen).length };
}

// Die drei schwächsten Themen der letzten 30 Tage: mindestens 5 Versuche, niedrigste Trefferquote zuerst. Versuche ohne Themen
// (alte Daten) zählen nicht. Gibt [{ tag, n, ok, rate }] zurück.
export function schwacheThemen(versuche, heute, { tage = SCHWAECHE_TAGE, min = MIN_ATTEMPTS, anzahl = SCHWAECHE_KANDIDATEN } = {}) {
  const grenze = addDays(heute, -tage);
  const je = {};
  for (const v of versuche) {
    if (!Array.isArray(v.th) || dayKey(new Date(v.t)) < grenze) continue;
    for (const tag of v.th) {
      if (tag === EIGENER_FEHLER) continue;
      const x = je[tag] || (je[tag] = { tag, n: 0, ok: 0 });
      x.n += 1;
      if (v.ok) x.ok += 1;
    }
  }
  return Object.values(je)
    .filter((x) => x.n >= min)
    .map((x) => ({ ...x, rate: x.ok / x.n }))
    .sort((a, b) => a.rate - b.rate || b.n - a.n || (a.tag < b.tag ? -1 : 1))
    .slice(0, anzahl);
}

// Wechsel unter den schwächsten Themen: Das Thema von gestern ist heute nicht dran (wenn es ein anderes gibt); sonst kommt das dran,
// das am längsten nicht gewählt wurde. verlauf: [{ datum, tag }]. Gibt das Thema oder null zurück.
export function waehleSchwaeche(kandidaten, verlauf, heute) {
  if (!kandidaten.length) return null;
  const gestern = addDays(heute, -1);
  const fruehere = verlauf.filter((v) => v.datum < heute);
  const letzte = fruehere[fruehere.length - 1];
  let liste = kandidaten;
  if (letzte && letzte.datum === gestern && kandidaten.length > 1) liste = kandidaten.filter((k) => k.tag !== letzte.tag);
  const zuletzt = (tag) => fruehere.map((v) => v.tag).lastIndexOf(tag);
  return [...liste].sort((a, b) => zuletzt(a.tag) - zuletzt(b.tag) || kandidaten.indexOf(a) - kandidaten.indexOf(b))[0].tag;
}

// Das Thema, zu dem die neuen Rätsel passen: das des nächsten offenen Lernschritts (Übung oder Lektion). null, wenn der Schritt kein Thema hat.
export function lernThema(lern, lektionen = []) {
  if (!lern) return null;
  const s = lern.schritt;
  if (s.art === "uebung") return s.thema || null;
  if (s.art === "lektion") return (lektionen.find((l) => l.id === s.lektionId) || {}).thema || null;
  return null;
}

// Die neue Lektion des Tages: nur wenn der nächste offene Schritt eine Lektion ist und heute noch keine vorgeschlagen wurde (höchstens eine pro Tag).
export function lektionVorschlag(lern, lektionDatum, heute) {
  if (!lern || lern.schritt.art !== "lektion" || lektionDatum === heute) return null;
  return { id: lern.schritt.lektionId, titel: lern.schritt.titel.replace(/, Lektion$/, "") };
}

export const checkNoetig = (staerke) => typeof staerke === "number" && staerke < CHECK_BIS_STAERKE;

export function dauerMinuten({ anzahl, lektion = false, check = false }) {
  return Math.max(1, Math.round(anzahl * MINUTEN_PRO_RAETSEL + (lektion ? MINUTEN_LEKTION : 0) + (check ? MINUTEN_CHECK : 0)));
}

// Heute schon erledigt?
export const heuteErledigt = (d, heute) => (d.tagessitzung.erledigt || []).some((e) => e.datum === heute);

// Schritt 1 (ohne Rätselvorrat): Was gehört heute dazu? Gibt die Vorgaben zurück, nach denen die Seite die Rätsel holt.
// d: Speicherstand; faellig: dueCards(...); lern: empfohlenerSchritt(...) oder null; lektionen: Liste aus index.json.
export function bereiteVor(d, { heute, faellig, lern, lektionen = [], ohneLektion = false }) {
  const groesse = groesseVon(d.einstellungen.tagessitzung);
  const rueckstau = aktualisiereRueckstau(d.tagessitzung.rueckstau, faellig.length);
  const q = quoten(groesse, rueckstau);
  const lektion = ohneLektion ? null : lektionVorschlag(lern, d.tagessitzung.lektionDatum, heute);
  const check = checkNoetig(d.taktik.staerke);
  return {
    groesse,
    rueckstau,
    hinweis: rueckstau ? RUECKSTAU_HINWEIS : "",
    quoten: q,
    wiederholungen: waehleWiederholungen(faellig, q.wiederholung),
    schwaecheTag: waehleSchwaeche(schwacheThemen(d.taktik.versuche, heute), d.tagessitzung.schwaeche, heute),
    lernThema: lernThema(lern, lektionen),
    lektion,
    check,
    minuten: dauerMinuten({ anzahl: groesse, lektion: !!lektion, check }),
  };
}

// Schritt 2: mit den geholten Rätseln die Liste bauen. neuLernschritt, neuAllgemein, schwaeche: Listen neuer Rätsel (Themen wie in
// bereiteVor gewählt). Fehlende Rätsel einer Gruppe werden mit neuen Rätseln aufgefüllt. Jedes Rätsel kommt nur einmal vor.
export function baueListe(vor, { neuLernschritt = [], neuAllgemein = [], schwaeche = [], rng = Math.random } = {}) {
  const items = [...vor.wiederholungen];
  const used = new Set(items.map((i) => i.puzzle.id));
  const nimm = (liste, n, etikett, quelle) => {
    let k = 0;
    for (const p of shuffled(liste, rng)) {
      if (k >= n) break;
      if (used.has(p.id)) continue;
      used.add(p.id);
      items.push({ art: "neu", puzzle: p, etikett, quelle });
      k += 1;
    }
    return k;
  };
  const lernEtikett = vor.lernThema ? `Neu: ${themeLabel(vor.lernThema)}` : "Neu";
  const gruppe1 = nimm(vor.lernThema ? neuLernschritt : neuAllgemein, vor.quoten.lernschritt, lernEtikett, vor.lernThema ? "lernschritt" : "neu");
  const gruppe2 = vor.schwaecheTag ? nimm(schwaeche, vor.quoten.schwaeche, `Schwäche: ${themeLabel(vor.schwaecheTag)}`, "schwaeche") : 0;
  const fehlt = vor.groesse - vor.wiederholungen.length - gruppe1 - gruppe2;
  if (fehlt > 0) nimm([...neuAllgemein, ...neuLernschritt], fehlt, "Neu", "neu");
  return items;
}

// Was nach der Tagessitzung zur Wahl steht ("Mehr üben"): höchstens drei ruhige Vorschläge. lern: nächster offener Lernschritt oder null.
export function mehrUeben({ lern = null, partieNoetig = false, rueckblickOffen = 0, faelligZahl = 0 } = {}) {
  const liste = [];
  const happen = happenText(faelligZahl);
  if (happen) liste.push({ id: "wiederholungen", text: happen });
  liste.push({ id: "sitzung", text: "Noch eine Sitzung mit neuen Rätseln" });
  if (lern) liste.push({ id: "lernschritt", text: `Weiter mit: ${lern.schritt.titel}`, schritt: lern.schritt });
  if (rueckblickOffen > 0) liste.push({ id: "rueckblick", text: "Einen Rückblick ansehen" });
  if (partieNoetig || liste.length < MEHR_UEBEN_MAX) liste.push({ id: "partie", text: "Eine Partie spielen" });
  return liste.slice(0, MEHR_UEBEN_MAX);
}
