// Prüfungen der ersten Züge des Spielers, nur aus den Zügen berechnet (keine Engine, kein DOM).
// Hier zunächst die Rochade (für den Vorsatz "Ich rochiere bis Zug 10"); der volle Eröffnungs-Check folgt in Pull Request 2.

import { Chess } from "../vendor/chess.js/chess.js";
import { parseUciMove } from "./engine.js";

export const ROCHADE_BIS_ZUG = 10;

// Hat der Spieler (farbe "w" | "b") bis einschließlich Zug `bisZug` rochiert? Zählt die Zugnummer der Partie.
export function rochiertBis(startFen, zuegeUci, farbe, bisZug = ROCHADE_BIS_ZUG) {
  const c = new Chess(startFen);
  for (const u of zuegeUci) {
    const nr = c.moveNumber();
    const seite = c.turn();
    const p = parseUciMove(u);
    const m = c.move({ from: p.from, to: p.to, promotion: p.promotion });
    if (seite === farbe && nr <= bisZug && (m.isKingsideCastle() || m.isQueensideCastle())) return true;
    if (nr > bisZug) break;
  }
  return false;
}

// ---------- Eröffnungs-Check: vier einfache Prüfungen der ersten Züge des Spielers ----------

export const MITTE_BIS_ZUG = 6;
export const ENTWICKELT_BIS_ZUG = 10;
export const ENTWICKELT_MINDESTENS = 3;
export const DAME_FRUEHESTENS_ZUG = 8;
const MITTE = ["d4", "e4", "d5", "e5"];
const START_FELDER = { w: ["b1", "g1", "c1", "f1"], b: ["b8", "g8", "c8", "f8"] };
const START_FEN = new Chess().fen();

export const CHECK_TEXTE = Object.freeze({
  rochade: "Rochiert bis Zug 10",
  mitte: "Mitte besetzt (Bauer auf d4, e4, d5 oder e5 bis Zug 6)",
  entwicklung: "Mindestens 3 Springer oder Läufer entwickelt bis Zug 10",
  dame: "Dame nicht vor Zug 8 gezogen",
});

// Berechnet die vier Prüfungen aus den Zügen (UCI) des Spielers `farbe`. Nur für Partien aus der Grundstellung
// (sonst anwendbar: false). kurz: Der Spieler hat weniger als 10 Züge gemacht (die Partie war früher zu Ende).
export function eroeffnungsCheck(startFen, zuegeUci, farbe) {
  if (startFen !== START_FEN) return { anwendbar: false, kurz: false, punkte: [] };
  const c = new Chess(startFen);
  let rochade = false;
  let mitte = false;
  let dameGezogen = false;
  const entwickelt = new Set();
  let eigene = 0;
  for (const u of zuegeUci) {
    const nr = c.moveNumber();
    const seite = c.turn();
    const p = parseUciMove(u);
    const m = c.move({ from: p.from, to: p.to, promotion: p.promotion });
    if (seite !== farbe) continue;
    eigene += 1;
    if (nr <= ROCHADE_BIS_ZUG && (m.isKingsideCastle() || m.isQueensideCastle())) rochade = true;
    if (nr <= ENTWICKELT_BIS_ZUG && (m.piece === "n" || m.piece === "b") && START_FELDER[farbe].includes(m.from)) entwickelt.add(m.from);
    if (m.piece === "q" && nr < DAME_FRUEHESTENS_ZUG) dameGezogen = true;
    if (nr <= MITTE_BIS_ZUG && MITTE.some((sq) => { const x = c.get(sq); return x && x.type === "p" && x.color === farbe; })) mitte = true;
  }
  return {
    anwendbar: true,
    kurz: eigene < ROCHADE_BIS_ZUG,
    punkte: [
      { id: "rochade", text: CHECK_TEXTE.rochade, ja: rochade },
      { id: "mitte", text: CHECK_TEXTE.mitte, ja: mitte },
      { id: "entwicklung", text: CHECK_TEXTE.entwicklung, ja: entwickelt.size >= ENTWICKELT_MINDESTENS },
      { id: "dame", text: CHECK_TEXTE.dame, ja: !dameGezogen },
    ],
  };
}
