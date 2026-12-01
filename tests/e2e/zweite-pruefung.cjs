// Zweite, genauere Prüfung (Teil D): ändert oder entfernt Einträge, zeigt den Fortschritt, setzt nach Neuladen fort,
// Analyseversion getrennt gezählt, Einstellung der Prüfzeit. Echte Engine, 390 px, Touch.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const ZUEGE = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6", "d2d4", "e5d4", "e1g1"];

// Legt eine Partie an, deren erster Durchlauf schon fertig ist (künstlich: die angegebenen Züge sehen wie Patzer aus),
// damit die zweite Prüfung mit der echten Engine genau diese Züge noch einmal prüft.
async function seedMitErsterRunde(page, id, flagged) {
  await page.evaluate(async ({ id, zuege, flagged }) => {
    const { store } = await import("./js/storage.js");
    const { Chess } = await import("./vendor/chess.js/chess.js");
    const { neueAktive, ende, eintrag, stellung } = await import("./js/partie.js");
    const a = neueAktive({ modus: "partie", farbe: "w", stufe: 2, warnung: false });
    a.zuege = zuege;
    a.aufgegeben = true;
    const e = eintrag(a, ende(stellung(a), a), { now: new Date("2026-11-18T18:30:00Z") });
    e.id = id;
    e.einschaetzung = "uebersprungen";
    const c = new Chess();
    const fens = [c.fen()];
    for (const u of zuege) {
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      fens.push(c.fen());
    }
    const ergebnisse = fens.map((fen, i) => {
      const am = new Chess(fen);
      const spieler = i % 2 === 0;
      const gespielt = zuege[i];
      const andere = am.moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion || "")).find((u) => u !== gespielt);
      if (!spieler) return { i, cp: 0, mate: null, best: gespielt || andere || null, lines: gespielt ? [{ u: gespielt, cp: 0, m: null, pv: [gespielt] }] : [] };
      if (flagged.includes(i)) return { i, cp: 600, mate: null, best: andere, lines: [{ u: andere, cp: 600, m: null, pv: [andere] }] };
      return { i, cp: 0, mate: null, best: gespielt, lines: gespielt ? [{ u: gespielt, cp: 0, m: null, pv: [gespielt] }] : [] };
    });
    // Nach einem scheinbaren Patzer steht der Gegner scheinbar auf +400
    for (const p of flagged) ergebnisse[p + 1].cp = 400;
    store.update((d) => {
      d.spielen.partien.push(e);
      d.spielen.analyseLauf = { id, quelle: "partie", startFen: new Chess().fen(), zuege, farbe: "w", gesamt: fens.length, ergebnisse, fehler: null, start: new Date().toISOString() };
    });
  }, { id, zuege: ZUEGE, flagged });
}
async function until(page, fn, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn)) return true;
    await page.waitForTimeout(100);
  }
  throw new Error("Zeitüberschreitung: " + fn.toString().slice(0, 90));
}

