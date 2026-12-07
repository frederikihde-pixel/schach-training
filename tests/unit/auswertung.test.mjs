// js/auswertung.js: Datenbasis, Schwellen der Arbeitsfelder (genau darunter, darauf, darüber), Wahl und Sortierung, weitere Abschnitte.
import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "../../vendor/chess.js/chess.js";
import { datenbasis, standText, arbeitsfelder, fehlerOrte, ursachenVerteilung, ergebnisse, entwicklung, eroeffnungQuoten, SCHWELLEN, KEIN_FELD_TEXT, LETZTE_PARTIEN } from "../../js/auswertung.js";
import { ANALYSE_VERSION } from "../../js/analyse.js";
import { STUFENVERSION } from "../../js/stufen.js";

const START = new Chess().fen();
// Zugfolgen (UCI) mit je 10 Zügen von Weiß und Schwarz; Weiß ist der Spieler.
const SCHWARZ_ZUEGE = ["e7e5", "b8c6", "g8f6", "f8c5", "d7d6", "a7a6", "h7h6", "b7b6", "a6a5", "c8e6"];
const WEISS = {
  rochade: ["e2e4", "g1f3", "f1c4", "e1g1", "d2d3", "a2a3", "h2h3", "b2b3", "a3a4", "c2c3"], // rochiert im 4. Zug
  ohne: ["e2e4", "g1f3", "f1c4", "b1c3", "d2d3", "a2a3", "h2h3", "b2b3", "a3a4", "c1e3"], // nie rochiert
  dame: ["e2e4", "d1h5", "g1f3", "f1c4", "d2d3", "a2a3", "h2h3", "b2b3", "a3a4", "c2c3"], // Dame im 2. Zug
};
const verwebe = (w, s = SCHWARZ_ZUEGE) => w.flatMap((x, i) => [x, s[i]]);
// Prüfung: Die Zugfolgen sind wirklich spielbar.
for (const w of Object.values(WEISS)) {
  const c = new Chess();
  for (const u of verwebe(w)) c.move({ from: u.slice(0, 2), to: u.slice(2, 4) });
}

// Ein Spielstand aus einer Liste von Partien. Jede: { i, ausgang, farbe, stufe, warnung, modus, version, av, eroeff, analyse: false oder Angaben }.
function spiel(i, o = {}) {
  const id = `p${i}`;
  const p = {
    id,
    modus: o.modus || "partie",
    farbe: o.farbe || "w",
    stufe: o.stufe ?? 3,
    stufenversion: o.version ?? STUFENVERSION,
    warnung: !!o.warnung,
    ausgang: o.ausgang || "verloren",
    datum: `2026-11-${String(1 + i).padStart(2, "0")}T10:00:00Z`,
  };
  if (o.analyse === false) return { p, a: null };
  const e = [];
  const nr = (k) => 12 + k;
  for (let k = 0; k < (o.figur || 0); k++) e.push({ art: "patzer", ursache: "figur", phase: o.phase || "mittelspiel", nr: o.ersterNr ?? nr(k), ply: 2 * nr(k), mattVerpasst: null });
  for (let k = 0; k < (o.drohung || 0); k++) e.push({ art: "fehler", ursache: "drohung", phase: "mittelspiel", nr: nr(k), ply: 2 * nr(k) + 1, mattVerpasst: null });
  for (let k = 0; k < (o.matt || 0); k++) e.push({ art: "fehler", ursache: "matt", phase: "mittelspiel", nr: nr(k), ply: 2 * nr(k) + 2, mattVerpasst: null });
  for (let k = 0; k < (o.chance || 0); k++) e.push({ art: "chance", ursache: "chance", phase: "mittelspiel", nr: nr(k), ply: 2 * nr(k) + 3, mattVerpasst: k < (o.mattVerpasst || 0) ? 2 : null });
  for (let k = 0; k < (o.sonstig || 0); k++) e.push({ art: "fehler", ursache: "sonstig", phase: o.phase || "endspiel", nr: nr(k), ply: 2 * nr(k) + 5, mattVerpasst: null });
  let zuege = o.zuege;
  if (!zuege) {
    zuege = [
      { ply: 0, nr: 1, phase: "eroeffnung", art: null, vor: 0, nach: 0, verlust: 0 },
      { ply: 20, nr: 11, phase: "mittelspiel", art: null, vor: 0, nach: o.besser ?? 0, verlust: 0 },
    ];
    if (o.ohneWerte) zuege = zuege.map(({ vor, nach, ...rest }) => rest);
  }
  const a = {
    id,
    version: o.av ?? ANALYSE_VERSION,
    farbe: p.farbe,
    startFen: START,
    zuegeUci: verwebe(WEISS[o.eroeff || "rochade"]),
    zuege,
    eintraege: e,
    summe: { zuege: zuege.length, patzer: e.filter((x) => x.art === "patzer").length, fehler: 0, chancen: 0, verlustSumme: 0 },
  };
  return { p, a };
}
const stand = (liste) => ({ partien: liste.map((x) => x.p), analysen: liste.map((x) => x.a).filter(Boolean), versuche: [] });
const alle = (n, f) => Array.from({ length: n }, (_, i) => spiel(i, typeof f === "function" ? f(i) : f));
const feldIds = (liste) => arbeitsfelder(datenbasis(stand(liste))).map((x) => x.id);

