import test from "node:test";
import assert from "node:assert/strict";
import { defaults } from "../../js/storage.js";
import { makeRng } from "../../js/session.js";
import { dueCards } from "../../js/leitner.js";
import {
  quoten, aktualisiereRueckstau, waehleWiederholungen, schwacheThemen, waehleSchwaeche, lernThema, lektionVorschlag, dauerMinuten,
  heuteErledigt, bereiteVor, baueListe, mehrUeben, checkNoetig, groesseVon, GROESSEN,
} from "../../js/tagessitzung.js";

const HEUTE = "2026-11-30";
const JETZT = new Date("2026-11-30T10:00:00");
const karte = (id, faellig, eigen = false) => ({ stufe: 1, faellig, raetsel: { id, eigen, themen: eigen ? ["eigenerFehler"] : ["fork"] } });
const raetsel = (id, themen = ["fork"]) => ({ id, themen, rating: 500 });
const tageVor = (n) => new Date(JETZT.getTime() - n * 86400000).toISOString();
const versuch = (tage, th, ok) => ({ id: `v${Math.random()}`, t: tageVor(tage), ok, ms: 5000, r: 500, th });

test("Größen: kurz 6, normal 10, lang 15; unbekannte Einstellung ergibt normal", () => {
  assert.deepEqual({ ...GROESSEN }, { kurz: 6, normal: 10, lang: 15 });
  assert.equal(groesseVon("lang"), 15);
  assert.equal(groesseVon("xyz"), 10);
});

test("Quoten: Normal 4 Wiederholungen, 3 Neues, 3 Schwäche; immer zusammen die Größe", () => {
  assert.deepEqual(quoten(10), { wiederholung: 4, schwaeche: 3, lernschritt: 3 });
  for (const g of [6, 10, 15]) {
    const q = quoten(g);
    assert.equal(q.wiederholung + q.schwaeche + q.lernschritt, g);
  }
});

test("Rückstau: ab mehr als 20 fälligen Karten bis zu 6 Wiederholungen, bis weniger als 10 anliegen", () => {
  assert.equal(aktualisiereRueckstau(false, 20), false);
  assert.equal(aktualisiereRueckstau(false, 21), true);
  assert.equal(aktualisiereRueckstau(true, 15), true, "dazwischen bleibt der Rückstau");
  assert.equal(aktualisiereRueckstau(true, 10), true);
  assert.equal(aktualisiereRueckstau(true, 9), false);
  assert.equal(aktualisiereRueckstau(false, 15), false);
  assert.equal(quoten(10, true).wiederholung, 6);
  assert.equal(quoten(6, true).wiederholung, 4, "kurze Sitzung: es bleibt Platz für Neues");
  assert.equal(quoten(10, true).wiederholung + quoten(10, true).schwaeche + quoten(10, true).lernschritt, 10);
});

test("Wiederholungen: zuerst bis zu 3 eigene Fehler, dann die ältesten fälligen, höchstens die Quote", () => {
  const karten = {};
  for (const [id, f, e] of [["a", "2026-11-20", false], ["b", "2026-11-21", false], ["e1", "2026-11-28", true], ["e2", "2026-11-27", true], ["e3", "2026-11-29", true], ["e4", "2026-11-26", true], ["c", "2026-11-22", false]]) karten[id] = karte(id, f, e);
  const w = waehleWiederholungen(dueCards(karten, HEUTE), 4);
  assert.deepEqual(w.map((x) => x.puzzle.id), ["e4", "e2", "e1", "a"], "drei eigene (älteste zuerst), dann die älteste normale");
  assert.deepEqual(w.map((x) => x.etikett), ["Eigener Fehler", "Eigener Fehler", "Eigener Fehler", "Wiederholung"]);
  assert.ok(w.every((x) => x.art === "wiederholung"));
  assert.equal(waehleWiederholungen([], 4).length, 0);
  assert.equal(waehleWiederholungen(dueCards({ a: karte("a", "2026-11-20") }, HEUTE), 4).length, 1);
});

