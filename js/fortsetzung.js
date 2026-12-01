// "Ab hier neu spielen": eine neue Partie gegen den Computer aus der Stellung vor einem markierten Zug des Rückblicks.
// Farbe und Stufe wie in der Partie. Sie zählt als "Fortsetzung ab Fehler" (Modus "fortsetzung"): nicht in die normale
// Stufenstatistik (die zählt nur Modus "partie"), aber gespeichert (bei den Übungen) und mit eigenem Rückblick. Reine Logik ohne DOM.

import { neueAktive } from "./partie.js";

export const MODUS_FORTSETZUNG = "fortsetzung";

// partie: der gespeicherte Eintrag der Partie (Stufe, Einstellungen); analyse: ihr Rückblick; eintrag: der markierte Zug;
// vorFen: die Stellung vor diesem Zug.
export function fortsetzungAktiv({ partie, analyse, eintrag, vorFen, now = new Date() }) {
  return neueAktive({
    modus: MODUS_FORTSETZUNG,
    farbe: analyse.farbe,
    stufe: partie.stufe,
    startFen: vorFen,
    zuruecknahme: !!partie.zuruecknahme,
    warnung: !!partie.warnung,
    extra: { fortsetzung: { von: analyse.id, ply: eintrag.ply, nr: eintrag.nr } },
    now,
  });
}

// Setzt die neue Partie als laufende Partie. Gibt false zurück, wenn schon eine läuft und nicht ersetzt werden darf.
export function starteFortsetzung(d, aktiv, { ersetzen = false } = {}) {
  if (d.spielen.aktiv && !ersetzen) return false;
  d.spielen.aktiv = aktiv;
  return true;
}
