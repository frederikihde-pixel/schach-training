// Auswertung "Woran du arbeiten solltest": reine Rechnung auf dem Speicherstand (`state.spielen`), ohne DOM und ohne Engine.
// Erklärung der Zählungen und Schwellen: docs/AUSWERTUNG.md. Die Seite (js/pages/auswertung.js) formuliert nichts selbst.
//
// Datenbasis: Partien (Modus "partie", nicht "Fortsetzung ab Fehler") der aktuellen Stufenversion, getrennt nach Patzer-Warnung,
// die letzten 30; davon zählen die mit einem Rückblick der aktuellen Analyseversion.

import { ANALYSE_VERSION } from "./analyse.js";
import { zaehleUrsachen } from "./fokus.js";
import { eroeffnungsCheck, CHECK_TEXTE } from "./eroeffnungscheck.js";
import { partienGruppe, bilanz } from "./fortschritt.js";
import { STUFENVERSION } from "./stufen.js";

export const LETZTE_PARTIEN = 30; // so viele der zuletzt gespielten Partien werden angesehen
export const MIN_RUECKBLICKE = 5; // darunter: "Noch zu wenig Daten"
export const SICHER_AB = 10; // ab hier ohne den Hinweis "noch nicht sicher"
export const MAX_ARBEITSFELDER = 3;
export const FENSTER_ENTWICKLUNG = 5; // Mittel der letzten 5 gegen die 5 davor

// Schwellen der Arbeitsfelder. Ein Feld erscheint, wenn der Wert die Schwelle erreicht (bei "unter" und "über": unterschreitet beziehungsweise überschreitet).
export const SCHWELLEN = Object.freeze({
  figur: 1.0, // eingestellte Figuren je Partie (Mittel), ab
  drohung: 1.0, // übersehene Drohungen je Partie (Mittel), ab
  chance: 0.5, // verpasstes Matt oder verpasster Angriff je Partie (Mittel), ab
  vorteilCp: 300, // so gut stand der Spieler nach einem eigenen Zug mindestens (Centipawn), um als "klarer Vorteil" zu gelten
  vorteilAnteil: 0.3, // Anteil der Partien mit klarem Vorteil, die nicht gewonnen wurden, ab
  vorteilMinPartien: 2, // mindestens so viele Partien mit klarem Vorteil
  rochadeAnteil: 0.6, // Rochade bis Zug 10 in weniger als diesem Anteil der Partien
  dameFruehAnteil: 0.3, // Dame vor Zug 8 gezogen in mehr als diesem Anteil der Partien
  eroeffnungMinPartien: 5, // mindestens so viele auswertbare Partien für die Eröffnungs-Felder
  endspielPatzerFaktor: 1.5, // Patzer je Zug im Endspiel mindestens so viel mal so hoch wie in den übrigen Phasen
  endspielMinZuege: 10, // mindestens so viele eigene Züge im Endspiel (insgesamt) für den Vergleich
  endspielNichtGewonnen: 0.5, // Anteil der Partien mit Endspiel, die nicht gewonnen wurden, ab
  endspielMinPartien: 3, // mindestens so viele Partien mit Endspiel
});

// Feste Reihenfolge bei gleichem Abstand.
export const FELD_REIHENFOLGE = ["figur", "drohung", "chance", "vorteil", "eroeffnung", "endspiel"];

const LINKS = Object.freeze({
  figurUebung: { text: "Ungedeckte Figur üben", hash: "#/lernen/uebung/hangingPiece" },
  sicherheit: { text: "Sicherheits-Check", hash: "#/lernen/mittelspiel/sicherheit" },
  matt1: { text: "Matt in 1 üben", hash: "#/lernen/uebung/mateIn1" },
  matt2: { text: "Matt in 2 üben", hash: "#/lernen/uebung/mateIn2" },
  vorteil: { text: "Vorteil verwerten", hash: "#/spielen/vorteil" },
  eroeffnung: { text: "Lernen > Eröffnung", hash: "#/lernen/eroeffnung" },
  endspiel: { text: "Lernen > Endspiel", hash: "#/lernen/endspiel" },
});