test("Schwache Themen: nur die letzten 30 Tage, mindestens 5 Versuche, schwächstes zuerst, höchstens drei", () => {
  const v = [];
  for (let i = 0; i < 6; i++) v.push(versuch(2 + i, ["fork"], i < 2)); // 2 von 6
  for (let i = 0; i < 5; i++) v.push(versuch(3, ["pin"], i < 4)); // 4 von 5
  for (let i = 0; i < 5; i++) v.push(versuch(40, ["skewer"], false)); // zu alt
  for (let i = 0; i < 4; i++) v.push(versuch(1, ["mateIn1"], false)); // zu wenig
  for (let i = 0; i < 5; i++) v.push(versuch(1, ["eigenerFehler"], false)); // zählt nie
  for (let i = 0; i < 5; i++) v.push({ id: "alt", t: tageVor(1), ok: false, ms: 1, r: 1 }); // alte Daten ohne Themen
  for (let i = 0; i < 5; i++) v.push(versuch(4, ["hangingPiece"], i < 3)); // 3 von 5
  for (let i = 0; i < 5; i++) v.push(versuch(4, ["mateIn2"], true)); // 5 von 5
  const s = schwacheThemen(v, HEUTE);
  assert.deepEqual(s.map((x) => x.tag), ["fork", "hangingPiece", "pin"]);
  assert.equal(s[0].n, 6);
  assert.deepEqual(schwacheThemen([], HEUTE), []);
});

test("Wechsel: das Thema von gestern ist heute nicht dran; sonst das am längsten nicht gewählte", () => {
  const k = [{ tag: "a" }, { tag: "b" }, { tag: "c" }];
  assert.equal(waehleSchwaeche(k, [], HEUTE), "a", "ohne Verlauf das schwächste");
  assert.equal(waehleSchwaeche(k, [{ datum: "2026-11-29", tag: "a" }], HEUTE), "b", "gestern a, heute nicht a");
  assert.equal(waehleSchwaeche(k, [{ datum: "2026-11-28", tag: "a" }, { datum: "2026-11-29", tag: "b" }], HEUTE), "c", "c war noch nie dran");
  assert.equal(waehleSchwaeche(k, [{ datum: "2026-11-27", tag: "c" }, { datum: "2026-11-28", tag: "a" }, { datum: "2026-11-29", tag: "b" }], HEUTE), "c", "dann das am längsten zurückliegende");
  assert.equal(waehleSchwaeche([{ tag: "a" }], [{ datum: "2026-11-29", tag: "a" }], HEUTE), "a", "nur ein Kandidat: es bleibt dabei");
  assert.equal(waehleSchwaeche([], [], HEUTE), null);
  assert.equal(waehleSchwaeche(k, [{ datum: HEUTE, tag: "a" }], HEUTE), "a", "ein Eintrag von heute selbst zählt nicht als gestern");
});

test("Wechsel über eine Woche: dasselbe Thema nie an zwei Tagen hintereinander", () => {
  const k = [{ tag: "a" }, { tag: "b" }, { tag: "c" }];
  const verlauf = [];
  let letzte = null;
  for (let tag = 20; tag <= 28; tag++) {
    const heute = `2026-11-${tag}`;
    const t = waehleSchwaeche(k, verlauf, heute);
    assert.notEqual(t, letzte);
    verlauf.push({ datum: heute, tag: t });
    letzte = t;
  }
});

