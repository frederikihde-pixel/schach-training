// Vorsatz-Schleife: Ein Wenn-Dann-Satz für die nächste Partie, vorausgewählt nach der häufigsten Ursache dieser Partie.
// Im nächsten Rückblick steht eine sachliche Zeile mit Zahlen. Keine Wertung, keine Serien. Reine Logik ohne DOM.

import { zaehleUrsachen } from "./fokus.js";
import { rochiertBis } from "./eroeffnungscheck.js";

export const SAETZE = Object.freeze({
  figur: { satz: "Wenn ich ziehen will, prüfe ich zuerst: Ist meine Figur danach gedeckt?", kurz: "Figuren nicht einstellen" },
  drohung: { satz: "Wenn der Gegner gezogen hat, prüfe ich zuerst: Was greift er jetzt an?", kurz: "Drohungen nicht übersehen" },
  chance: { satz: "Wenn ich am Zug bin, prüfe ich zuerst: Gibt es Schach, Schlagen oder eine Drohung?", kurz: "Chancen nicht verpassen" },
  rochade: { satz: "Ich rochiere bis Zug 10.", kurz: "Bis Zug 10 rochieren" },
});
export const SATZ_IDS = Object.freeze(Object.keys(SAETZE));

// Vorausgewählter Satz: die häufigste der drei Ursachen (bei Gleichstand Figur, dann Drohung, dann Chance); sonst Rochade.
export function vorschlag(a) {
  const z = zaehleUrsachen(a.eintraege);
  let best = null;
  for (const id of ["figur", "drohung", "chance"]) if (z[id] > 0 && (best === null || z[id] > z[best])) best = id;
  return best || "rochade";
}

// Zähler dieser Partie zum Satz: Zahl der Fehler der Art, bei der Rochade 1 (rochiert) oder 0.
export function zaehlerAus(satz, a) {
  if (satz === "rochade") return rochiertBis(a.startFen, a.zuegeUci, a.farbe) ? 1 : 0;
  return zaehleUrsachen(a.eintraege)[satz];
}

const zahlText = (satz, n) => (satz === "rochade" ? (n ? "ja" : "nein") : String(n));

// Sachliche Zeile im Rückblick der Partie, die mit dem Vorsatz begann. Ohne Bewertung.
export function vorsatzZeile(vorsatzAus, a) {
  if (!vorsatzAus || !SAETZE[vorsatzAus.satz]) return null;
  const jetzt = zaehlerAus(vorsatzAus.satz, a);
  return `Vorsatz: ${SAETZE[vorsatzAus.satz].kurz}. Diesmal ${zahlText(vorsatzAus.satz, jetzt)}, in der letzten Partie ${zahlText(vorsatzAus.satz, vorsatzAus.vorher)}.`;
}

function finde(d, id) {
  return d.spielen.partien.find((x) => x.id === id) || d.spielen.versuche.find((x) => x.id === id) || null;
}

// Speichert die Wahl im Rückblick der Partie `id`: satz = einer der vier Sätze oder null (überspringen).
// Der gewählte Vorsatz steht bei der Partie und als offener Vorsatz für die nächste Partie. Immer nur einer gleichzeitig.
export function waehleVorsatz(d, id, satz, a) {
  const e = finde(d, id);
  if (!e) return false;
  if (satz === null) {
    e.vorsatz = null;
    if (d.spielen.vorsatz && d.spielen.vorsatz.von === id) d.spielen.vorsatz = null;
    return true;
  }
  if (!SAETZE[satz]) return false;
  const zaehler = zaehlerAus(satz, a);
  e.vorsatz = { satz, zaehler };
  d.spielen.vorsatz = { satz, von: id, zaehler };
  return true;
}

// Beim Start einer Partie: den offenen Vorsatz in die Partie übernehmen und leeren (er gilt für genau diese Partie).
export function uebernimmVorsatz(d, aktiv) {
  const v = d.spielen.vorsatz;
  if (!v || aktiv.modus === "grundmatt") return false;
  aktiv.vorsatzAus = { satz: v.satz, von: v.von, vorher: v.zaehler };
  d.spielen.vorsatz = null;
  return true;
}