const komma = (x) => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",");
const mittel = (liste) => (liste.length ? liste.reduce((s, x) => s + x, 0) / liste.length : null);
const summe = (liste) => liste.reduce((s, x) => s + x, 0);

// ---------- Datenbasis ----------

// Die letzten 30 Partien der Gruppe, davon die mit einem Rückblick der aktuellen Analyseversion (in zeitlicher Reihenfolge).
// stand: "zu_wenig" (unter 5), "unsicher" (5 bis 9), "sicher" (ab 10). fehlend: wie viele Rückblicke bis 5 noch fehlen.
export function datenbasis(spielen, { warnung = false, stufenversion = STUFENVERSION } = {}) {
  const alle = partienGruppe(spielen, { stufenversion, warnung }).slice(-LETZTE_PARTIEN);
  const rueck = [];
  for (const p of alle) {
    const a = spielen.analysen.find((x) => x.id === p.id && (x.version ?? 1) === ANALYSE_VERSION);
    if (a) rueck.push({ p, a });
  }
  const n = rueck.length;
  return { alle, rueck, n, stand: n < MIN_RUECKBLICKE ? "zu_wenig" : n < SICHER_AB ? "unsicher" : "sicher", fehlend: Math.max(0, MIN_RUECKBLICKE - n) };
}

export const standText = (basis) =>
  basis.stand === "zu_wenig"
    ? `Noch zu wenig Daten. Spiele noch ${basis.fehlend} ${basis.fehlend === 1 ? "Partie" : "Partien"} und schau dir den Rückblick an.`
    : basis.stand === "unsicher"
      ? "Noch nicht sicher: Es sind erst wenige Partien."
      : null;

// ---------- Kennzahlen je Partie ----------

// Ursachen: Matt erlaubt zählt als "Drohung übersehen" (wie überall in der App). Matt verpasst ist ein Teil von "Chance verpasst" (art "chance").
function ursachenVon(a) {
  const z = zaehleUrsachen(a.eintraege);
  const mattVerpasst = a.eintraege.filter((e) => e.ursache === "chance" && e.mattVerpasst !== null && e.mattVerpasst !== undefined).length;
  return { figur: z.figur, drohung: z.drohung, chance: z.chance, mattVerpasst, sonstig: z.sonstig };
}

// Erster Patzer (Zugnummer) einer Partie oder null.
function erstePatzerNr(a) {
  const p = a.eintraege.filter((e) => e.art === "patzer").sort((x, y) => x.ply - y.ply)[0];
  return p ? p.nr : null;
}

const hatVorNach = (a) => a.zuege.some((z) => typeof z.nach === "number");
const bestesNach = (a) => Math.max(...a.zuege.filter((z) => typeof z.nach === "number").map((z) => z.nach));

// ---------- Die Arbeitsfelder ----------

function feldJeParti(id, titel, wert, schwelle, partienMit, n, satzEnde, knoepfe) {
  return { id, titel, wert, schwelle, abstand: (wert - schwelle) / schwelle, satz: `In ${partienMit} von ${n} Partien ${satzEnde} (im Mittel ${komma(wert)} je Partie).`, knoepfe };
}

