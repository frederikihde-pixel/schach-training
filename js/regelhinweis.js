// Ruhige Regelhinweise im Spiel (ohne DOM). Heute nur: en passant.
// Der Hinweis erscheint, wenn der Nutzer einen Bauern wählt, der gerade en passant schlagen kann, und ist abschaltbar
// (Einstellung "Regelhinweise anzeigen", Standard an).

export const EN_PASSANT_TEXT =
  "En passant: Der Bauer ist gerade zwei Felder gezogen. Du darfst ihn schlagen, als wäre er nur eins gezogen. Das geht nur jetzt, direkt nach seinem Zug.";

// Kann der Bauer auf `feld` jetzt (legal) en passant schlagen? chess.js kennt die Regel samt Fesselung auf der Reihe.
export function kannEnPassant(chess, feld) {
  return chess.moves({ square: feld, verbose: true }).some((m) => m.flags.includes("e"));
}

export function regelhinweiseAn(daten) {
  return daten.einstellungen.regelhinweise !== false;
}
