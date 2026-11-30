import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../../js/storage.js";
import { markiereGesehen, registriereUebung, registriereSicherheit } from "../../js/lernen.js";
import { naechsterSchritt, tageSeitLetzterPartie, PARTIE_PAUSE_TAGE, MAX_NEBENZEILEN } from "../../js/heute.js";

const JETZT = new Date("2026-11-23T10:00:00");
const vorTagen = (n) => new Date(JETZT.getTime() - n * 86400000).toISOString();
// Eingestufter Nutzer mit einer Partie von gestern, nichts fällig, nichts offen: Fall f
function basis() {
  const d = defaults(JETZT);
  d.taktik.eingestuft = true;
  d.taktik.staerke = 600;
  d.spielen.partien.push({ id: "p1", datum: vorTagen(1), modus: "partie", ausgang: "verloren" });
  d.spielen.analysen.push({ id: "p1", version: 1 });
  d.taktik.standort.push({ datum: vorTagen(5), geloest: 10, von: 20, pruefset: "einsteiger" });
  d.tagessitzung.erledigt.push({ datum: "2026-11-23", n: 10, ok: 8 }); // die Tagessitzung von heute ist erledigt: die bisherigen Fälle gelten unverändert
  return d;
}
const karte = (id, faellig, eigen = false) => ({ stufe: 1, faellig, raetsel: { id, eigen, themen: [] } });

test("Fall a: noch keine Einstufung -> Einstufung starten", () => {
  const d = defaults(JETZT);
  const s = naechsterSchritt(d, JETZT);
  assert.equal(s.fall, "a");
  assert.equal(s.knopf, "Einstufung starten");
  assert.equal(s.aktion.typ, "einstufung");
  assert.deepEqual(s.neben, [], "ohne Einstufung keine Nebenzeilen");
});

test("Fall a gewinnt vor allem Übrigen (auch vor fälligen Karten und offenen Rückblicken)", () => {
  const d = defaults(JETZT);
  d.taktik.karten.x = karte("x", "2026-11-01");
  d.spielen.partien.push({ id: "p", datum: vorTagen(10), modus: "partie" });
  assert.equal(naechsterSchritt(d, JETZT).fall, "a");
});

test("Fälligkeit: Heute nennt nie die Gesamtzahl, nur die heutige Portion (mit 0, 3 und 40 Fälligen)", () => {
  const d = ohneErledigt();
  const s0 = naechsterSchritt(d, JETZT);
  assert.equal(s0.fall, "t");
  assert.equal(s0.text, "Die Sitzung bringt Neues und dein schwächstes Thema.");
  for (const k of ["a", "b", "c"]) d.taktik.karten[k] = karte(k, "2026-11-22");
  d.taktik.karten.zukunft = karte("zukunft", "2026-11-24"); // morgen: nicht fällig
  const s3 = naechsterSchritt(d, JETZT);
  assert.equal(s3.knopf, "Tagessitzung (ca. 8 Minuten)");
  assert.equal(s3.text, "Heute dabei: 3 Wiederholungen, dazu Neues und dein schwächstes Thema.");
  d.taktik.karten.e1 = karte("e1", "2026-11-20", true);
  assert.equal(naechsterSchritt(d, JETZT).text, "Heute dabei: 4 Wiederholungen, davon 1 aus eigenen Fehlern, dazu Neues und dein schwächstes Thema.");
  const viele = ohneErledigt();
  for (let i = 0; i < 40; i++) viele.taktik.karten[`k${i}`] = karte(`k${i}`, "2026-11-1" + (i % 10));
  const s40 = naechsterSchritt(viele, JETZT);
  assert.equal(s40.fall, "t");
  assert.match(s40.text, /^Heute dabei: 6 Wiederholungen,/, "bei Rückstau höchstens 6");
  for (const x of [s0, s3, s40]) {
    assert.doesNotMatch(`${x.knopf} ${x.text} ${x.neben.map((n) => n.text).join(" ")}`, /fällig|\b40\b|\b43\b/, "keine Gesamtzahl und kein 'fällig'");
    assert.ok(!JSON.stringify(x.zahlen).includes("faellig\":"), "auch nicht in den Zahlen");
  }
  const einzeln = ohneErledigt();
  einzeln.taktik.karten.a = karte("a", "2026-11-23");
  assert.equal(naechsterSchritt(einzeln, JETZT).text, "Heute dabei: 1 Wiederholung, dazu Neues und dein schwächstes Thema.");
});