function felder(basis) {
  const { rueck, n } = basis;
  const out = [];
  if (n < MIN_RUECKBLICKE) return out;
  const u = rueck.map(({ a }) => ursachenVon(a));

  const figur = summe(u.map((x) => x.figur)) / n;
  if (figur >= SCHWELLEN.figur) out.push(feldJeParti("figur", "Figuren eingestellt", figur, SCHWELLEN.figur, u.filter((x) => x.figur > 0).length, n, "hast du mindestens eine Figur eingestellt", [LINKS.figurUebung, LINKS.sicherheit]));
  const drohung = summe(u.map((x) => x.drohung)) / n;
  if (drohung >= SCHWELLEN.drohung) out.push(feldJeParti("drohung", "Drohungen übersehen", drohung, SCHWELLEN.drohung, u.filter((x) => x.drohung > 0).length, n, "hast du mindestens eine Drohung übersehen", [LINKS.sicherheit]));
  const chance = summe(u.map((x) => x.chance)) / n;
  if (chance >= SCHWELLEN.chance) out.push(feldJeParti("chance", "Matt oder Angriff verpasst", chance, SCHWELLEN.chance, u.filter((x) => x.chance > 0).length, n, "hast du ein Matt oder einen Angriff verpasst", [LINKS.matt1, LINKS.matt2]));

  // Vorteil nicht verwertet: nur Partien, deren Rückblick die Bewertung nach jedem Zug enthält (ältere Rückblicke ohne diese Angabe zählen nicht mit).
  const mitWerten = rueck.filter(({ a }) => hatVorNach(a));
  const mitVorteil = mitWerten.filter(({ a }) => bestesNach(a) >= SCHWELLEN.vorteilCp);
  const nichtGewonnen = mitVorteil.filter(({ p }) => p.ausgang !== "gewonnen");
  if (mitVorteil.length >= SCHWELLEN.vorteilMinPartien) {
    const anteil = nichtGewonnen.length / mitVorteil.length;
    if (anteil >= SCHWELLEN.vorteilAnteil) {
      out.push({
        id: "vorteil",
        titel: "Vorteil nicht verwertet",
        wert: anteil,
        schwelle: SCHWELLEN.vorteilAnteil,
        abstand: (anteil - SCHWELLEN.vorteilAnteil) / SCHWELLEN.vorteilAnteil,
        satz: `In ${nichtGewonnen.length} von ${mitVorteil.length} Partien mit klarem Vorteil hast du nicht gewonnen.`,
        knoepfe: [LINKS.vorteil],
      });
    }
  }

  // Eröffnung: Rochade bis Zug 10 (nur Partien, die mindestens 10 eigene Züge hatten) und Dame vor Zug 8.
  const checks = rueck.map(({ a }) => eroeffnungsCheck(a.startFen, a.zuegeUci, a.farbe)).filter((c) => c.anwendbar);
  const langeCheck = checks.filter((c) => !c.kurz);
  const ja = (liste, id) => liste.filter((c) => c.punkte.find((p) => p.id === id).ja).length;
  const saetze = [];
  let abstand = -Infinity;
  if (langeCheck.length >= SCHWELLEN.eroeffnungMinPartien) {
    const r = ja(langeCheck, "rochade");
    const anteil = r / langeCheck.length;
    if (anteil < SCHWELLEN.rochadeAnteil) {
      saetze.push(`Du hast nur in ${r} von ${langeCheck.length} Partien bis Zug 10 rochiert.`);
      abstand = Math.max(abstand, (SCHWELLEN.rochadeAnteil - anteil) / SCHWELLEN.rochadeAnteil);
    }
  }
  if (checks.length >= SCHWELLEN.eroeffnungMinPartien) {
    const frueh = checks.length - ja(checks, "dame");
    const anteil = frueh / checks.length;
    if (anteil > SCHWELLEN.dameFruehAnteil) {
      saetze.push(`In ${frueh} von ${checks.length} Partien hast du die Dame vor Zug 8 gezogen.`);
      abstand = Math.max(abstand, (anteil - SCHWELLEN.dameFruehAnteil) / SCHWELLEN.dameFruehAnteil);
    }
  }
  if (saetze.length) out.push({ id: "eroeffnung", titel: "Eröffnung", wert: null, schwelle: null, abstand, satz: saetze.join(" "), knoepfe: [LINKS.eroeffnung] });

  // Endspiel: mehr Patzer je Zug als in den übrigen Phasen, oder Partien mit Endspiel nicht gewonnen.
  const zuege = rueck.flatMap(({ a }) => a.zuege);
  const endZuege = zuege.filter((z) => z.phase === "endspiel");
  const restZuege = zuege.filter((z) => z.phase !== "endspiel");
  const endPatzer = endZuege.filter((z) => z.art === "patzer").length;
  const restPatzer = restZuege.filter((z) => z.art === "patzer").length;
  const endSaetze = [];
  let endAbstand = -Infinity;
  if (endZuege.length >= SCHWELLEN.endspielMinZuege && restZuege.length > 0 && restPatzer > 0) {
    const rateEnd = endPatzer / endZuege.length;
    const rateRest = restPatzer / restZuege.length;
    const faktor = rateEnd / rateRest;
    // Ganzzahliger Vergleich, damit "genau 1,5-mal so viele" nicht an Rundung scheitert.
    if (endPatzer * restZuege.length >= SCHWELLEN.endspielPatzerFaktor * restPatzer * endZuege.length) {
      endSaetze.push(`Im Endspiel passieren dir mehr Patzer als sonst (${komma(rateEnd * 100)} gegen ${komma(rateRest * 100)} je 100 Züge).`);
      endAbstand = Math.max(endAbstand, (faktor - SCHWELLEN.endspielPatzerFaktor) / SCHWELLEN.endspielPatzerFaktor);
    }
  }
  const mitEndspiel = rueck.filter(({ a }) => a.zuege.some((z) => z.phase === "endspiel"));
  if (mitEndspiel.length >= SCHWELLEN.endspielMinPartien) {
    const nicht = mitEndspiel.filter(({ p }) => p.ausgang !== "gewonnen").length;
    const anteil = nicht / mitEndspiel.length;
    if (anteil >= SCHWELLEN.endspielNichtGewonnen) {
      endSaetze.push(`${nicht} von ${mitEndspiel.length} Partien mit Endspiel hast du nicht gewonnen.`);
      endAbstand = Math.max(endAbstand, (anteil - SCHWELLEN.endspielNichtGewonnen) / SCHWELLEN.endspielNichtGewonnen);
    }
  }
  if (endSaetze.length) out.push({ id: "endspiel", titel: "Endspiel", wert: null, schwelle: null, abstand: endAbstand, satz: endSaetze.join(" "), knoepfe: [LINKS.endspiel] });
  return out;
}

