// Erzeugt docs/STUFEN-BEISPIELE.md: je Stufe 1 bis 3 zwei Beispielpartien gegen Stufe 4 (einmal Weiß, einmal Schwarz) als PGN mit dem
// Verlust jedes Zugs der gemessenen Stufe als Kommentar (Bewertung mit js/analyse.js, 300 ms, gedeckelt). Kein Test, ein Werkzeug.
// Aufruf: node tests/e2e/stufen-beispiele.cjs
const fs = require("fs");
const path = require("path");
const { startServer, launch, newPage } = require("./lib.cjs");

(async () => {
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html");
  const partien = await page.evaluate(async () => {
    const { getEngine, uciMove } = await import("./js/engine.js");
    const { spieleZug, STUFENVERSION } = await import("./js/stufen.js");
    const { analysiere, bewerteZuege, leseEingabe } = await import("./js/analyse.js");
    const { Chess } = await import("./vendor/chess.js/chess.js");
    const engine = getEngine();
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
    const out = [];
    let seed = 9100;
    for (const stufe of [1, 2, 3]) {
      for (const farbe of ["w", "b"]) {
        const rng = rngFrom(seed++);
        const chess = new Chess();
        const moves = [];
        await engine.newGame();
        while (!chess.isGameOver() && moves.length < 90) {
          const verbose = chess.moves({ verbose: true });
          const legal = verbose.map(uciMove);
          const r = await spieleZug(engine, chess.turn() === farbe ? stufe : 4, { fen: "startpos", moves, legal }, rng);
          const z = verbose[legal.indexOf(r.zug)];
          chess.move({ from: z.from, to: z.to, promotion: z.promotion });
          moves.push(r.zug);
        }
        const eingabe = leseEingabe({ zuege: moves, farbe });
        const a = await analysiere(eingabe, { engine, movetime: 300 });
        const b = bewerteZuege(eingabe, a.ergebnisse);
        // PGN mit Kommentaren
        const c2 = new Chess();
        const verluste = new Map(b.zuege.map((x) => [x.ply, x.verlust]));
        const texte = new Map(b.eintraege.map((x) => [x.ply, x]));
        let pgn = "";
        moves.forEach((u, ply) => {
          const m = c2.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
          if (ply % 2 === 0) pgn += `${ply / 2 + 1}. `;
          else if (pgn.endsWith("}") === false && ply === 0) pgn += "";
          pgn += m.san;
          if (verluste.has(ply)) {
            const v = verluste.get(ply);
            const e = texte.get(ply);
            pgn += ` {Verlust ${v}${e ? ` (${e.art === "patzer" ? "Patzer" : e.art === "chance" ? "verpasste Chance" : "Fehler"}): ${e.text}` : ""}}`;
          }
          pgn += " ";
        });
        const ende = chess.isCheckmate() ? (chess.turn() === "w" ? "0-1" : "1-0") : "*";
        out.push({ stufe, farbe, version: STUFENVERSION, pgn: pgn.trim() + " " + ende, ende, zuege: moves.length, summe: b.summe, patzer: b.eintraege.filter((e) => e.art === "patzer").length, fehler: b.eintraege.filter((e) => e.art === "fehler").length });
      }
    }
    return out;
  });
  let md = `# Beispielpartien der Stufen 1 bis 3 (Stufenversion ${partien[0].version})\n\n`;
  md += "Jede Partie: die genannte Stufe gegen Stufe 4, erzeugt mit `node tests/e2e/stufen-beispiele.cjs`. Der Kommentar \"Verlust N\" hinter einem Zug der\n";
  md += "Stufe ist der Bewertungsverlust in Centipawn (100 = eine Bauerneinheit), gemessen mit der Analyse (300 ms, volle Stärke, Deckel 1000). Nur Züge der\n";
  md += "Stufe tragen einen Kommentar; die Züge ohne Kommentar spielt Stufe 4. Ab Verlust 150 steht dabei, was passiert ist. Beurteile als Mensch:\n";
  md += "Sind die Fehler nachvollziehbar, also Fehler, die ein Anfänger auch macht, und keine Züge, die aus dem Nichts kommen?\n\n";
  for (const p of partien) {
    md += `## Stufe ${p.stufe}, spielt ${p.farbe === "w" ? "Weiß" : "Schwarz"} (${p.ende === "*" ? "nicht zu Ende gespielt, Zuglimit" : p.ende}, ${p.zuege} Halbzüge)\n\n`;
    md += `Summe: ${p.summe.zuege} Züge, ${p.patzer} Patzer (ab 300), ${p.fehler} Fehler (150 bis 299), mittlerer Verlust ${Math.round(p.summe.verlustSumme / p.summe.zuege)}.\n\n`;
    md += "```\n" + p.pgn + "\n```\n\n";
  }
  fs.writeFileSync(path.join(__dirname, "../../docs/STUFEN-BEISPIELE.md"), md);
  console.log(`docs/STUFEN-BEISPIELE.md geschrieben (${partien.length} Partien)`);
  await browser.close();
  server.close();
})();