// ---------- Datenbasis ----------

test("Datenbasis: unter 5, 5 bis 9 und ab 10 Partien mit Rückblick", () => {
  const b = (n) => datenbasis(stand(alle(n, {})));
  assert.equal(b(0).stand, "zu_wenig");
  assert.equal(b(4).stand, "zu_wenig");
  assert.equal(b(4).fehlend, 1);
  assert.equal(standText(b(4)), "Noch zu wenig Daten. Spiele noch 1 Partie und schau dir den Rückblick an.");
  assert.equal(standText(b(2)), "Noch zu wenig Daten. Spiele noch 3 Partien und schau dir den Rückblick an.");
  assert.equal(b(5).stand, "unsicher");
  assert.equal(b(9).stand, "unsicher");
  assert.match(standText(b(5)), /noch nicht sicher/i);
  assert.equal(b(10).stand, "sicher");
  assert.equal(standText(b(10)), null);
  assert.deepEqual(arbeitsfelder(b(4)), [], "unter 5 Partien keine Arbeitsfelder");
});

test("Datenbasis: ältere Stufenversion, ältere Analyseversion, Fortsetzungen, andere Warn-Gruppe und Partien ohne Rückblick zählen nicht", () => {
  const gut = alle(5, {});
  const stoerer = [
    spiel(10, { version: STUFENVERSION - 1 }),
    spiel(11, { av: ANALYSE_VERSION - 1 }),
    spiel(12, { modus: "fortsetzung" }),
    spiel(13, { modus: "vorteil" }),
    spiel(14, { warnung: true }),
    spiel(15, { analyse: false }),
  ];
  const s = stand([...gut, ...stoerer]);
  const b = datenbasis(s);
  assert.equal(b.n, 5);
  assert.equal(b.rueck.length, 5);
  assert.equal(b.alle.length, 7, "5 gute, die mit alter Analyse und die ohne Rückblick bleiben in 'alle' (für die Ergebnisse)");
  assert.equal(datenbasis(s, { warnung: true }).n, 1);
});

test("Datenbasis: nur die letzten 30 Partien", () => {
  const b = datenbasis(stand(alle(35, {})));
  assert.equal(LETZTE_PARTIEN, 30);
  assert.equal(b.alle.length, 30);
  assert.equal(b.alle[0].id, "p5");
});

// ---------- Schwellen ----------

