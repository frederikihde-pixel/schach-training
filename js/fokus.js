// Fokus-Rückblick: Wendepunkt, Muster-Zeile, Reihenfolge der Liste und Vergleich mit der eigenen Einschätzung.
// Reine Logik ohne DOM; die Seite (js/pages/rueckblick.js) formuliert nichts selbst.

import { Chess } from "../vendor/chess.js/chess.js";
import { sanDeutsch } from "./analyse.js";

export const SICHTBAR = 3; // so viele Einträge zeigt die Liste zuerst
export const WENDE_VON = -50; // Bewertung vorher besser als dies ...
export const WENDE_NACH = -150; // ... und nachher schlechter als dies (Centipawn, aus Sicht des Spielers)

export const ANTWORTEN = Object.freeze([
  { id: "figur", text: "Figur eingestellt" },
  { id: "drohung", text: "Drohung übersehen" },
  { id: "chance", text: "Angriff oder Matt verpasst" },
  { id: "gegner", text: "Der Gegner war besser" },
  { id: "unklar", text: "Weiß nicht" },
  { id: "uebersprungen", text: "Überspringen" },
]);
const URSACHE_ANTWORT = ["figur", "drohung", "chance"];

// Zählt die Ursachen. "Matt erlaubt" zählt als "Drohung übersehen".
export function zaehleUrsachen(eintraege) {
  const z = { figur: 0, drohung: 0, chance: 0, sonstig: 0 };
  for (const e of eintraege) z[e.ursache === "matt" ? "drohung" : e.ursache] += 1;
  return z;
}

const mehrzahl = (n, eins, viele) => `${n} ${n === 1 ? eins : viele}`;

// Teile der Muster-Zeile, zum Beispiel ["2 Figuren eingestellt", "1 Drohung übersehen"]; leer, wenn nichts gefunden wurde.
export function musterTeile(z) {
  const t = [];
  if (z.figur) t.push(mehrzahl(z.figur, "Figur eingestellt", "Figuren eingestellt"));
  if (z.drohung) t.push(mehrzahl(z.drohung, "Drohung übersehen", "Drohungen übersehen"));
  if (z.chance) t.push(mehrzahl(z.chance, "Chance verpasst", "Chancen verpasst"));
  if (z.sonstig) t.push(mehrzahl(z.sonstig, "sonstiger Fehler", "sonstige Fehler"));
  return t;
}

export function musterText(z) {
  const t = musterTeile(z);
  return t.length ? `In dieser Partie: ${t.join(", ")}` : "Keine groben Fehler gefunden";
}

// Reihenfolge der Liste: Patzer, verpasste Chance, Fehler; jeweils größter Verlust zuerst. Gibt Indizes in a.eintraege zurück.
const RANG = { patzer: 0, chance: 1, fehler: 2 };
export function reihenfolge(eintraege) {
  return eintraege
    .map((e, i) => i)
    .sort((x, y) => {
      const a = eintraege[x];
      const b = eintraege[y];
      return RANG[a.art] - RANG[b.art] || b.verlust - a.verlust || a.ply - b.ply;
    });
}

function sanAn(a, ply) {
  const c = new Chess(a.startFen);
  for (const u of a.zuegeUci.slice(0, ply)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const u = a.zuegeUci[ply];
  return sanDeutsch(c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
}

// Wendepunkt: der erste Zug des Spielers, nach dem die Bewertung (aus seiner Sicht) von besser als -50 auf schlechter als
// -150 fiel. Gibt es keinen, gilt der größte Patzer; gibt es keinen Patzer: kein klarer Wendepunkt.
// Ergebnis: { art: "wende" | "patzer" | "keiner", ply, nr, san, index, text } (index = Eintrag in a.eintraege oder -1).
export function wendepunkt(a) {
  const mit = (art, ply, nr) => {
    const index = a.eintraege.findIndex((e) => e.ply === ply);
    const san = index >= 0 ? a.eintraege[index].san : sanAn(a, ply);
    const label = art === "wende" ? "Wendepunkt" : "Größter Patzer";
    return { art, ply, nr, san, index, text: `${label}: Zug ${nr}, ${san}` };
  };
  const z = a.zuege.find((x) => typeof x.vor === "number" && typeof x.nach === "number" && x.vor > WENDE_VON && x.nach < WENDE_NACH);
  if (z) return mit("wende", z.ply, z.nr);
  let beste = null;
  for (const e of a.eintraege) if (e.art === "patzer" && (!beste || e.verlust > beste.verlust)) beste = e;
  if (beste) return mit("patzer", beste.ply, beste.nr);
  return { art: "keiner", ply: null, nr: null, san: null, index: -1, text: "Kein klarer Wendepunkt" };
}

// ---------- Selbsteinschätzung ----------

export function antwortText(id) {
  const x = ANTWORTEN.find((e) => e.id === id);
  return x ? x.text : null;
}

// Vergleich nach der Analyse; null bei "Weiß nicht", "Überspringen" oder ohne Antwort (keine Wertung).
export function vergleichText(einschaetzung, z) {
  if (!URSACHE_ANTWORT.includes(einschaetzung) && einschaetzung !== "gegner") return null;
  const t = musterTeile(z);
  return `Du hast vermutet: ${antwortText(einschaetzung)}. Die Analyse zeigt: ${t.length ? t.join(", ") : "keine groben Fehler"}.`;
}

// Passt die Vermutung zur häufigsten Ursache? true/false, oder null, wenn es nichts zu vergleichen gibt.
// "Der Gegner war besser" passt, wenn die Analyse keine eigene Figur, Drohung oder Chance fand.
export function passt(einschaetzung, z) {
  const gesamt = z.figur + z.drohung + z.chance;
  if (einschaetzung === "gegner") return gesamt === 0;
  if (!URSACHE_ANTWORT.includes(einschaetzung)) return null;
  if (gesamt === 0) return null;
  return z[einschaetzung] === Math.max(z.figur, z.drohung, z.chance);
}

// Trägt die Antwort in die Partie ein (d: Speicherstand). Gibt true zurück, wenn die Partie gefunden wurde.
export function setzeEinschaetzung(d, id, wert) {
  const e = d.spielen.partien.find((x) => x.id === id) || d.spielen.versuche.find((x) => x.id === id);
  if (!e || !ANTWORTEN.some((a) => a.id === wert)) return false;
  e.einschaetzung = wert;
  return true;
}
