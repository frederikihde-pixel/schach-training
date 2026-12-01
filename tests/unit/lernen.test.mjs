// Lernstand: Speicherformat 8, Migration, Obergrenzen, Export und Import, Wiederaufnahme nach Neuladen.
import test from "node:test";
import assert from "node:assert/strict";
import { createStore, defaults, migrate, validate, DataError, STORAGE_KEY, SCHEMA_VERSION, LERNEN_CAPS } from "../../js/storage.js";
import { istGesehen, markiereGesehen, lektionStand, registriereUebung, uebungStand, registriereSicherheit, sicherheitLetzte } from "../../js/lernen.js";

function backend(initial = {}) {
  const m = new Map(Object.entries(initial));
  return { persistent: true, map: m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => void m.set(k, String(v)), removeItem: (k) => void m.delete(k) };
}
const t0 = new Date("2026-11-29T10:00:00Z");
const tag = (n) => new Date(t0.getTime() + n * 86400000);

test("Speicherformat ist 8 und neue Nutzer haben einen leeren Lernstand", () => {
  assert.equal(SCHEMA_VERSION, 10);
  const d = defaults(t0);
  assert.deepEqual(d.lernen, { lektionen: {}, uebungen: {}, sicherheit: [] });
});

test("Migration 7 auf 8 ergänzt den Lernstand und lässt alles andere unverändert", () => {
  const v7 = defaults(t0);
  delete v7.lernen;
  v7.version = 7;
  v7.taktik.staerke = 512;
  v7.einstellungen.brettDesign = "gruen";
  const m = validate(migrate(v7, { now: t0 }));
  assert.equal(m.version, 10);
  assert.deepEqual(m.lernen, { lektionen: {}, uebungen: {}, sicherheit: [] });
  assert.equal(m.taktik.staerke, 512);
  assert.equal(m.einstellungen.brettDesign, "gruen");
});

test("Migration behält schon vorhandene Lerndaten und ersetzt Unbrauchbares", () => {
  const v7 = { ...defaults(t0), version: 7, lernen: { lektionen: { a: { gesehen: "2026-11-01T00:00:00Z" } }, uebungen: [], sicherheit: "x" } };
  const m = migrate(v7, { now: t0 });
  assert.equal(m.lernen.lektionen.a.gesehen, "2026-11-01T00:00:00Z");
  assert.deepEqual(m.lernen.uebungen, {});
  assert.deepEqual(m.lernen.sicherheit, []);
});

test("Lektion gesehen: erste Ansicht bleibt, weitere zählen", () => {
  const d = defaults(t0);
  assert.equal(istGesehen(d, "gabel"), false);
  markiereGesehen(d, "gabel", tag(0));
  markiereGesehen(d, "gabel", tag(2));
  assert.equal(istGesehen(d, "gabel"), true);
  const s = lektionStand(d, "gabel");
  assert.equal(s.gesehen, tag(0).toISOString());
  assert.equal(s.zuletzt, tag(2).toISOString());
  assert.equal(s.anzahl, 2);
});

test("Übung je Thema: nur die letzten 10 zählen", () => {
  const d = defaults(t0);
  assert.deepEqual(uebungStand(d, "fork"), { von: 0, richtig: 0 });
  for (let i = 0; i < 14; i++) registriereUebung(d, "fork", i >= 7, tag(i));
  assert.deepEqual(uebungStand(d, "fork"), { von: 10, richtig: 7 });
  assert.equal(d.lernen.uebungen.fork.length, LERNEN_CAPS.uebung);
  assert.deepEqual(uebungStand(d, "pin"), { von: 0, richtig: 0 });
});

test("Sicherheits-Check: höchstens 20 Durchgänge, die letzten zuerst abrufbar", () => {
  const d = defaults(t0);
  for (let i = 0; i < 25; i++) registriereSicherheit(d, i % 11, 10, tag(i));
  assert.equal(d.lernen.sicherheit.length, LERNEN_CAPS.sicherheit);
  assert.deepEqual(sicherheitLetzte(d, 2).map((x) => x.richtig), [23 % 11, 24 % 11]);
});

test("Speichern, Neuladen: Lernstand ist wieder da (Wiederaufnahme)", () => {
  const b = backend();
  const s1 = createStore({ backend: b, now: () => t0 });
  s1.update((d) => {
    markiereGesehen(d, "matt-in-1", t0);
    registriereUebung(d, "mateIn1", true, t0);
    registriereSicherheit(d, 7, 10, t0);
  });
  const s2 = createStore({ backend: b, now: () => t0 });
  const d = s2.get();
  assert.equal(istGesehen(d, "matt-in-1"), true);
  assert.deepEqual(uebungStand(d, "mateIn1"), { von: 1, richtig: 1 });
  assert.deepEqual(sicherheitLetzte(d, 1)[0].richtig, 7);
  assert.equal(JSON.parse(b.map.get(STORAGE_KEY)).version, 10);
});

test("Export und Import nehmen den Lernstand mit", () => {
  const s1 = createStore({ backend: backend(), now: () => t0 });
  s1.update((d) => {
    markiereGesehen(d, "fesselung", t0);
    registriereUebung(d, "pin", false, t0);
    registriereSicherheit(d, 4, 10, t0);
  });
  const text = s1.exportJson();
  const s2 = createStore({ backend: backend(), now: () => t0 });
  const vorschau = s2.previewImport(text);
  assert.equal(vorschau.lernen.lektionen.fesselung.anzahl, 1);
  s2.importJson(text);
  assert.deepEqual(uebungStand(s2.get(), "pin"), { von: 1, richtig: 0 });
  assert.equal(sicherheitLetzte(s2.get(), 1)[0].von, 10);
});

test("Alte Sicherungsdatei (Version 7, ohne Lernstand) lässt sich importieren", () => {
  const alt = { ...defaults(t0), version: 7 };
  delete alt.lernen;
  const s = createStore({ backend: backend(), now: () => t0 });
  const d = s.previewImport(JSON.stringify(alt));
  assert.equal(d.version, 10);
  assert.deepEqual(d.lernen.lektionen, {});
});

test("Ungültige Lerndaten werden abgelehnt", () => {
  for (const lernen of [null, { lektionen: [], uebungen: {}, sicherheit: [] }, { lektionen: {}, uebungen: {}, sicherheit: {} }, { lektionen: { x: { gesehen: 5 } }, uebungen: {}, sicherheit: [] }, { lektionen: {}, uebungen: { fork: 3 }, sicherheit: [] }]) {
    const d = { ...defaults(t0), lernen };
    assert.throws(() => validate(d), DataError);
  }
});
