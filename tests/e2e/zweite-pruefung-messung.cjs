// Misst die zweite, genauere Prüfung in Chromium mit der echten Engine: Wie viele Einträge ändern sich, wie lange dauert sie?
// Beispiel 1 ist die Partie aus analyse-dauer.cjs (Stufe 5 gegen Stufe 5, Startwert 4242, 80 Halbzüge). Dazu zwei weitere
// Partien mit schwächeren Stufen (mehr Fehler). Lang (mehrere Minuten). Schreibt tests/zweite-messung.json. Kein Test.
const fs = require("fs");
const path = require("path");
const { startServer, launch, newPage } = require("./lib.cjs");

(async () => {
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html");
  const res = await page.evaluate(async () => {
    const { getEngine, uciMove } = await import("./js/engine.js");
    const { spieleZug } = await import("./js/stufen.js");
    const { Chess } = await import("./vendor/chess.js/chess.js");
    const { leseEingabe, analysiere, analysiereGenauer, zuPruefen, bewerteZuege, mischeErgebnisse, vergleicheZweite, GENAU_MS } = await import("./js/analyse.js");
    const e = getEngine();
    await e.init();
    const rngVon = (seed) => { let a = seed; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    const spiele = async (seed, stufeW, stufeB, max) => {
      const rng = rngVon(seed);
      let zuege = [];
      for (let versuch = 0; versuch < 6 && zuege.length < max; versuch++) {
        zuege = [];
        const c = new Chess();
        await e.newGame();
        while (!c.isGameOver() && zuege.length < max) {
          const legal = c.moves({ verbose: true }).map(uciMove);
          const z = (await spieleZug(e, c.turn() === "w" ? stufeW : stufeB, { fen: "startpos", moves: zuege, legal }, rng)).zug;
          c.move({ from: z.slice(0, 2), to: z.slice(2, 4), promotion: z[4] });
          zuege.push(z);
        }
      }
      return zuege;
    };
    const beispiele = [
      { name: "Beispiel (Stufe 5 gegen 5, Startwert 4242)", seed: 4242, w: 5, b: 5, max: 80 },
      { name: "Stufe 2 gegen 4, Startwert 7", seed: 7, w: 2, b: 4, max: 80 },
      { name: "Stufe 1 gegen 3, Startwert 99", seed: 99, w: 1, b: 3, max: 60 },
    ];
    const out = [];
    for (const bsp of beispiele) {
      const zuege = await spiele(bsp.seed, bsp.w, bsp.b, bsp.max);
      const eingabe = leseEingabe({ zuege, farbe: "w" });
      const t0 = performance.now();
      const erst = await analysiere(eingabe, { engine: e });
      const ersteSek = (performance.now() - t0) / 1000;
      const vorher = bewerteZuege(eingabe, erst.ergebnisse);
      const plies = zuPruefen(eingabe, erst.ergebnisse);
      const eintrag = { name: bsp.name, halbzuege: zuege.length, ersteSek: +ersteSek.toFixed(1), markiert: plies.length, vorher: vorher.summe, zeiten: {} };
      for (const [name, ms] of Object.entries(GENAU_MS)) {
        const t1 = performance.now();
        const z = await analysiereGenauer(eingabe, erst.ergebnisse, { engine: e, plies, movetime: ms });
        const sek = (performance.now() - t1) / 1000;
        const nachher = bewerteZuege(eingabe, mischeErgebnisse(erst.ergebnisse, z.genau));
        eintrag.zeiten[name] = { sek: +sek.toFixed(1), nachher: nachher.summe, ...vergleicheZweite(vorher.eintraege, nachher.eintraege), stellungenGesucht: Object.keys(z.genau).length };
      }
      out.push(eintrag);
    }
    return out;
  });
  console.log(JSON.stringify(res, null, 1));
  fs.writeFileSync(path.join(__dirname, "../zweite-messung.json"), JSON.stringify(res, null, 1));
  await browser.close();
  server.close();
})();
