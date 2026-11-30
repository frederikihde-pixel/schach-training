// Lernstand ohne DOM: welche Lektionen gesehen sind, Übungsergebnisse je Thema, Sicherheits-Check.
// Alles liegt im Bereich "lernen" des gespeicherten Stands (js/storage.js). Die Funktionen ändern den übergebenen
// Stand; Speichern übernimmt der Aufrufer (store.update).

import { LERNEN_CAPS } from "./storage.js";

export function lektionStand(state, id) {
  return state.lernen.lektionen[id] || null;
}

export function istGesehen(state, id) {
  return lektionStand(state, id) !== null;
}

// Erste Ansicht bleibt als Datum erhalten, "zuletzt" und "anzahl" wachsen mit jeder weiteren.
export function markiereGesehen(state, id, jetzt = new Date()) {
  const iso = jetzt.toISOString();
  const alt = state.lernen.lektionen[id];
  state.lernen.lektionen[id] = alt ? { ...alt, zuletzt: iso, anzahl: (alt.anzahl || 1) + 1 } : { gesehen: iso, zuletzt: iso, anzahl: 1 };
  return state.lernen.lektionen[id];
}

// Ergebnis eines Rätsels zu einem Thema (richtig oder nicht). Es bleiben die letzten LERNEN_CAPS.uebung.
// id (optional): Rätsel- oder Stellungs-Id, damit eine Übung nicht gleich dieselbe Aufgabe wieder stellt.
export function registriereUebung(state, thema, ok, jetzt = new Date(), id = null) {
  const liste = state.lernen.uebungen[thema] || (state.lernen.uebungen[thema] = []);
  liste.push(id ? { t: jetzt.toISOString(), ok: !!ok, id } : { t: jetzt.toISOString(), ok: !!ok });
  if (liste.length > LERNEN_CAPS.uebung) liste.splice(0, liste.length - LERNEN_CAPS.uebung);
}

// { von, richtig }: wie viele der letzten (höchstens 10) Rätsel zu diesem Thema gelöst wurden. von = 0: noch keine Übung.
export function uebungStand(state, thema) {
  const liste = state.lernen.uebungen[thema] || [];
  return { von: liste.length, richtig: liste.filter((x) => x.ok).length };
}

// ids: Ids der gestellten Stellungen (damit der nächste Durchgang andere nimmt).
export function registriereSicherheit(state, richtig, von, jetzt = new Date(), ids = []) {
  state.lernen.sicherheit.push({ t: jetzt.toISOString(), richtig, von, ids });
  if (state.lernen.sicherheit.length > LERNEN_CAPS.sicherheit) state.lernen.sicherheit.splice(0, state.lernen.sicherheit.length - LERNEN_CAPS.sicherheit);
}

// Die letzten n Durchgänge, neueste zuletzt.
export function sicherheitLetzte(state, n = 3) {
  return state.lernen.sicherheit.slice(-n);
}