test("Figuren eingestellt: Mittel je Partie genau darunter (0,9), darauf (1,0) und darüber (1,1)", () => {
  const mit = (summe) => alle(10, (i) => ({ figur: i < summe ? 1 : 0 }));
  assert.deepEqual(feldIds(mit(9)), []);
  assert.deepEqual(feldIds(mit(10)), ["figur"]);
  assert.deepEqual(feldIds(mit(11).map((x, i) => (i === 10 ? x : x))), ["figur"]);
  const f = arbeitsfelder(datenbasis(stand(alle(10, (i) => ({ figur: i < 7 ? 2 : 0 })))))[0];
  assert.equal(f.id, "figur");
  assert.match(f.satz, /^In 7 von 10 Partien hast du mindestens eine Figur eingestellt/);
  assert.deepEqual(f.knoepfe.map((k) => k.text), ["Ungedeckte Figur üben", "Sicherheits-Check"]);
  assert.deepEqual(f.knoepfe.map((k) => k.hash), ["#/lernen/uebung/hangingPiece", "#/lernen/mittelspiel/sicherheit"]);
});

test("Drohungen übersehen: Matt erlaubt zählt mit; Schwelle 1,0", () => {
  assert.deepEqual(feldIds(alle(10, (i) => ({ drohung: i < 9 ? 1 : 0 }))), []);
  assert.deepEqual(feldIds(alle(10, (i) => ({ drohung: i < 5 ? 1 : 0, matt: i < 5 ? 1 : 0 }))), ["drohung"]);
  const f = arbeitsfelder(datenbasis(stand(alle(10, { drohung: 1 }))))[0];
  assert.deepEqual(f.knoepfe.map((k) => k.text), ["Sicherheits-Check"]);
});

test("Matt oder Angriff verpasst: Schwelle 0,5 je Partie", () => {
  assert.deepEqual(feldIds(alle(10, (i) => ({ chance: i < 4 ? 1 : 0 }))), []);
  assert.deepEqual(feldIds(alle(10, (i) => ({ chance: i < 5 ? 1 : 0 }))), ["chance"]);
  assert.deepEqual(feldIds(alle(10, (i) => ({ chance: i < 6 ? 1 : 0 }))), ["chance"]);
  const f = arbeitsfelder(datenbasis(stand(alle(10, { chance: 1 }))))[0];
  assert.deepEqual(f.knoepfe.map((k) => k.text), ["Matt in 1 üben", "Matt in 2 üben"]);
  assert.deepEqual(f.knoepfe.map((k) => k.hash), ["#/lernen/uebung/mateIn1", "#/lernen/uebung/mateIn2"]);
});

test("Vorteil nicht verwertet: +300 genau darunter und darauf; Anteil 20, 30 Prozent; Mindestzahl; ältere Rückblicke ohne Werte zählen nicht", () => {
  // +299: kein klarer Vorteil
  assert.deepEqual(feldIds(alle(10, { besser: 299 })), []);
  // +300 in allen 10 Partien, 2 nicht gewonnen (20 %): unter der Schwelle
  assert.deepEqual(feldIds(alle(10, (i) => ({ besser: 300, ausgang: i < 2 ? "verloren" : "gewonnen" }))), []);
  // 3 von 10 nicht gewonnen (30 %): genau auf der Schwelle
  const f = arbeitsfelder(datenbasis(stand(alle(10, (i) => ({ besser: 300, ausgang: i < 3 ? "remis" : "gewonnen" })))));
  assert.deepEqual(f.map((x) => x.id), ["vorteil"]);
  assert.match(f[0].satz, /^In 3 von 10 Partien mit klarem Vorteil hast du nicht gewonnen/);
  assert.deepEqual(f[0].knoepfe, [{ text: "Vorteil verwerten", hash: "#/spielen/vorteil" }]);
  // nur eine Partie mit Vorteil, nicht gewonnen: zu wenig (Mindestzahl 2)
  assert.deepEqual(feldIds(alle(10, (i) => ({ besser: i === 0 ? 500 : 0, ausgang: "verloren" }))), []);
  // Rückblicke ohne vor/nach: zählen nicht
  assert.deepEqual(feldIds(alle(10, { besser: 500, ohneWerte: true })), []);
  assert.equal(SCHWELLEN.vorteilCp, 300);
});

