// Erzeugt Screenshots der neuen Lernen-Seiten bei 390 x 844 unter tests/screenshots/lernen-*.png (Beispieldaten, Touch-Emulation).
// Start: node tests/e2e/screenshots-lernen.cjs   (ist ein Werkzeug, kein Test)
const fs = require("fs");
const path = require("path");
const { startServer, launch, newPage, tapMove, squareCenter } = require("./lib.cjs");

const OUT = path.resolve(__dirname, "../screenshots");

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser, { deviceScaleFactor: 2 });
  const shot = async (name, vollstaendig = false) => {
    await page.waitForTimeout(350);
    await page.screenshot({ path: path.join(OUT, `lernen-${name}.png`), fullPage: vollstaendig });
    console.log("geschrieben:", `lernen-${name}.png`);
  };
  const gehe = async (hash) => {
    await page.goto(url + "index.html#/" + hash);
    await page.waitForTimeout(400);
  };

  await page.goto(url + "index.html");
  await page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    const { markiereGesehen, registriereUebung, registriereSicherheit } = await import("./js/lernen.js");
    store.update((d) => {
      d.taktik.eingestuft = true;
      d.taktik.staerke = 470;
      d.taktik.anzahl = 40;
      d.taktik.verlauf = [{ t: "2026-11-10T10:00:00Z", s: 440 }, { t: "2026-11-25T10:00:00Z", s: 470 }];
      d.taktik.themen = { fork: { n: 8, ok: 5, ms: 80000 }, mateIn1: { n: 10, ok: 9, ms: 60000 }, hangingPiece: { n: 6, ok: 3, ms: 50000 } };
      markiereGesehen(d, "matt-in-1");
      markiereGesehen(d, "ungedeckte-figur");
      markiereGesehen(d, "gabel");
      for (let i = 0; i < 10; i++) registriereUebung(d, "mateIn1", i !== 4);
      for (let i = 0; i < 6; i++) registriereUebung(d, "hangingPiece", i % 3 !== 0);
      [5, 8, 7].forEach((x) => registriereSicherheit(d, x, 10));
      d.spielen.partien = [{ id: "p1", datum: new Date().toISOString(), modus: "partie", farbe: "w", stufe: 2, stufenversion: 2, ausgang: "verloren", grund: "Matt", zuege: 30, pgn: "1. e4 e5", warnung: false }];
      d.spielen.analysen = [{ id: "p1", version: 1, farbe: "w", summe: { zuege: 30, patzer: 0, fehler: 0, chancen: 0, verlustSumme: 0 }, zuegeUci: [], zuege: [], startFen: "", eintraege: [] }];
    });
  });

  await gehe("heute");
  await shot("heute");
  await gehe("lernen");
  await shot("lernen");
  await gehe("lernen/mittelspiel");
  await shot("mittelspiel", true);
  await gehe("lernen/endspiel");
  await shot("endspiel");
  await gehe("lernen/eroeffnung");
  await shot("eroeffnung");
  await gehe("fortschritt");
  await shot("fortschritt", true);

  // Lektion Gabel: Idee, Beispiel nach "Zug zeigen", Aufgabe, Ende
  await gehe("lernen/lektion/gabel");
  await shot("lektion-1-idee");
  await page.tap("#lk-weiter");
  await page.tap("#lk-zeigen");
  await page.waitForTimeout(500);
  await shot("lektion-2-beispiel");
  await page.tap("#lk-weiter");
  await shot("lektion-3-aufgabe");
  await tapMove(page, "f5", "e7", "white", "#lk-board");
  await page.waitForTimeout(500);
  await shot("lektion-3-aufgabe-geloest");
  await page.tap("#lk-weiter");
  await shot("lektion-4-merksatz");
  await page.tap("#lk-weiter");
  await shot("lektion-5-ende");

  // Sicherheits-Check: Start, Aufgabe A mit Auswahl, Rückmeldung, Aufgabe B
  await gehe("lernen/mittelspiel/sicherheit");
  await shot("sicherheit-start");
  await page.tap("#si-start-btn");
  await page.waitForSelector("#si-lauf:not([hidden])");
  await page.waitForTimeout(300);
  await shot("sicherheit-aufgabe-a");
  await page.tap("#si-fertig");
  await shot("sicherheit-rueckmeldung-a");
  await page.tap("#si-weiter");
  await page.waitForTimeout(200);
  await shot("sicherheit-aufgabe-b");
  await page.locator(".si-option").first().tap();
  await shot("sicherheit-rueckmeldung-b", true);

  // Gute Entwicklungszüge: Aufgabe und Rückmeldung
  await gehe("lernen/eroeffnung/entwicklung");
  await shot("entwicklung-start");
  await page.tap("#en-start-btn");
  await page.waitForSelector("#en-lauf:not([hidden])");
  await page.waitForTimeout(300);
  await shot("entwicklung-aufgabe");
  const info = await page.evaluate(() => ({ id: document.getElementById("en-board").dataset.id, seite: document.getElementById("en-seite").textContent }));
  const daten = JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/lektionen/eroeffnung.json"), "utf8")).stellungen.find((x) => x.id === info.id);
  await tapMove(page, daten.richtig[0].slice(0, 2), daten.richtig[0].slice(2, 4), /Schwarz/.test(info.seite) ? "black" : "white", "#en-board");
  await page.waitForTimeout(400);
  await shot("entwicklung-rueckmeldung");

  await browser.close();
  server.close();
})();