test("Fall b ist weg: Ist die Tagessitzung erledigt, steht keine Zahl und kein 'Sitzung starten (N fällig)' mehr da", () => {
  const d = basis();
  for (let i = 0; i < 12; i++) d.taktik.karten[`k${i}`] = karte(`k${i}`, "2026-11-22");
  const s = naechsterSchritt(d, JETZT);
  assert.notEqual(s.fall, "b");
  assert.equal(s.knopf, "Weiter mit: Sicherheits-Check", "der nächste Lernschritt, nicht die Wiederholungen");
  assert.match(s.text, /Die Tagessitzung ist erledigt/);
  assert.equal(naechsterSchritt(allesGelernt(), JETZT).knopf, "Sitzung starten");
  assert.doesNotMatch(`${s.knopf} ${s.text}`, /12|fällig/);
});

test("Die Tagessitzung (Fall b) gewinnt vor c, d und e", () => {
  const d = ohneErledigt();
  d.taktik.karten.a = karte("a", "2026-11-22");
  d.spielen.partien.push({ id: "p2", datum: vorTagen(30), modus: "partie" }); // offener Rückblick, aber letzte Partie ist die von gestern
  d.spielen.partien[0].datum = vorTagen(20);
  d.taktik.standort[0].datum = vorTagen(40);
  assert.equal(naechsterSchritt(d, JETZT).fall, "t");
});

test("Fall c: ein Rückblick ist offen -> 'Rückblick ansehen', der Knopf öffnet die neueste offene Partie", () => {
  const d = basis();
  d.spielen.partien.push({ id: "p2", datum: vorTagen(1), modus: "partie" });
  const s = naechsterSchritt(d, JETZT);
  assert.equal(s.fall, "c");
  assert.equal(s.knopf, "Rückblick ansehen");
  assert.deepEqual(s.aktion, { typ: "rueckblick", id: "p2" });
  d.spielen.partien.push({ id: "p3", datum: vorTagen(0), modus: "partie" });
  const s2 = naechsterSchritt(d, JETZT);
  assert.equal(s2.aktion.id, "p3", "neueste zuerst");
  assert.match(s2.text, /2 Partien warten/);
});

test("Rückblick: Grundmatts zählen nicht, Vorteil-Übungen schon", () => {
  const d = basis();
  d.spielen.versuche.push({ id: "g1", datum: vorTagen(0), modus: "grundmatt" });
  assert.equal(naechsterSchritt(d, JETZT).fall, "f");
  d.spielen.versuche.push({ id: "v1", datum: vorTagen(0), modus: "vorteil" });
  assert.equal(naechsterSchritt(d, JETZT).fall, "c");
});

test("Fall d: letzte Partie 3 Tage oder länger her -> 'Partie spielen'; 2 Tage noch nicht", () => {
  const d = basis();
  d.spielen.partien[0].datum = vorTagen(2);
  assert.equal(naechsterSchritt(d, JETZT).fall, "f", "2 Tage: noch kein Fall d");
  d.spielen.partien[0].datum = vorTagen(PARTIE_PAUSE_TAGE);
  const s = naechsterSchritt(d, JETZT);
  assert.equal(s.fall, "d");
  assert.equal(s.knopf, "Partie spielen");
  assert.equal(s.text, "Deine letzte Partie war vor 3 Tagen. Eine Partie hält dein Training im Spiel.");
  assert.deepEqual(s.aktion, { typ: "partie" });
  d.spielen.partien[0].datum = vorTagen(12);
  assert.match(naechsterSchritt(d, JETZT).text, /vor 12 Tagen/);
});

test("Fall d auch ohne jede Partie; Vorteil-Übungen und Grundmatts zählen nicht als Partie", () => {
  const d = basis();
  d.spielen.partien = [];
  d.spielen.analysen = [];
  assert.equal(naechsterSchritt(d, JETZT).fall, "d");
  assert.match(naechsterSchritt(d, JETZT).text, /noch keine Partie/);
  d.spielen.versuche.push({ id: "v", datum: vorTagen(0), modus: "vorteil" });
  d.spielen.analysen.push({ id: "v", version: 1 });
  assert.equal(naechsterSchritt(d, JETZT).fall, "d");
  assert.equal(tageSeitLetzterPartie(d, JETZT), null);
});