test("Lernthema und Lektion des Tages", () => {
  const idx = [{ id: "gabel", thema: "fork" }];
  assert.equal(lernThema({ schritt: { art: "uebung", thema: "pin" } }, idx), "pin");
  assert.equal(lernThema({ schritt: { art: "lektion", lektionId: "gabel" } }, idx), "fork");
  assert.equal(lernThema({ schritt: { art: "sicherheit" } }, idx), null);
  assert.equal(lernThema(null, idx), null);
  const lern = { schritt: { art: "lektion", lektionId: "gabel", titel: "Gabel, Lektion" } };
  assert.deepEqual(lektionVorschlag(lern, null, HEUTE), { id: "gabel", titel: "Gabel" });
  assert.equal(lektionVorschlag(lern, HEUTE, HEUTE), null, "höchstens eine neue Lektion pro Tag");
  assert.equal(lektionVorschlag({ schritt: { art: "uebung", thema: "fork" } }, null, HEUTE), null);
  assert.equal(lektionVorschlag(null, null, HEUTE), null);
});

test("Dauer: 10 Rätsel sind etwa 8 Minuten, Lektion und Check kommen dazu", () => {
  assert.equal(dauerMinuten({ anzahl: 10 }), 8);
  assert.equal(dauerMinuten({ anzahl: 10, lektion: true, check: true }), 12);
  assert.equal(dauerMinuten({ anzahl: 6 }), 5);
  assert.equal(dauerMinuten({ anzahl: 15 }), 12);
  assert.equal(checkNoetig(999), true);
  assert.equal(checkNoetig(1000), false);
  assert.equal(checkNoetig(null), false);
});

function stand() {
  const d = defaults(JETZT);
  d.taktik.eingestuft = true;
  d.taktik.staerke = 1200;
  return d;
}

test("Vorbereitung: Rückstau und Hinweis, Größe aus der Einstellung, Check nur unter 1000", () => {
  const d = stand();
  for (let i = 0; i < 25; i++) d.taktik.karten[`k${i}`] = karte(`k${i}`, "2026-11-2" + (i % 9));
  const faellig = dueCards(d.taktik.karten, HEUTE);
  const v = bereiteVor(d, { heute: HEUTE, faellig, lern: null });
  assert.equal(v.rueckstau, true);
  assert.equal(v.wiederholungen.length, 6);
  assert.equal(v.hinweis, "Einige Wiederholungen warten. Eine kurze Runde reicht.");
  assert.doesNotMatch(v.hinweis, /\d/, "der Hinweis nennt keine Zahl");
  assert.equal(v.check, false);
  assert.equal(v.minuten, 8);
  d.einstellungen.tagessitzung = "lang";
  d.taktik.staerke = 800;
  const v2 = bereiteVor(d, { heute: HEUTE, faellig: [], lern: null });
  assert.equal(v2.groesse, 15);
  assert.equal(v2.check, true);
  assert.equal(v2.hinweis, "");
  assert.equal(v2.minuten, 14);
});

test("Liste: 10 Rätsel mit 4 Wiederholungen, 3 neuen zum Lernschritt und 3 zur Schwäche, mit Etiketten", () => {
  const d = stand();
  for (let i = 0; i < 6; i++) d.taktik.karten[`k${i}`] = karte(`k${i}`, "2026-11-1" + i);
  for (let i = 0; i < 6; i++) d.taktik.versuche.push(versuch(3, ["pin"], false));
  const lern = { schritt: { art: "uebung", thema: "fork", titel: "Gabel, Übung" } };
  const v = bereiteVor(d, { heute: HEUTE, faellig: dueCards(d.taktik.karten, HEUTE), lern });
  assert.equal(v.schwaecheTag, "pin");
  assert.equal(v.lernThema, "fork");
  const neu = Array.from({ length: 10 }, (_, i) => raetsel(`n${i}`, ["fork"]));
  const sw = Array.from({ length: 10 }, (_, i) => raetsel(`s${i}`, ["pin"]));
  const liste = baueListe(v, { neuLernschritt: neu, neuAllgemein: [], schwaeche: sw, rng: makeRng(1) });
  assert.equal(liste.length, 10);
  assert.deepEqual(liste.map((x) => x.quelle).reduce((a, q) => ({ ...a, [q]: (a[q] || 0) + 1 }), {}), { wiederholung: 4, lernschritt: 3, schwaeche: 3 });
  assert.ok(liste.filter((x) => x.quelle === "lernschritt").every((x) => /^Neu: /.test(x.etikett)));
  assert.ok(liste.filter((x) => x.quelle === "schwaeche").every((x) => /^Schwäche: /.test(x.etikett)));
  assert.equal(new Set(liste.map((x) => x.puzzle.id)).size, 10, "kein Rätsel doppelt");
  assert.ok(liste.every((x) => x.etikett));
  // gleicher Startwert, gleiche Liste
  const nochmal = baueListe(v, { neuLernschritt: neu, neuAllgemein: [], schwaeche: sw, rng: makeRng(1) });
  assert.deepEqual(nochmal.map((x) => x.puzzle.id), liste.map((x) => x.puzzle.id));
});

