// Regeln der Startseite "Heute": Welcher Schritt wird vorgeschlagen? Reine Logik auf dem Speicherstand, kein DOM.
// Die Regeln stehen in docs/HEUTE.md. Der erste zutreffende Fall gilt:
//   0 etwas läuft (Sitzung, Einstufung, Standortbestimmung oder Partie)  -> Fortsetzen
//   a noch keine Einstufung                                            -> Einstufung starten
//   b fällige Wiederholungen oder eigene Fehler                         -> Tagessitzung (ist sie heute schon erledigt: Sitzung starten, N fällig)
//   c ein Rückblick ist offen                                           -> Rückblick ansehen
//   d letzte Partie liegt 3 Tage oder länger zurück (oder keine)         -> Partie spielen
//   e Standortbestimmung nach 4 Wochen fällig                           -> Standortbestimmung
//   f sonst: Tagessitzung (heute noch nicht erledigt); ist sie erledigt:
//       ist ein Lernschritt offen (Lernpfad, js/lernpfad.js)           -> Weiter mit: <Schritt>, zum Beispiel "Gabel, Lektion"
//       sonst (alles erledigt, oder noch keine Lektionen geladen)       -> Sitzung starten
// Die Tagessitzung (js/tagessitzung.js) gilt erst nach der Einstufung. Läuft sie schon, heißt der Knopf "Tagessitzung fortsetzen".

import { dayKey, dueCards } from "./leitner.js";
import { offeneRueckblicke } from "./rueckblick.js";
import { standortReminder } from "./storage.js";
import { empfohlenerSchritt } from "./lernpfad.js";
import { groesseVon, heuteErledigt, lektionVorschlag, checkNoetig, dauerMinuten } from "./tagessitzung.js";

export const PARTIE_PAUSE_TAGE = 3;
export const MAX_NEBENZEILEN = 2;

const tagNummer = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
};

// Tage seit der letzten Partie (Modus "partie"); null, wenn noch keine gespielt wurde.
export function tageSeitLetzterPartie(d, now) {
  const partien = d.spielen.partien.filter((p) => p.modus === "partie");
  if (!partien.length) return null;
  const letzte = partien.reduce((a, b) => (a.datum >= b.datum ? a : b));
  return tagNummer(dayKey(now)) - tagNummer(dayKey(new Date(letzte.datum)));
}

const mehrzahl = (n, eins, viele) => (n === 1 ? eins : viele);

