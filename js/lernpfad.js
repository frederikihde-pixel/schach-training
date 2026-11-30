// Lernpfad ohne DOM: Schritte je Bereich, Status als einfaches Wort, empfohlener nächster Schritt.
// Die Lektionen kommen aus data/lektionen/index.json (Liste der Lektionen mit Bereich und Titel), der Lernstand aus
// storage.js (Bereich "lernen") und die Grundmatt-Versuche aus "spielen.versuche". Es gibt keine Sperren: Der Nutzer kann
// jeden Schritt öffnen, "empfohlen" ist nur der erste, der noch nicht erledigt ist.

import { istGesehen, uebungStand, sicherheitLetzte } from "./lernen.js";
import { MIN_ATTEMPTS } from "./stats.js";
import { grundmattZahlen } from "./fortschritt.js";

// Reihenfolge der Karten auf der Seite Lernen.
export const BEREICHE = [
  { id: "eroeffnung", titel: "Eröffnung" },
  { id: "mittelspiel", titel: "Mittelspiel" },
  { id: "endspiel", titel: "Endspiel" },
];
// Reihenfolge der Empfehlung: Der Schwerpunkt liegt auf dem Mittelspiel.
export const EMPFEHLUNG = ["mittelspiel", "endspiel", "eroeffnung"];

export const UEBUNG_ERLEDIGT_AB = 10; // Rätsel zu einem Thema, ab denen die Übung als erledigt zählt
export const GRUNDMATT_ERLEDIGT_AB = 5; // Versuche, ab denen eine Grundmatt-Übung als erledigt zählt

export const bereichTitel = (id) => (BEREICHE.find((b) => b.id === id) || {}).titel || id;

// index: Einträge aus data/lektionen/index.json: { id, bereich, titel, thema, uebung, uebungsart? }.
// Schritt: { id, art: "lektion" | "uebung" | "grundmatt", titel, lektionId?, thema?, grundmatt? }
export function schritteFuer(bereich, index = []) {
  const schritte = [];
  // Der Sicherheits-Check (Trainer ohne Engine) steht am Anfang des Mittelspiels.
  if (bereich === "mittelspiel") schritte.push({ id: "sicherheit", art: "sicherheit", titel: "Sicherheits-Check" });
  for (const l of index.filter((x) => x.bereich === bereich)) {
    schritte.push({ id: `lektion:${l.id}`, art: "lektion", titel: `${l.titel}, Lektion`, lektionId: l.id });
    if (l.uebung && l.uebungsart === "entwicklung") {
      // Die Übung "Gute Entwicklungszüge" gehört zu mehreren Lektionen und steht einmal am Ende des Bereichs.
    } else if (l.uebung && l.uebungsart && l.uebungsart.startsWith("grundmatt-")) {
      schritte.push({ id: `grundmatt:${l.uebungsart.slice(10)}`, art: "grundmatt", titel: `${l.titel}, Übung`, grundmatt: l.uebungsart.slice(10) });
    } else if (l.uebung && l.thema) {
      schritte.push({ id: `uebung:${l.thema}`, art: "uebung", titel: `${l.titel}, Übung`, thema: l.thema });
    }
  }
  // Die Grundmatts liegen im Endspiel. Solange keine Lektion sie einbindet, stehen sie als eigene Schritte da.
  if (bereich === "endspiel" && !schritte.some((s) => s.art === "grundmatt")) {
    schritte.push({ id: "grundmatt:dame", art: "grundmatt", titel: "Dame und König gegen König, Übung", grundmatt: "dame" });
    schritte.push({ id: "grundmatt:turm", art: "grundmatt", titel: "Turm und König gegen König, Übung", grundmatt: "turm" });
  }
  // Die Eröffnung schließt mit der Übung "Gute Entwicklungszüge".
  if (bereich === "eroeffnung") schritte.push({ id: "entwicklung", art: "entwicklung", titel: "Gute Entwicklungszüge, Übung" });
  // Das Endspiel schließt mit gemischten Endspiel-Rätseln.
  if (bereich === "endspiel") schritte.push({ id: "uebung:endgame", art: "uebung", titel: "Endspiel-Rätsel, Übung", thema: "endgame" });
  return schritte;
}

// { wort, erledigt, begonnen }: wort ist das, was in der Liste steht ("neu", "gesehen", "Übung: 7 von 10").
export function schrittStatus(state, s) {
  if (s.art === "lektion") {
    const gesehen = istGesehen(state, s.lektionId);
    return { wort: gesehen ? "gesehen" : "neu", erledigt: gesehen, begonnen: gesehen };
  }
  if (s.art === "uebung" || s.art === "entwicklung") {
    const { von, richtig } = uebungStand(state, s.art === "entwicklung" ? "entwicklung" : s.thema);
    return { wort: von ? `Übung: ${richtig} von ${von}` : "neu", erledigt: von >= UEBUNG_ERLEDIGT_AB, begonnen: von > 0 };
  }
  if (s.art === "grundmatt") {
    const liste = state.spielen.versuche.filter((v) => v.modus === "grundmatt" && v.art === s.grundmatt);
    const letzte = liste.slice(-5);
    const erfolge = letzte.filter((v) => v.matt).length;
    return { wort: letzte.length ? `Übung: ${erfolge} von ${letzte.length}` : "neu", erledigt: liste.length >= GRUNDMATT_ERLEDIGT_AB, begonnen: liste.length > 0 };
  }
  if (s.art === "sicherheit") {
    const letzte = sicherheitLetzte(state, 1)[0];
    return { wort: letzte ? `Zuletzt: ${letzte.richtig} von ${letzte.von}` : "neu", erledigt: !!letzte, begonnen: !!letzte };
  }
  return { wort: "neu", erledigt: false, begonnen: false };
}