test("Fall e: Standortbestimmung nach 4 Wochen fällig (wenn kein früherer Fall zutrifft)", () => {
  const d = basis();
  d.taktik.standort[0].datum = vorTagen(28);
  const s = naechsterSchritt(d, JETZT);
  assert.equal(s.fall, "e");
  assert.equal(s.knopf, "Standortbestimmung");
  assert.deepEqual(s.aktion, { typ: "standort" });
  d.taktik.standort[0].datum = vorTagen(27);
  assert.equal(naechsterSchritt(d, JETZT).fall, "f", "27 Tage: noch nicht");
  const ohne = basis();
  ohne.taktik.standort = [];
  assert.equal(naechsterSchritt(ohne, JETZT).fall, "f", "wer nie eine gemacht hat, wird nicht erinnert");
});

test("Fall e wird von d verdeckt, solange keine Partie gespielt wurde (Reihenfolge a bis f)", () => {
  const d = basis();
  d.taktik.standort[0].datum = vorTagen(40);
  d.spielen.partien[0].datum = vorTagen(5);
  assert.equal(naechsterSchritt(d, JETZT).fall, "d");
  assert.ok(naechsterSchritt(d, JETZT).neben.some((n) => n.aktion.typ === "standort"), "die Erinnerung bleibt als Nebenzeile sichtbar");
});

// Alle Lernschritte erledigt (Sicherheits-Check gemacht, beide Grundmatt-Übungen mit je 5 Versuchen, keine Lektionen offen).
function allesGelernt() {
  const d = basis();
  registriereSicherheit(d, 8, 10, JETZT);
  for (const art of ["dame", "turm"]) for (let i = 0; i < 5; i++) d.spielen.versuche.push({ id: `${art}${i}`, modus: "grundmatt", art, matt: true, mattIn: 9, datum: vorTagen(1) });
  for (let i = 0; i < 10; i++) registriereUebung(d, "endgame", true, JETZT);
  for (let i = 0; i < 10; i++) registriereUebung(d, "entwicklung", true, JETZT);
  return d;
}
const LEKTIONEN = [
  { id: "matt-in-1", bereich: "mittelspiel", titel: "Matt in 1", thema: "mateIn1", uebung: true },
  { id: "gabel", bereich: "mittelspiel", titel: "Gabel", thema: "fork", uebung: true },
];

test("Fall f: nichts fällig und alles gelernt -> 'Sitzung starten'", () => {
  const s = naechsterSchritt(allesGelernt(), JETZT);
  assert.equal(s.fall, "f");
  assert.equal(s.knopf, "Sitzung starten");
  assert.deepEqual(s.aktion, { typ: "sitzung" });
});

test("Fall f: nichts fällig, aber ein Lernschritt offen -> 'Weiter mit: <Schritt>' statt Sitzung starten", () => {
  const s = naechsterSchritt(basis(), JETZT);
  assert.equal(s.fall, "f");
  assert.equal(s.knopf, "Weiter mit: Sicherheits-Check");
  assert.equal(s.aktion.typ, "lernschritt");
  assert.equal(s.aktion.schritt.art, "sicherheit");
  const d = allesGelernt();
  const l = naechsterSchritt(d, JETZT, LEKTIONEN);
  assert.equal(l.knopf, "Weiter mit: Matt in 1, Lektion");
  assert.deepEqual([l.aktion.typ, l.aktion.schritt.art, l.aktion.schritt.lektionId], ["lernschritt", "lektion", "matt-in-1"]);
  markiereGesehen(d, "matt-in-1");
  assert.equal(naechsterSchritt(d, JETZT, LEKTIONEN).knopf, "Weiter mit: Matt in 1, Übung");
  markiereGesehen(d, "gabel");
  for (let i = 0; i < 10; i++) registriereUebung(d, "mateIn1", true);
  assert.equal(naechsterSchritt(d, JETZT, LEKTIONEN).knopf, "Weiter mit: Gabel, Übung");
  for (let i = 0; i < 10; i++) registriereUebung(d, "fork", true);
  assert.equal(naechsterSchritt(d, JETZT, LEKTIONEN).knopf, "Sitzung starten");
});