// Die höchstens 3 wichtigsten Arbeitsfelder, sortiert nach Abstand zur Schwelle (größter zuerst; bei Gleichstand die feste Reihenfolge).
export function arbeitsfelder(basis) {
  return felder(basis)
    .sort((a, b) => b.abstand - a.abstand || FELD_REIHENFOLGE.indexOf(a.id) - FELD_REIHENFOLGE.indexOf(b.id))
    .slice(0, MAX_ARBEITSFELDER);
}

export const KEIN_FELD_TEXT = "Keine klare Schwäche gefunden. Spiele weiter und schau den Rückblick an.";

// ---------- Weitere Abschnitte ----------

// Patzer und Fehler je Partie nach Phase; erster Patzer im Mittel.
export function fehlerOrte(basis) {
  const { rueck, n } = basis;
  const phasen = { eroeffnung: { patzer: 0, fehler: 0 }, mittelspiel: { patzer: 0, fehler: 0 }, endspiel: { patzer: 0, fehler: 0 } };
  for (const { a } of rueck) for (const e of a.eintraege) if ((e.art === "patzer" || e.art === "fehler") && phasen[e.phase]) phasen[e.phase][e.art] += 1;
  const je = (x) => (n ? x / n : null);
  const erste = rueck.map(({ a }) => erstePatzerNr(a)).filter((x) => x !== null);
  return {
    n,
    phasen: Object.fromEntries(Object.entries(phasen).map(([k, v]) => [k, { patzer: je(v.patzer), fehler: je(v.fehler), patzerGesamt: v.patzer, fehlerGesamt: v.fehler }])),
    erstePatzer: erste.length ? { mittel: mittel(erste), partien: erste.length } : null,
  };
}

export const URSACHEN = Object.freeze([
  { id: "figur", text: "Figur eingestellt" },
  { id: "drohung", text: "Drohung übersehen" },
  { id: "mattVerpasst", text: "Matt verpasst" },
  { id: "chance", text: "Chance verpasst" },
  { id: "sonstig", text: "Sonstiges" },
]);