// Gibt { fall, knopf, text, aktion, neben: [{ text, aktion }], zahlen } zurück.
// aktion: { typ, id? } mit typ "sitzung-fortsetzen", "partie-fortsetzen", "einstufung", "sitzung", "rueckblick", "partie", "standort",
// "lernschritt" (dann steht der Schritt unter `schritt`).
// lektionen: die Liste aus data/lektionen/index.json (ohne sie gibt es nur die Schritte, die nicht von Lektionen abhängen).
export function naechsterSchritt(d, now = new Date(), lektionen = []) {
  const heute = dayKey(now);
  const t = d.taktik;
  const faellig = dueCards(t.karten, heute);
  const eigeneFaellig = faellig.filter((c) => c.raetsel && c.raetsel.eigen).length;
  const offen = offeneRueckblicke(d.spielen);
  const tage = tageSeitLetzterPartie(d, now);
  const standortFaellig = standortReminder(d, now) !== null;
  const partieNoetig = tage === null || tage >= PARTIE_PAUSE_TAGE;
  const lern = empfohlenerSchritt(d, lektionen);
  const erledigt = heuteErledigt(d, heute);
  const lauf = d.tagessitzung.lauf;
  const checkOffen = !t.aktiv && !!lauf && lauf.datum === heute && lauf.phase === "check";
  const tagLektion = lektionVorschlag(lern, d.tagessitzung.lektionDatum, heute);
  const tagCheck = checkNoetig(t.staerke);
  const tagMinuten = dauerMinuten({ anzahl: groesseVon(d.einstellungen.tagessitzung), lektion: !!tagLektion, check: tagCheck });
  const zahlen = { tagMinuten, faellig: faellig.length, eigeneFaellig, offeneRueckblicke: offen.length, tageSeitPartie: tage, standortFaellig, lernschritt: lern ? lern.schritt.id : null };

  function tagText() {
    const teile = [];
    if (faellig.length > 0) teile.push(`${faellig.length} ${mehrzahl(faellig.length, "Wiederholung ist", "Wiederholungen sind")} fällig${eigeneFaellig ? `, ${eigeneFaellig} davon aus eigenen Fehlern` : ""}.`);
    else teile.push("Heute ist nichts fällig. Die Sitzung bringt Neues und dein schwächstes Thema.");
    if (tagLektion) teile.push(`Zuerst eine kurze Lektion: ${tagLektion.titel}.`);
    return teile.join(" ");
  }
  const rueckblickAktion = { typ: "rueckblick", id: offen.length === 1 ? offen[0].id : offen.length ? offen[0].id : null };
  const alle = {
    sitzungFortsetzen: { fall: "fortsetzen", knopf: "Sitzung fortsetzen", text: "Du hast eine Sitzung angefangen. Mach dort weiter.", aktion: { typ: "sitzung-fortsetzen" } },
    tagFortsetzen: { fall: "fortsetzen", knopf: "Tagessitzung fortsetzen", text: "Du hast die Tagessitzung angefangen. Mach dort weiter.", aktion: { typ: "tagessitzung-fortsetzen" } },
    tagessitzung: {
      fall: "t",
      knopf: `Tagessitzung (ca. ${tagMinuten} ${mehrzahl(tagMinuten, "Minute", "Minuten")})`,
      text: tagText(),
      aktion: { typ: "tagessitzung" },
    },
    partieFortsetzen: { fall: "fortsetzen", knopf: "Partie fortsetzen", text: "Du hast eine Partie angefangen. Mach dort weiter.", aktion: { typ: "partie-fortsetzen" } },
    einstufung: { fall: "a", knopf: "Einstufung starten", text: "Zehn Rätsel zeigen, wo du stehst. Danach passt sich alles an dich an.", aktion: { typ: "einstufung" } },
    faellig: {
      fall: "b",
      knopf: `Sitzung starten (${faellig.length} fällig)`,
      text: `${faellig.length} ${mehrzahl(faellig.length, "Wiederholung ist", "Wiederholungen sind")} fällig${eigeneFaellig ? `, ${eigeneFaellig} davon aus eigenen Fehlern` : ""}.`,
      aktion: { typ: "sitzung" },
    },
    rueckblick: {
      fall: "c",
      knopf: "Rückblick ansehen",
      text: offen.length === 1 ? "Eine Partie wartet auf ihren Rückblick. Er zeigt dir deine größten Fehler." : `${offen.length} Partien warten auf ihren Rückblick. Er zeigt dir deine größten Fehler.`,
      aktion: rueckblickAktion,
    },
    partie: {
      fall: "d",
      knopf: "Partie spielen",
      text: tage === null ? "Du hast noch keine Partie gespielt. Eine Partie zeigt, ob du das Gelernte auch im Spiel nutzt." : `Deine letzte Partie war vor ${tage} ${mehrzahl(tage, "Tag", "Tagen")}. Eine Partie hält dein Training im Spiel.`,
      aktion: { typ: "partie" },
    },
    standort: { fall: "e", knopf: "Standortbestimmung", text: "Deine letzte Standortbestimmung ist vier Wochen her. Sie zeigt deinen echten Fortschritt.", aktion: { typ: "standort" } },
    sitzung: { fall: "f", knopf: "Sitzung starten", text: "Heute ist nichts fällig. Eine kurze Sitzung mit neuen Rätseln hält dich in Übung.", aktion: { typ: "sitzung" } },
    lernschritt: lern && {
      fall: "f",
      knopf: `Weiter mit: ${lern.schritt.titel}`,
      text: "Heute ist nichts fällig. Du kannst mit dem nächsten Lernschritt weitermachen.",
      aktion: { typ: "lernschritt", schritt: lern.schritt },
    },
  };

  let haupt;
  if (t.aktiv) haupt = t.aktiv.tag ? alle.tagFortsetzen : alle.sitzungFortsetzen;
  else if (checkOffen) haupt = alle.tagFortsetzen;
  else if (d.spielen.aktiv) haupt = alle.partieFortsetzen;
  else if (!t.eingestuft) haupt = alle.einstufung;
  else if (faellig.length > 0) haupt = erledigt ? alle.faellig : alle.tagessitzung;
  else if (offen.length > 0) haupt = alle.rueckblick;
  else if (partieNoetig) haupt = alle.partie;
  else if (standortFaellig) haupt = alle.standort;
  else haupt = erledigt ? alle.lernschritt || alle.sitzung : alle.tagessitzung;

  // Höchstens zwei ruhige Nebenzeilen, nie dasselbe wie der Hauptknopf. Reihenfolge: Rückblick, Standortbestimmung, Partie, Sitzung.
  const kandidaten = [];
  if (haupt.fall === "t" && tagLektion) kandidaten.push({ fall: "t", text: "Ohne Lektion starten", aktion: { typ: "tagessitzung", ohneLektion: true } });
  if (offen.length > 0) kandidaten.push({ fall: "c", text: `Rückblick offen: ${offen.length}`, aktion: rueckblickAktion });
  if (standortFaellig && t.eingestuft) kandidaten.push({ fall: "e", text: "Standortbestimmung ist fällig", aktion: { typ: "standort" } });
  if (t.eingestuft) kandidaten.push({ fall: "d", text: "Partie spielen", aktion: { typ: "partie" } });
  if (t.eingestuft) kandidaten.push({ fall: "s", text: "Sitzung starten", aktion: { typ: "sitzung" } });
  const neben = kandidaten.filter((k) => (k.fall !== haupt.fall || (k.fall === "t" && k.aktion.ohneLektion)) && !(haupt.aktion.typ === "sitzung" && k.aktion.typ === "sitzung") && !(haupt.fall === "t" && k.fall === "s")).slice(0, MAX_NEBENZEILEN).map(({ text, aktion }) => ({ text, aktion }));
  // Läuft etwas, ist die Fortsetzung der Hauptknopf; die Nebenzeilen bleiben dieselben.
  return { ...haupt, neben, zahlen };
}