test("Der Lernschritt ersetzt nur Fall f: Wiederholungen, Rückblick, Partie und Standort gehen vor", () => {
  const b = ohneErledigt();
  b.taktik.karten.a = karte("a", "2026-11-22");
  assert.equal(naechsterSchritt(b, JETZT, LEKTIONEN).fall, "t");
  const c = basis();
  c.spielen.partien.push({ id: "p2", datum: vorTagen(1), modus: "partie" });
  assert.equal(naechsterSchritt(c, JETZT, LEKTIONEN).fall, "c");
  const dd = basis();
  dd.spielen.partien[0].datum = vorTagen(4);
  assert.equal(naechsterSchritt(dd, JETZT, LEKTIONEN).fall, "d");
  const e = basis();
  e.taktik.standort[0].datum = vorTagen(40);
  assert.equal(naechsterSchritt(e, JETZT, LEKTIONEN).fall, "e");
  assert.equal(naechsterSchritt(defaults(JETZT), JETZT, LEKTIONEN).fall, "a");
});

test("Etwas läuft: Fortsetzen geht allen Fällen voraus", () => {
  const d = defaults(JETZT);
  d.taktik.aktiv = { typ: "einstufung", plan: [], index: 3 };
  let s = naechsterSchritt(d, JETZT);
  assert.deepEqual([s.fall, s.knopf, s.aktion.typ], ["fortsetzen", "Sitzung fortsetzen", "sitzung-fortsetzen"]);
  const e = basis();
  e.spielen.aktiv = { modus: "partie", zuege: [] };
  e.taktik.karten.a = karte("a", "2026-11-01");
  s = naechsterSchritt(e, JETZT);
  assert.deepEqual([s.fall, s.knopf, s.aktion.typ], ["fortsetzen", "Partie fortsetzen", "partie-fortsetzen"]);
});

test("Höchstens zwei Nebenzeilen, nie dasselbe wie der Hauptknopf, keine Doppelung 'Sitzung starten' bei Fall b", () => {
  const d = ohneErledigt();
  d.taktik.karten.a = karte("a", "2026-11-22");
  d.spielen.partien.push({ id: "p2", datum: vorTagen(1), modus: "partie" });
  d.taktik.standort[0].datum = vorTagen(40);
  const s = naechsterSchritt(d, JETZT);
  assert.equal(s.fall, "t");
  assert.ok(s.neben.length <= MAX_NEBENZEILEN);
  assert.deepEqual(s.neben.map((n) => n.text), ["Rückblick offen: 1", "Standortbestimmung ist fällig"]);
  assert.ok(!s.neben.some((n) => n.aktion.typ === "sitzung"));
  // Fall f ohne offenen Lernschritt: Nebenzeile Partie spielen kommt, Sitzung nicht doppelt
  const f = naechsterSchritt(allesGelernt(), JETZT);
  assert.deepEqual(f.neben.map((n) => n.text), ["Partie spielen"]);
  // Fall f mit offenem Lernschritt: Die Sitzung ist nicht mehr der Hauptknopf und bleibt als Nebenzeile erreichbar.
  const g = naechsterSchritt(basis(), JETZT);
  assert.deepEqual(g.neben.map((n) => n.text), ["Partie spielen", "Sitzung starten"]);
});

test("Keine Gamification: kein Wort zu Serien, Punkten oder Auszeichnungen in den Texten", () => {
  const fälle = [defaults(JETZT), basis()];
  const d = basis();
  d.taktik.karten.a = karte("a", "2026-11-22");
  fälle.push(d);
  for (const x of fälle) {
    const s = naechsterSchritt(x, JETZT);
    const alles = [s.knopf, s.text, ...s.neben.map((n) => n.text)].join(" ");
    assert.doesNotMatch(alles, /Serie|Streak|Punkte|Abzeichen|Bravo|Super|Glückwunsch|Tag in Folge/i);
  }
});

// ---- Tagessitzung (Hauptknopf, solange sie heute nicht erledigt ist) ----
function ohneErledigt() {
  const d = basis();
  d.tagessitzung.erledigt = [];
  d.taktik.staerke = 1200; // ab 1000 kein kurzer Sicherheits-Check
  return d;
}