test("Liste: fehlende Wiederholungen und fehlende Schwäche werden mit Neuem aufgefüllt", () => {
  const d = stand();
  const v = bereiteVor(d, { heute: HEUTE, faellig: [], lern: null });
  assert.equal(v.schwaecheTag, null);
  const allgemein = Array.from({ length: 30 }, (_, i) => raetsel(`a${i}`, ["mateIn1"]));
  const liste = baueListe(v, { neuAllgemein: allgemein, rng: makeRng(5) });
  assert.equal(liste.length, 10);
  assert.ok(liste.every((x) => x.art === "neu" && x.etikett === "Neu"));
  // zu wenig Vorrat: so viele wie es gibt
  assert.equal(baueListe(v, { neuAllgemein: allgemein.slice(0, 4), rng: makeRng(5) }).length, 4);
});

test("Mehr üben: höchstens drei Vorschläge", () => {
  const lern = { schritt: { id: "x", art: "uebung", titel: "Gabel, Übung" } };
  const m = mehrUeben({ lern, partieNoetig: true, rueckblickOffen: 2 });
  assert.ok(m.length <= 3 && m.length >= 1);
  assert.equal(m[0].id, "sitzung");
  assert.equal(mehrUeben({}).length >= 1, true);
  assert.ok(mehrUeben({ lern, partieNoetig: true, rueckblickOffen: 2 }).length === 3);
});

test("Heute erledigt: nach dem Eintrag mit dem Datum von heute", () => {
  const d = stand();
  assert.equal(heuteErledigt(d, HEUTE), false);
  d.tagessitzung.erledigt.push({ datum: "2026-11-29", n: 10, ok: 8 });
  assert.equal(heuteErledigt(d, HEUTE), false);
  d.tagessitzung.erledigt.push({ datum: HEUTE, n: 10, ok: 7 });
  assert.equal(heuteErledigt(d, HEUTE), true);
});

// ---- Speicherformat 9 ----
import { migrate, validate, parseImport, createStore, DataError } from "../../js/storage.js";

test("Umstellung 8 auf 9: Einstellung und Bereich mit Standardwerten, vorhandene Daten bleiben", () => {
  const alt = defaults(JETZT);
  alt.version = 8;
  delete alt.tagessitzung;
  delete alt.einstellungen.tagessitzung;
  alt.taktik.versuche.push({ id: "x", t: JETZT.toISOString(), ok: true, ms: 1, r: 500 });
  const neu = migrate(structuredClone(alt), { now: JETZT });
  assert.equal(neu.version, 12);
  assert.equal(neu.einstellungen.tagessitzung, "normal");
  assert.deepEqual(neu.tagessitzung, { rueckstau: false, schwaeche: [], lektionDatum: null, lauf: null, erledigt: [] });
  assert.equal(neu.taktik.versuche.length, 1, "alte Versuche (ohne Themen) bleiben");
  assert.doesNotThrow(() => validate(neu));
});

test("Umstellung 8 auf 9: eine gültige Einstellung bleibt, eine ungültige wird 'normal'", () => {
  const a = defaults(JETZT);
  a.version = 8;
  a.einstellungen.tagessitzung = "lang";
  assert.equal(migrate(structuredClone(a), { now: JETZT }).einstellungen.tagessitzung, "lang");
  a.einstellungen.tagessitzung = "riesig";
  assert.equal(migrate(structuredClone(a), { now: JETZT }).einstellungen.tagessitzung, "normal");
});