test("Eröffnung: Rochade bis Zug 10 unter 60 Prozent und Dame früh über 30 Prozent (genau darauf: kein Feld)", () => {
  const rochade = (r) => alle(10, (i) => ({ eroeff: i < r ? "rochade" : "ohne" }));
  assert.deepEqual(feldIds(rochade(6)), [], "genau 60 %: nicht darunter");
  assert.deepEqual(feldIds(rochade(5)), ["eroeffnung"]);
  const dame = (d) => alle(10, (i) => ({ eroeff: i < d ? "dame" : "rochade" }));
  assert.deepEqual(feldIds(dame(3)), [], "genau 30 %: nicht darüber");
  const f = arbeitsfelder(datenbasis(stand(dame(4))));
  assert.deepEqual(f.map((x) => x.id), ["eroeffnung"]);
  assert.match(f[0].satz, /In 4 von 10 Partien hast du die Dame vor Zug 8 gezogen/);
  assert.deepEqual(f[0].knoepfe, [{ text: "Lernen > Eröffnung", hash: "#/lernen/eroeffnung" }]);
  // beide Gründe: beide Sätze
  const beide = arbeitsfelder(datenbasis(stand(alle(10, (i) => ({ eroeff: i < 4 ? "dame" : "ohne" })))));
  assert.match(beide[0].satz, /rochiert.*Dame|Dame.*rochiert/);
});

test("Endspiel: Patzer je Zug genau darunter, darauf und darüber; Endspiele nicht gewonnen", () => {
  const zuegeMit = (endPatzer, endZuege = 20, restPatzer = 10, restZuege = 100) => [
    ...Array.from({ length: endZuege }, (_, k) => ({ ply: 100 + k, nr: 40 + k, phase: "endspiel", art: k < endPatzer ? "patzer" : null, vor: 0, nach: 0, verlust: 0 })),
    ...Array.from({ length: restZuege }, (_, k) => ({ ply: k, nr: 1 + k, phase: "mittelspiel", art: k < restPatzer ? "patzer" : null, vor: 0, nach: 0, verlust: 0 })),
  ];
  // je Partie 20 Endspielzüge: Rate 2/20 = 0,10 gegen Rest 0,10: Faktor 1,0
  const mitFaktor = (endPatzer) => alle(5, { ausgang: "gewonnen", zuege: zuegeMit(endPatzer) });
  assert.deepEqual(feldIds(mitFaktor(2)), [], "Faktor 1,0");
  assert.deepEqual(feldIds(mitFaktor(2).map((x) => x)), []);
  // Faktor genau 1,5: 3 Patzer in 20 Endspielzügen (0,15) gegen 10 in 100 (0,10)
  assert.deepEqual(feldIds(mitFaktor(3)), ["endspiel"]);
  // Faktor knapp darunter: 29 von 200 (0,145) gegen 10 in 100 -> 1,45
  const knapp = alle(5, { ausgang: "gewonnen", zuege: zuegeMit(29, 200, 100, 1000) });
  assert.deepEqual(feldIds(knapp), []);
  // zu wenige Endspielzüge insgesamt (5 Partien x 1 Zug = 5 < 10)
  assert.deepEqual(feldIds(alle(5, { ausgang: "gewonnen", zuege: zuegeMit(1, 1, 10, 100) })), []);
  // Endspiele nicht gewonnen: 2 von 6 darunter, 3 von 6 genau darauf; mindestens 3 Partien mit Endspiel
  const endspielPartie = (i, nicht) => ({ ausgang: nicht ? "verloren" : "gewonnen", zuege: zuegeMit(0, 4, 0, 4) });
  const sechs = (nicht) => Array.from({ length: 6 }, (_, i) => spiel(i, endspielPartie(i, i < nicht)));
  assert.deepEqual(feldIds(sechs(2)), []);
  const f = arbeitsfelder(datenbasis(stand(sechs(3))));
  assert.deepEqual(f.map((x) => x.id), ["endspiel"]);
  assert.match(f[0].satz, /3 von 6 Partien mit Endspiel hast du nicht gewonnen/);
  assert.deepEqual(f[0].knoepfe, [{ text: "Lernen > Endspiel", hash: "#/lernen/endspiel" }]);
  // nur 2 Partien mit Endspiel, beide verloren: zu wenig
  const zwei = [...Array.from({ length: 2 }, (_, i) => spiel(i, { ausgang: "verloren", zuege: zuegeMit(0, 4, 0, 4) })), ...alle(4, {}).map((x, i) => spiel(10 + i, {}))];
  assert.deepEqual(feldIds(zwei), []);
});