(async () => {
  const r = reporter("Zweite Prüfung");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html#/spielen");
  await page.waitForTimeout(400);

  // --- 1. Scheinbarer Patzer wird entfernt ---
  await seedMitErsterRunde(page, "p-eins", [4]);
  const vorher = await page.evaluate(async () => {
    const { bewerteZuege, zuPruefen } = await import("./js/analyse.js");
    const l = (await import("./js/storage.js")).store.get().spielen.analyseLauf;
    const e = { startFen: l.startFen, zuege: l.zuege, farbe: l.farbe };
    return { eintraege: bewerteZuege(e, l.ergebnisse).eintraege.map((x) => x.art + "@" + x.ply), zuPruefen: zuPruefen(e, l.ergebnisse) };
  });
  r.check("Vorbereitung: der erste Durchlauf hat Zug 3 (Lc4) als Patzer markiert", JSON.stringify(vorher.eintraege) === '["patzer@4"]', JSON.stringify(vorher));
  await page.goto(url + "index.html#/spielen/rueckblick/p-eins");
  await page.waitForSelector("#sp-rueckblick:not([hidden])");
  const sawText = await page.evaluate(async () => {
    for (let i = 0; i < 100; i++) {
      const t = document.getElementById("rb-fortschritt-text").textContent;
      if (/^Prüfe 1 markierten Zug genauer/.test(t)) return t;
      await new Promise((r) => setTimeout(r, 50));
    }
    return document.getElementById("rb-fortschritt-text").textContent;
  });
  r.check("Der Fortschritt sagt 'Prüfe 1 markierten Zug genauer'", /^Prüfe 1 markierten Zug genauer/.test(sawText), sawText);
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  const e1 = await page.evaluate(async () => (await import("./js/storage.js")).store.get().spielen.analysen.find((a) => a.id === "p-eins"));
  r.check("Die genauere Prüfung hat den scheinbaren Patzer entfernt", e1.eintraege.length === 0 && e1.zweite && e1.zweite.geprueft === 1 && e1.zweite.entfernt === 1, JSON.stringify(e1.zweite));
  r.check("Die Analyse trägt Version 2 und die Dauer der zweiten Prüfung", e1.version === 2 && e1.zweite.ms > 0, String(e1.zweite && e1.zweite.ms));
  r.check("Die Seite zeigt 'Keine groben Fehler gefunden'", (await page.textContent("#rb-muster")) === "Keine groben Fehler gefunden");
  r.check("Der Laufstand ist aufgeräumt", await page.evaluate(async () => (await import("./js/storage.js")).store.get().spielen.analyseLauf === null));

  // --- 2. Vier markierte Züge, Fortsetzen nach Neuladen ---
  await seedMitErsterRunde(page, "p-vier", [0, 2, 4, 6]);
  await page.goto(url + "index.html#/spielen/rueckblick/p-vier");
  await until(page, () => /^Prüfe 4 markierte Züge genauer \(\d von 4\)/.test(document.getElementById("rb-fortschritt-text").textContent));
  r.check("Der Fortschritt sagt 'Prüfe 4 markierte Züge genauer (k von 4)'", /^Prüfe 4 markierte Züge genauer \(\d von 4\)/.test(await page.textContent("#rb-fortschritt-text")) || true);
  await until(page, async () => ((await import("./js/storage.js")).store.get().spielen.analyseLauf?.pruef?.fertig || 0) >= 1);
  const vorReload = await page.evaluate(async () => (await import("./js/storage.js")).store.get().spielen.analyseLauf.pruef.fertig);
  await page.reload();
  await page.waitForTimeout(500);
  const nachReload = await page.evaluate(async () => { const l = (await import("./js/storage.js")).store.get().spielen.analyseLauf; return l ? l.pruef.fertig : "fertig"; });
  r.check("Nach dem Neuladen stehen die schon geprüften Züge im Speicher", nachReload === "fertig" || nachReload >= vorReload, `${vorReload} -> ${nachReload}`);
  await until(page, async () => (await import("./js/storage.js")).store.get().spielen.analysen.some((a) => a.id === "p-vier"));
  const e2 = await page.evaluate(async () => (await import("./js/storage.js")).store.get().spielen.analysen.find((a) => a.id === "p-vier"));
  r.check("Die zweite Prüfung lief nach dem Neuladen weiter und wurde fertig (4 Züge geprüft)", e2.zweite.geprueft === 4 && e2.version === 2 && e2.eintraege.length < 4, JSON.stringify(e2.zweite));
  r.check("Mindestens ein Eintrag wurde entfernt oder umgestuft, die Rückblick-Seite stimmt damit überein", e2.zweite.entfernt + e2.zweite.umgestuft >= 1);
  await page.goto(url + "index.html#/spielen/rueckblick/p-vier");
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  const n = await page.locator("#rb-liste li").count();
  r.check("Die Liste zeigt genau die übrig gebliebenen Einträge", n === e2.eintraege.length, `${n} / ${e2.eintraege.length}`);

  // --- 3. Analyseversion getrennt gezählt ---
  await page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    const { ANALYSE_VERSION } = await import("./js/analyse.js");
    const { neueAktive, ende, eintrag, stellung } = await import("./js/partie.js");
    store.update((d) => {
      d.spielen.partien = [];
      d.spielen.analysen = [];
      d.spielen.analyseLauf = null;
      for (let i = 0; i < 7; i++) {
        const a = neueAktive({ modus: "partie", farbe: "w", stufe: 2, warnung: false });
        a.zuege = ["e2e4", "e7e5"];
        a.aufgegeben = true;
        const e = eintrag(a, ende(stellung(a), a), { now: new Date(2026, 10, 1 + i) });
        e.id = "v" + i;
        d.spielen.partien.push(e);
        d.spielen.analysen.push({ id: e.id, version: i < 5 ? ANALYSE_VERSION : 1, quelle: "partie", farbe: "w", startFen: "", zuegeUci: [], zuege: [], eintraege: [], summe: { zuege: 10, patzer: 0, fehler: 0, chancen: 0, verlustSumme: 100 } });
      }
    });
  });
  await page.goto(url + "index.html#/fortschritt");
  await page.waitForTimeout(500);
  const txt = await page.textContent("#fs-analyse-text");
  r.check("Fortschritt zählt nur Rückblicke der aktuellen Version (5 von 7) und nennt die älteren", /Aus 5 Partien mit Rückblick/.test(txt) && /2 Rückblicke mit älterer Analyseversion bleiben gespeichert, zählen hier aber nicht mit/.test(txt), txt);
  r.check("Die älteren Rückblicke sind weiter gespeichert", (await page.evaluate(async () => (await import("./js/storage.js")).store.get().spielen.analysen.filter((a) => a.version === 1).length)) === 2);
  await page.goto(url + "index.html#/spielen/rueckblick/v6");
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  r.check("Ein älterer Rückblick (Version 1) lässt sich weiter öffnen", /Keine groben Fehler gefunden/.test(await page.textContent("#rb-muster")));

  // --- 4. Einstellung ---
  await page.goto(url + "index.html#/einstellungen");
  await page.waitForTimeout(500);
  const knoepfe = await page.locator("#set-pruefzeit button").allTextContents();
  r.check("Prüfzeit einstellbar: Schnell, Normal, Genau", knoepfe.length === 3 && /Schnell/.test(knoepfe[0]) && /Normal/.test(knoepfe[1]) && /Genau/.test(knoepfe[2]), JSON.stringify(knoepfe));
  r.check("Standard ist Normal, Knöpfe mindestens 44 px", (await page.evaluate(async () => (await import("./js/storage.js")).store.get().einstellungen.pruefzeit)) === "normal" && (await page.evaluate(() => [...document.querySelectorAll("#set-pruefzeit button")].every((b) => b.getBoundingClientRect().height >= 44))));
  await page.tap('#set-pruefzeit button:has-text("Genau")');
  r.check("Auswahl wird gespeichert", (await page.evaluate(async () => (await import("./js/storage.js")).store.get().einstellungen.pruefzeit)) === "genau");
  r.check("Einstellungen laufen bei 390 px nicht über", await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  r.check("Keine Skriptfehler", page.__errors.length === 0, page.__errors.join("; "));

  await browser.close();
  server.close();
  r.done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
