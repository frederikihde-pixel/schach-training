// Eröffnung ohne DOM: Welchem der drei Ziele dient ein Zug? Wird aus dem Zug berechnet (keine Erfindung):
//   Rochade      = der König rochiert (Sicherheit des Königs, der Turm kommt ins Spiel)
//   Mitte        = ein Bauer zieht auf d4, e4, d5 oder e5
//   Entwicklung  = ein Springer oder Läufer verlässt die Grundreihe
// Alles andere dient keinem der drei Ziele (das ist nicht automatisch schlecht).
// Ein Zug ist ein verbose-Zug aus chess.js ({ color, piece, from, to, flags }).

export const MITTELFELDER = ["d4", "e4", "d5", "e5"];

export function zielDesZuges(zug) {
  if (zug.flags.includes("k") || zug.flags.includes("q")) return "rochade";
  if (zug.piece === "p" && MITTELFELDER.includes(zug.to)) return "mitte";
  const grundreihe = zug.color === "w" ? "1" : "8";
  if ((zug.piece === "n" || zug.piece === "b") && zug.from[1] === grundreihe) return "entwicklung";
  return null;
}

const NOM = { p: "Der Bauer", n: "Der Springer", b: "Der Läufer", r: "Der Turm", q: "Die Dame", k: "Der König" };

export const ZIEL_NAMEN = { rochade: "Rochade", mitte: "Mitte", entwicklung: "Entwicklung" };

// Der Name des Ziels ("Mitte", "Entwicklung", "Rochade"); null, wenn der Zug keinem Ziel dient.
export function zielName(zug) {
  return ZIEL_NAMEN[zielDesZuges(zug)] || null;
}

// Ein Satz zum Ziel des Zuges. Dient der Zug keinem Ziel, gibt es keinen Satz (null): Zu einem solchen Zug steht nie "Richtig.".
export function zielSatz(zug) {
  switch (zielDesZuges(zug)) {
    case "rochade":
      return "Rochade: Der König kommt in Sicherheit, und der Turm kommt ins Spiel.";
    case "mitte":
      return "Mitte: Der Bauer besetzt ein Mittelfeld.";
    case "entwicklung":
      return `Entwicklung: ${NOM[zug.piece]} verlässt die Grundreihe.`;
    default:
      return null;
  }
}

// Halbzug-Nummer der Stellung (0 = Grundstellung, 1 = nach dem ersten Zug von Weiß ...), aus der FEN berechnet.
export function halbzugNummer(fen) {
  const t = fen.trim().split(/\s+/);
  return (Number(t[5]) - 1) * 2 + (t[1] === "b" ? 1 : 0);
}