// Der erste Schritt der Liste, der noch nicht erledigt ist (oder null).
export function naechsterSchrittImBereich(state, schritte) {
  return schritte.find((s) => !schrittStatus(state, s).erledigt) || null;
}

// Empfehlung über alle Bereiche: { bereich, schritt } oder null, wenn alles erledigt ist.
export function empfohlenerSchritt(state, index = []) {
  for (const b of EMPFEHLUNG) {
    const s = naechsterSchrittImBereich(state, schritteFuer(b, index));
    if (s) return { bereich: b, schritt: s };
  }
  return null;
}

// Eine Zeile "Stand" für die Karte: leer = "Noch nicht begonnen", sonst "3 von 15 Schritten erledigt".
export function kartenStand(state, schritte) {
  const status = schritte.map((s) => schrittStatus(state, s));
  if (!status.some((x) => x.begonnen)) return "Noch nicht begonnen";
  const n = status.filter((x) => x.erledigt).length;
  return `${n} von ${status.length} Schritten erledigt`;
}

// ---------- Stand für die Seite Fortschritt (eine Zeile je Bereich) ----------

const prozent = (x) => `${Math.round(x * 100)} Prozent`;

// Trefferquote der Rätsel zu diesen Themen (aus taktik.themen): nur Themen mit mindestens MIN_ATTEMPTS Versuchen zählen.
// Ergebnis: { n, ok, quote (oder null), je: [{ tag, n, ok }] }
export function themenTreffer(state, themen) {
  const je = [];
  for (const tag of themen) {
    const t = state.taktik.themen[tag];
    if (t && t.n >= MIN_ATTEMPTS) je.push({ tag, n: t.n, ok: t.ok });
  }
  const n = je.reduce((a, x) => a + x.n, 0);
  const ok = je.reduce((a, x) => a + x.ok, 0);
  return { n, ok, quote: n ? ok / n : null, je };
}

// Die Themen eines Bereichs: die der Lektionen (aus dem Index) und beim Endspiel die gemischten Endspiel-Rätsel ("endgame").
const ZUSATZ_THEMEN = { endspiel: ["endgame"] };
export const themenImBereich = (bereich, index = []) => [...new Set([...index.filter((l) => l.bereich === bereich && l.thema).map((l) => l.thema), ...(ZUSATZ_THEMEN[bereich] || [])])];

// Eine Zeile zum Stand eines Bereichs. Mittelspiel: Schritte, Trefferquote der themenbezogenen Rätsel (ab 5 Versuchen je Thema) und
// die letzten Durchgänge des Sicherheits-Checks. Andere Bereiche: Schritte.
export function bereichStandZeile(state, bereich, index = []) {
  const schritte = schritteFuer(bereich, index);
  const teile = [`${kartenStand(state, schritte)}.`];
  if (bereich === "mittelspiel") {
    const t = themenTreffer(state, themenImBereich("mittelspiel", index));
    teile.push(t.quote === null ? `Themen-Rätsel: noch zu wenig Daten (ab ${MIN_ATTEMPTS} Rätseln je Thema).` : `Themen-Rätsel: ${prozent(t.quote)} richtig (${t.ok} von ${t.n}).`);
    const letzte = sicherheitLetzte(state, 3);
    teile.push(letzte.length ? `Sicherheits-Check zuletzt: ${letzte.map((x) => x.richtig).join(", ")} von ${letzte[letzte.length - 1].von}.` : "Sicherheits-Check: noch nicht gemacht.");
  }
  if (bereich === "eroeffnung") {
    // Trefferquote der Entwicklungszüge (die letzten 10, ab 5 Zügen).
    const { von, richtig } = uebungStand(state, "entwicklung");
    teile.push(von < MIN_ATTEMPTS ? `Entwicklungszüge: noch zu wenig Daten (ab ${MIN_ATTEMPTS} Zügen).` : `Entwicklungszüge: ${prozent(richtig / von)} richtig (${richtig} von ${von}).`);
  }
  if (bereich === "endspiel") {
    // Züge bis zum Matt der letzten 5 Grundmatt-Versuche (je Figur) und Trefferquote der Endspiel-Rätsel (Thema endgame, ab 5 Versuchen).
    const z = grundmattZahlen(state.spielen).arten;
    const je = (art, name) => {
      const l = z[art].letzte5;
      if (!l.n) return `${name}: noch keine Versuche`;
      return l.schnitt === null ? `${name}: noch kein Matt` : `${name} ${Math.round(l.schnitt)}`;
    };
    teile.push(`Grundmatt, Züge bis zum Matt (letzte 5 Versuche): ${je("dame", "Dame")}, ${je("turm", "Turm")}.`);
    const t = themenTreffer(state, ["endgame"]);
    teile.push(t.quote === null ? `Endspiel-Rätsel: noch zu wenig Daten (ab ${MIN_ATTEMPTS} Rätseln).` : `Endspiel-Rätsel: ${prozent(t.quote)} richtig (${t.ok} von ${t.n}).`);
  }
  return teile.join(" ");
}