// Verteilung der Ursachen als Zähler je Partie. "Matt verpasst" ist ein Teil der verpassten Chancen und wird hier getrennt gezeigt ("Chance verpasst" ohne Matt).
export function ursachenVerteilung(basis) {
  const { rueck, n } = basis;
  const u = rueck.map(({ a }) => ursachenVon(a));
  const gesamt = { figur: summe(u.map((x) => x.figur)), drohung: summe(u.map((x) => x.drohung)), mattVerpasst: summe(u.map((x) => x.mattVerpasst)), chance: summe(u.map((x) => x.chance - x.mattVerpasst)), sonstig: summe(u.map((x) => x.sonstig)) };
  const liste = URSACHEN.map((x) => ({ ...x, anzahl: gesamt[x.id], jePartie: n ? gesamt[x.id] / n : null }));
  return { n, liste, hoechstens: Math.max(0, ...liste.map((x) => x.jePartie ?? 0)) };
}

// Ergebnisse nach Farbe und nach Stufe (alle der letzten 30 Partien der Gruppe, auch ohne Rückblick). Kein Siegesprozent-Ranking.
export function ergebnisse(basis) {
  const { alle } = basis;
  const gruppe = (liste) => ({ ...bilanz(liste) });
  const stufen = [...new Set(alle.map((p) => p.stufe))].sort((a, b) => a - b);
  return {
    n: alle.length,
    farbe: [
      { id: "w", text: "Weiß", ...gruppe(alle.filter((p) => p.farbe === "w")) },
      { id: "b", text: "Schwarz", ...gruppe(alle.filter((p) => p.farbe === "b")) },
    ],
    stufen: stufen.map((s) => ({ stufe: s, ...gruppe(alle.filter((p) => p.stufe === s)) })),
    stand: alle.length < MIN_RUECKBLICKE ? "zu_wenig" : alle.length < SICHER_AB ? "unsicher" : "sicher",
  };
}

// Entwicklung: Patzer je Partie, Mittel der letzten 5 gegen die 5 davor; nur ab 10 Partien mit Rückblick, sonst null.
export function entwicklung(basis) {
  const { rueck, n } = basis;
  if (n < SICHER_AB) return null;
  const patzer = rueck.map(({ a }) => a.summe.patzer);
  const zuletzt = mittel(patzer.slice(-FENSTER_ENTWICKLUNG));
  const davor = mittel(patzer.slice(-2 * FENSTER_ENTWICKLUNG, -FENSTER_ENTWICKLUNG));
  return { zuletzt, davor, text: `Zuletzt ${komma(zuletzt)}, davor ${komma(davor)} Patzer je Partie. Das kann Zufall sein.` };
}

// Die vier Quoten des Eröffnungs-Checks (js/eroeffnungscheck.js) über die Partien mit Rückblick aus der Grundstellung.
// Rochade und Entwicklung zählen nur Partien mit mindestens 10 eigenen Zügen.
export function eroeffnungQuoten(basis) {
  const checks = basis.rueck.map(({ a }) => eroeffnungsCheck(a.startFen, a.zuegeUci, a.farbe)).filter((c) => c.anwendbar);
  const braucht10 = new Set(["rochade", "entwicklung"]);
  return ["rochade", "mitte", "entwicklung", "dame"].map((id) => {
    const liste = braucht10.has(id) ? checks.filter((c) => !c.kurz) : checks;
    return { id, text: CHECK_TEXTE[id], von: liste.length, ja: liste.filter((c) => c.punkte.find((p) => p.id === id).ja).length };
  });
}

export const ehrlicherHinweis = Object.freeze([
  "Du spielst gegen einen Computer. Er spielt anders als Menschen; die Zahlen sagen nichts über deine Wertung gegen Menschen.",
  "Es sind nur wenige Partien. Der Zufall ist groß, darum zeigen die Zahlen eine Richtung, keinen Beweis.",
  "Die Analyse prüft jeden Zug nur kurz. Einzelne Urteile über Fehler können sich beim genaueren Hinsehen ändern.",
  "Es sind keine echten Partien von Chess.com; sie kommen nur aus dieser App.",
]);
