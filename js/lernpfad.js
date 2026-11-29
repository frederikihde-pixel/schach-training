// Lernpfad ohne DOM: Schritte je Bereich, Status als einfaches Wort, empfohlener nächster Schritt.
// Die Lektionen kommen aus data/lektionen/index.json (Liste der Lektionen mit Bereich und Titel), der Lernstand aus
// storage.js (Bereich "lernen") und die Grundmatt-Versuche aus "spielen.versuche". Es gibt keine Sperren: Der Nutzer kann
// jeden Schritt öffnen, "empfohlen" ist nur der erste, der noch nicht erledigt ist.

import { istGesehen, uebungStand, sicherheitLetzte } from "./lernen.js";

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
    if (l.uebung && l.uebungsart && l.uebungsart.startsWith("grundmatt-")) {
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
  return schritte;
}

// { wort, erledigt, begonnen }: wort ist das, was in der Liste steht ("neu", "gesehen", "Übung: 7 von 10").
export function schrittStatus(state, s) {
  if (s.art === "lektion") {
    const gesehen = istGesehen(state, s.lektionId);
    return { wort: gesehen ? "gesehen" : "neu", erledigt: gesehen, begonnen: gesehen };
  }
  if (s.art === "uebung") {
    const { von, richtig } = uebungStand(state, s.thema);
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
