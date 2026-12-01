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