test("Tagessitzung: nichts fällig, nichts offen -> 'Tagessitzung (ca. 8 Minuten)', die Sitzung bleibt keine Nebenzeile", () => {
  const s = naechsterSchritt(ohneErledigt(), JETZT);
  assert.equal(s.fall, "t");
  assert.equal(s.knopf, "Tagessitzung (ca. 8 Minuten)");
  assert.equal(s.aktion.typ, "tagessitzung");
  assert.match(s.text, /Neues und dein schwächstes Thema/);
  assert.ok(!s.neben.some((n) => n.aktion.typ === "sitzung"));
});

test("Tagessitzung: Rückblick, Partie und Standortbestimmung gehen weiter vor", () => {
  const d = ohneErledigt();
  d.spielen.analysen = [];
  assert.equal(naechsterSchritt(d, JETZT).fall, "c");
  const e = ohneErledigt();
  e.spielen.partien[0].datum = vorTagen(5);
  assert.equal(naechsterSchritt(e, JETZT).fall, "d");
});

test("Tagessitzung: Länge aus der Einstellung, Lektion und Check verlängern die Schätzung", () => {
  const d = ohneErledigt();
  d.einstellungen.tagessitzung = "kurz";
  assert.equal(naechsterSchritt(d, JETZT).knopf, "Tagessitzung (ca. 5 Minuten)");
  d.einstellungen.tagessitzung = "lang";
  d.taktik.staerke = 800;
  assert.equal(naechsterSchritt(d, JETZT).knopf, "Tagessitzung (ca. 14 Minuten)", "15 Rätsel plus Check");
});

test("Tagessitzung: neue Lektion zuerst, dazu die Nebenzeile 'Ohne Lektion starten'; höchstens eine Lektion pro Tag", () => {
  const d = ohneErledigt();
  const lektionen = [{ id: "gabel", bereich: "mittelspiel", titel: "Gabel", thema: "fork", uebung: true }, { id: "fesselung", bereich: "mittelspiel", titel: "Fesselung", thema: "pin", uebung: true }];
  d.lernen.sicherheit.push({ t: vorTagen(1), richtig: 8, von: 10 });
  const s = naechsterSchritt(d, JETZT, lektionen);
  assert.equal(s.fall, "t");
  assert.match(s.text, /Zuerst eine kurze Lektion: Gabel/);
  assert.equal(s.neben[0].text, "Ohne Lektion starten");
  assert.deepEqual(s.neben[0].aktion, { typ: "tagessitzung", ohneLektion: true });
  assert.equal(s.zahlen.tagMinuten, 10);
  d.tagessitzung.lektionDatum = "2026-11-23";
  const t = naechsterSchritt(d, JETZT, lektionen);
  assert.doesNotMatch(t.text, /Lektion/);
  assert.ok(!t.neben.some((n) => n.text === "Ohne Lektion starten"));
});

test("Tagessitzung läuft: 'Tagessitzung fortsetzen' (Rätsel oder kurzer Check), sonst 'Sitzung fortsetzen'", () => {
  const d = ohneErledigt();
  d.taktik.aktiv = { typ: "sitzung", plan: [], index: 0, ergebnisse: [], tag: { datum: "2026-11-23" } };
  assert.equal(naechsterSchritt(d, JETZT).knopf, "Tagessitzung fortsetzen");
  d.taktik.aktiv = { typ: "sitzung", plan: [], index: 0, ergebnisse: [] };
  assert.equal(naechsterSchritt(d, JETZT).knopf, "Sitzung fortsetzen");
  d.taktik.aktiv = null;
  d.tagessitzung.lauf = { datum: "2026-11-23", phase: "check" };
  assert.equal(naechsterSchritt(d, JETZT).knopf, "Tagessitzung fortsetzen");
  d.tagessitzung.lauf = { datum: "2026-11-22", phase: "check" };
  assert.equal(naechsterSchritt(d, JETZT).fall, "t", "ein Rest von gestern ist kein Fortsetzen");
});

test("Heute erledigt: danach gelten wieder die bisherigen Fälle (Lernschritt, Sitzung), ohne Zahl der Fälligen", () => {
  const d = basis();
  d.taktik.karten.a = karte("a", "2026-11-22");
  assert.equal(naechsterSchritt(d, JETZT).fall, "f");
});