test("Prüfung: ungültige Tagessitzungs-Daten werden abgelehnt", () => {
  const ok = defaults(JETZT);
  assert.doesNotThrow(() => validate(structuredClone(ok)));
  const e1 = structuredClone(ok);
  e1.einstellungen.tagessitzung = "x";
  assert.throws(() => validate(e1), DataError);
  const e2 = structuredClone(ok);
  e2.tagessitzung.erledigt = {};
  assert.throws(() => validate(e2), DataError);
  const e3 = structuredClone(ok);
  e3.tagessitzung.lauf = { phase: "raetsel" };
  assert.throws(() => validate(e3), DataError);
  const e4 = structuredClone(ok);
  delete e4.tagessitzung;
  assert.throws(() => validate(e4), DataError);
});

test("Export und Import: die Tagessitzung (Lauf, erledigte Tage) bleibt erhalten", () => {
  const map = new Map();
  const backend = { persistent: true, getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => void map.set(k, v), removeItem: (k) => void map.delete(k) };
  const store = createStore({ backend, now: () => JETZT });
  store.update((d) => {
    d.einstellungen.tagessitzung = "kurz";
    d.tagessitzung.rueckstau = true;
    d.tagessitzung.schwaeche.push({ datum: HEUTE, tag: "fork" });
    d.tagessitzung.lauf = { datum: HEUTE, phase: "check", lektion: null, check: { anzahl: 3, status: "offen" }, ergebnis: { n: 6, ok: 5 } };
    d.tagessitzung.erledigt.push({ datum: "2026-11-29", n: 10, ok: 8 });
    d.taktik.versuche.push({ id: "x", t: JETZT.toISOString(), ok: false, ms: 1, r: 500, th: ["fork"] });
  });
  const text = store.exportJson();
  const geladen = parseImport(text, { now: JETZT });
  assert.equal(geladen.einstellungen.tagessitzung, "kurz");
  assert.equal(geladen.tagessitzung.lauf.phase, "check");
  assert.deepEqual(geladen.tagessitzung.erledigt, [{ datum: "2026-11-29", n: 10, ok: 8 }]);
  assert.deepEqual(geladen.taktik.versuche[0].th, ["fork"]);
});

test("Versuche speichern die Themen des Rätsels (für die Schwäche der letzten 30 Tage)", async () => {
  const { recordAttempt } = await import("../../js/taktik-state.js");
  const d = defaults(JETZT);
  recordAttempt(d.taktik, { puzzle: { id: "p", themen: ["fork", "middlegame"], rating: 500 }, art: "neu", solved: true, ms: 4000, today: HEUTE, nowIso: JETZT.toISOString() });
  assert.deepEqual(d.taktik.versuche[0].th, ["fork", "middlegame"]);
});

// ---- Der kleine Happen und die heutige Portion ----
import { waehleHappen, happenText, happenMinuten, heutigePortion, HAPPEN_ANZAHL } from "../../js/tagessitzung.js";

test("Happen: bis zu 5 Wiederholungen, eigene Fehler zuerst, dann die ältesten, keine neuen Rätsel", () => {
  const karten = {};
  for (const [id, f, e] of [["a", "2026-11-20", false], ["b", "2026-11-21", false], ["c", "2026-11-22", false], ["d", "2026-11-23", false], ["e1", "2026-11-28", true], ["e2", "2026-11-27", true], ["z", "2026-11-12", false]]) karten[id] = karte(id, f, e);
  const h = waehleHappen(dueCards(karten, HEUTE));
  assert.equal(h.length, HAPPEN_ANZAHL);
  assert.deepEqual(h.map((x) => x.puzzle.id), ["e2", "e1", "z", "a", "b"]);
  assert.ok(h.every((x) => x.art === "wiederholung"));
  assert.deepEqual(waehleHappen([]), []);
  assert.equal(waehleHappen(dueCards({ a: karte("a", "2026-11-20") }, HEUTE)).length, 1);
  // mehr als 3 eigene Fehler: alle bis 5 kommen zuerst (anders als in der Tagessitzung)
  const viele = {};
  for (let i = 0; i < 7; i++) viele[`e${i}`] = karte(`e${i}`, `2026-11-1${i}`, true);
  viele.n = karte("n", "2026-11-01");
  assert.equal(waehleHappen(dueCards(viele, HEUTE)).filter((x) => x.puzzle.eigen).length, 5);
});