// ---------- Wahl und Sortierung ----------

test("Wahl: höchstens 3 Felder, sortiert nach Abstand zur Schwelle", () => {
  // Abstände: figur 2,0 je Partie (Abstand 1,0), drohung 1,5 (0,5), chance 1,0 (1,0), Dame früh 100 % (Abstand 2,33)
  const liste = alle(10, () => ({ figur: 2, drohung: 1.5 === 1.5 ? 1 : 0, chance: 1, eroeff: "dame" }));
  // figur: 2,0 -> Abstand 1,0; drohung: 1,0 -> 0; chance: 1,0 -> 1,0; eröffnung: Dame früh in 100 % -> 2,33
  const f = arbeitsfelder(datenbasis(stand(liste)));
  assert.equal(f.length, 3);
  assert.deepEqual(f.map((x) => x.id), ["eroeffnung", "figur", "chance"], "drohung (Abstand 0) fällt heraus");
  for (let i = 1; i < f.length; i++) assert.ok(f[i - 1].abstand >= f[i].abstand);
});

test("Wahl: bei gleichem Abstand gilt die feste Reihenfolge Figur, Drohung, Chance", () => {
  const f = arbeitsfelder(datenbasis(stand(alle(10, { figur: 1, drohung: 1, chance: 1 }))));
  // chance 1,0 hat Abstand 1,0 (Schwelle 0,5), figur und drohung Abstand 0: Chance steht zuerst
  assert.equal(f[0].id, "chance");
  assert.deepEqual(f.slice(1).map((x) => x.id), ["figur", "drohung"]);
});

test("Kein Feld über der Schwelle: leere Liste und fester Text", () => {
  assert.deepEqual(arbeitsfelder(datenbasis(stand(alle(10, { eroeff: "rochade" })))), []);
  assert.equal(KEIN_FELD_TEXT, "Keine klare Schwäche gefunden. Spiele weiter und schau den Rückblick an.");
});

// ---------- Weitere Abschnitte ----------

test("Wo die Fehler passieren: je Partie nach Phase; erster Patzer im Mittel nur über Partien mit Patzer", () => {
  const liste = [
    spiel(0, { figur: 1, ersterNr: 8 }),
    spiel(1, { figur: 1, ersterNr: 20 }),
    spiel(2, {}),
    spiel(3, { drohung: 2 }),
    spiel(4, { sonstig: 1 }),
  ];
  const o = fehlerOrte(datenbasis(stand(liste)));
  assert.equal(o.n, 5);
  assert.equal(o.phasen.mittelspiel.patzerGesamt, 2);
  assert.equal(o.phasen.mittelspiel.fehlerGesamt, 2);
  assert.equal(o.phasen.endspiel.fehlerGesamt, 1);
  assert.equal(o.phasen.mittelspiel.patzer, 0.4);
  assert.deepEqual(o.erstePatzer, { mittel: 14, partien: 2 });
  assert.equal(fehlerOrte(datenbasis(stand(alle(5, {})))).erstePatzer, null);
});

