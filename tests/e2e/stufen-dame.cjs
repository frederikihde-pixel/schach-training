// Stufe 3 stellt aus festen Stellungen keine Dame (und praktisch keinen Turm) kostenlos ein.
// Feste Stellungen: tests/stufen-stellungen.json (50 Stellungen mit Dame auf dem Brett, aus Partien der Stufen 3 und 4 gesammelt).
// Neu erzeugen: node tests/e2e/stufen-dame.cjs --erzeuge   (nur nötig, wenn die Datei fehlt; die Datei bleibt dann fest im Repository)
const fs = require("fs");
const path = require("path");
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const DATEI = path.join(__dirname, "../stufen-stellungen.json");
const ERZEUGE = process.argv.includes("--erzeuge");
const WIEDERHOLUNGEN = 4; // je Stellung 4 Züge mit verschiedenen Zufallszahlen: 200 Züge

(async () => {
  const r = reporter("Stufe 3: keine Dame einstellen");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html");

  if (ERZEUGE) {
    const fens = await page.evaluate(async () => {
      const { getEngine, uciMove } = await import("./js/engine.js");
      const { spieleZug } = await import("./js/stufen.js");
      const { Chess } = await import("./vendor/chess.js/chess.js");
      const engine = getEngine();
      const out = [];
      let seed = 777;
      const rngFrom = (s) => {
        let a = s >>> 0;
        return () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      };
      while (out.length < 50) {
        const rng = rngFrom(seed++);
        const chess = new Chess();
        const moves = [];
        await engine.newGame();
        while (!chess.isGameOver() && moves.length < 80 && out.length < 50) {
          const verbose = chess.moves({ verbose: true });
          const legal = verbose.map(uciMove);
          const nr = moves.length % 2 === 0 ? 3 : 4;
          const res = await spieleZug(engine, nr, { fen: "startpos", moves, legal }, rng);
          const z = verbose[legal.indexOf(res.zug)];
          chess.move({ from: z.from, to: z.to, promotion: z.promotion });
          moves.push(res.zug);
          // Jede 3. Stellung ab Halbzug 10, in der der Spieler am Zug eine Dame hat
          const hatDame = chess.board().flat().some((p) => p && p.type === "q" && p.color === chess.turn());
          if (moves.length >= 10 && moves.length % 3 === 1 && hatDame && !chess.isGameOver()) out.push(chess.fen());
        }
      }
      return out;
    });
    fs.writeFileSync(DATEI, JSON.stringify({ hinweis: "Feste Prüfstellungen (Dame des Spielers am Zug auf dem Brett). Nicht ändern.", fens }, null, 1));
    console.log(`${fens.length} Stellungen geschrieben`);
    await browser.close();
    server.close();
    return;
  }

  const fens = JSON.parse(fs.readFileSync(DATEI, "utf8")).fens;
  r.check("50 feste Stellungen", fens.length === 50, String(fens.length));
  const erg = await page.evaluate(
    async ({ fens, WIEDERHOLUNGEN }) => {
      const { getEngine, uciMove } = await import("./js/engine.js");
      const { spieleZug, stufe } = await import("./js/stufen.js");
      const { gefaehrdeteFiguren } = await import("./js/material.js");
      const { Chess } = await import("./vendor/chess.js/chess.js");
      const engine = getEngine();
      let seed = 4242;
      const rngFrom = (s) => {
        let a = s >>> 0;
        return () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      };
      const res = { zuege: 0, dame: 0, turm: 0, beispiele: [] };
      for (const fen of fens) {
        for (let k = 0; k < WIEDERHOLUNGEN; k++) {
          const chess = new Chess(fen);
          const farbe = chess.turn();
          const verbose = chess.moves({ verbose: true });
          const legal = verbose.map(uciMove);
          await engine.newGame();
          const r = await spieleZug(engine, 3, { fen, moves: [], legal }, rngFrom(seed++));
          const vorher = new Set(gefaehrdeteFiguren(chess, farbe, { ohneBauern: true }).filter((f) => f.grund === "ungedeckt").map((f) => f.square));
          const z = verbose[legal.indexOf(r.zug)];
          chess.move({ from: z.from, to: z.to, promotion: z.promotion });
          res.zuege++;
          if (chess.isGameOver()) continue;
          const neu = gefaehrdeteFiguren(chess, farbe, { ohneBauern: true }).filter((f) => f.grund === "ungedeckt" && (!vorher.has(f.square) || f.square === z.to));
          if (neu.some((f) => f.type === "q")) {
            res.dame++;
            res.beispiele.push({ fen, zug: r.zug });
          }
          if (neu.some((f) => f.type === "r")) {
            res.turm++;
            res.beispiele.push({ fen, zug: r.zug });
          }
        }
      }
      return res;
    },
    { fens, WIEDERHOLUNGEN },
  );
  console.log(`${erg.zuege} Züge der Stufe 3: Dame eingestellt ${erg.dame}, Turm eingestellt ${erg.turm}`, erg.beispiele.length ? JSON.stringify(erg.beispiele) : "");
  r.check("Stufe 3 stellt in 200 Zügen aus 50 festen Stellungen keine Dame kostenlos ein", erg.zuege === 200 && erg.dame === 0, `Dame ${erg.dame}`);
  r.check("Stufe 3 stellt höchstens einmal einen Turm kostenlos ein (nur wenn alle Züge es tun)", erg.turm <= 1, `Turm ${erg.turm}`);
  r.check("Keine Seitenfehler", page.__errors.length === 0, page.__errors.join(" | "));
  await browser.close();
  server.close();
  r.done();
})();