test("Happen: Beschriftung 'Noch 5 Wiederholungen (ca. 3 Minuten)', nur wenn welche fällig sind, nie die Gesamtzahl", () => {
  assert.equal(happenText(40), "Noch 5 Wiederholungen (ca. 3 Minuten)");
  assert.equal(happenText(5), "Noch 5 Wiederholungen (ca. 3 Minuten)");
  assert.equal(happenText(3), "Noch 3 Wiederholungen (ca. 2 Minuten)");
  assert.equal(happenText(1), "Noch 1 Wiederholung (ca. 1 Minute)");
  assert.equal(happenText(0), null);
  assert.equal(happenMinuten(5), 3);
});

test("Mehr üben: der Happen steht vorn, wenn Wiederholungen offen sind, sonst fehlt er; höchstens drei", () => {
  const mit = mehrUeben({ faelligZahl: 12, partieNoetig: true, rueckblickOffen: 1, lern: { schritt: { titel: "x", art: "uebung" } } });
  assert.equal(mit[0].text, "Noch 5 Wiederholungen (ca. 3 Minuten)");
  assert.ok(mit.length <= 3);
  const ohne = mehrUeben({ faelligZahl: 0, partieNoetig: true });
  assert.ok(!ohne.some((m) => /Wiederholung/.test(m.text)));
  assert.doesNotMatch(JSON.stringify(mit), /12/);
});

test("Heutige Portion: so viele, wie die Tagessitzung wirklich nimmt (4, bei Rückstau 6), nie die Gesamtzahl", () => {
  const d = defaults(JETZT);
  const karten = {};
  for (let i = 0; i < 3; i++) karten[`k${i}`] = karte(`k${i}`, "2026-11-20");
  assert.deepEqual(heutigePortion(d, dueCards(karten, HEUTE)), { n: 3, eigene: 0 });
  for (let i = 3; i < 15; i++) karten[`k${i}`] = karte(`k${i}`, "2026-11-20");
  assert.equal(heutigePortion(d, dueCards(karten, HEUTE)).n, 4);
  for (let i = 15; i < 40; i++) karten[`k${i}`] = karte(`k${i}`, "2026-11-20");
  assert.equal(heutigePortion(d, dueCards(karten, HEUTE)).n, 6);
  d.einstellungen.tagessitzung = "kurz";
  assert.equal(heutigePortion(d, dueCards(karten, HEUTE)).n, 4, "kurz: bei Rückstau 4, es bleibt Platz für Neues");
});

test("Wiederholungen verfallen nicht und die Abstände bleiben 1, 3, 7, 21 Tage (Leitner unverändert)", async () => {
  const { INTERVALS, afterSuccess, afterFailure } = await import("../../js/leitner.js");
  assert.deepEqual(INTERVALS, [1, 3, 7, 21]);
  const alt = karte("alt", "2020-01-01");
  assert.equal(dueCards({ alt }, HEUTE).length, 1, "eine uralte Karte ist weiter fällig und verfällt nicht");
  assert.equal(afterFailure({ id: "x" }, HEUTE).faellig, "2026-12-01");
  assert.equal(afterSuccess({ stufe: 1, faellig: HEUTE, raetsel: { id: "x" } }, HEUTE).faellig, "2026-12-03");
});