test("Warum Fehler passieren: fünf Ursachen, Matt verpasst getrennt von den übrigen Chancen, Zähler je Partie", () => {
  const liste = alle(5, (i) => (i === 0 ? { figur: 2, drohung: 1, matt: 1, chance: 3, mattVerpasst: 1, sonstig: 1 } : {}));
  const v = ursachenVerteilung(datenbasis(stand(liste)));
  const z = Object.fromEntries(v.liste.map((x) => [x.id, x.anzahl]));
  assert.deepEqual(z, { figur: 2, drohung: 2, mattVerpasst: 1, chance: 2, sonstig: 1 });
  assert.equal(v.liste.find((x) => x.id === "figur").jePartie, 0.4);
  assert.equal(v.hoechstens, 0.4);
  assert.deepEqual(v.liste.map((x) => x.text), ["Figur eingestellt", "Drohung übersehen", "Matt verpasst", "Chance verpasst", "Sonstiges"]);
});

test("Ergebnisse: nach Farbe und Stufe, alle der letzten Partien (auch ohne Rückblick), kein Ranking", () => {
  const liste = [
    spiel(0, { farbe: "w", stufe: 2, ausgang: "gewonnen" }),
    spiel(1, { farbe: "b", stufe: 2, ausgang: "verloren" }),
    spiel(2, { farbe: "w", stufe: 4, ausgang: "remis", analyse: false }),
    spiel(3, { farbe: "b", stufe: 4, ausgang: "gewonnen" }),
  ];
  const e = ergebnisse(datenbasis(stand(liste)));
  assert.equal(e.n, 4);
  assert.equal(e.stand, "zu_wenig");
  assert.deepEqual(e.farbe.map((x) => [x.text, x.n, x.gewonnen, x.remis, x.verloren]), [["Weiß", 2, 1, 1, 0], ["Schwarz", 2, 1, 0, 1]]);
  assert.deepEqual(e.stufen.map((x) => [x.stufe, x.n]), [[2, 2], [4, 2]]);
  assert.equal(ergebnisse(datenbasis(stand(alle(7, {})))).stand, "unsicher");
  assert.equal(ergebnisse(datenbasis(stand(alle(12, {})))).stand, "sicher");
});

test("Entwicklung: nur ab 10 Partien, Mittel der letzten 5 gegen die 5 davor, sachlicher Text", () => {
  assert.equal(entwicklung(datenbasis(stand(alle(9, {})))), null);
  // erste 5 Partien je 2 Patzer, letzte 5 je 1
  const e = entwicklung(datenbasis(stand(alle(10, (i) => ({ figur: i < 5 ? 2 : 1 })))));
  assert.equal(e.zuletzt, 1);
  assert.equal(e.davor, 2);
  assert.equal(e.text, "Zuletzt 1,0, davor 2,0 Patzer je Partie. Das kann Zufall sein.");
  const g = entwicklung(datenbasis(stand(alle(12, (i) => ({ figur: i >= 7 ? 1 : 2 })))));
  assert.equal(g.zuletzt, 1);
  assert.equal(g.davor, 2);
});

test("Eröffnung: die vier Quoten aus dem Eröffnungs-Check", () => {
  const liste = [...alle(3, { eroeff: "rochade" }), ...alle(2, { eroeff: "dame" }).map((x, i) => spiel(10 + i, { eroeff: "dame" }))];
  const q = eroeffnungQuoten(datenbasis(stand(liste)));
  assert.deepEqual(q.map((x) => x.id), ["rochade", "mitte", "entwicklung", "dame"]);
  assert.deepEqual(q.map((x) => x.von), [5, 5, 5, 5]);
  assert.equal(q.find((x) => x.id === "rochade").ja, 3);
  assert.equal(q.find((x) => x.id === "dame").ja, 3, "3 Partien ohne frühe Dame");
  assert.match(q[0].text, /Rochiert bis Zug 10/);
});
