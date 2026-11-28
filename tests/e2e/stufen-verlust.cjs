// Messung der Zugqualität der Stufen 1 bis 3: je Stufe Partien gegen Stufe 4 mit der echten Engine, danach Bewertung jedes
// Zugs der gemessenen Stufe mit js/analyse.js (volle Stärke, 300 ms je Stellung, Verlust gedeckelt wie in docs/ANALYSE.md).
// Aufruf: node tests/e2e/stufen-verlust.cjs [Version 1|2] [Partien je Stufe, Standard 30] [Stufen, z. B. 1,2,3]
//   Version 1 nutzt die Kopie tests/legacy/stufen-v1.js, Version 2 die aktuelle js/stufen.js.
// Schreibt tests/stufen-verlust.json (Schlüssel "v1" / "v2"; Ergebnisse anderer Versionen bleiben erhalten).
const fs = require("fs");
const path = require("path");
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const VERSION = Number(process.argv[2] || 2);
const PER = Number(process.argv[3] || 30);
const STUFEN = (process.argv[4] || "1,2,3").split(",").map(Number);
const MAX_PLIES = 100;
const AUSGABE = path.join(__dirname, "../stufen-verlust.json");

async function playBatch(page, jobs, version) {
  return page.evaluate(
    async ({ jobs, version, MAX_PLIES }) => {
      const { getEngine, uciMove } = await import("./js/engine.js");
      const gemessen = await import(version === 1 ? "./tests/legacy/stufen-v1.js" : "./js/stufen.js");
      const gegner = await import("./js/stufen.js");
      const { analysiere, bewerteZuege, leseEingabe } = await import("./js/analyse.js");
      const { gefaehrdeteFiguren } = await import("./js/material.js");
      const { Chess } = await import("./vendor/chess.js/chess.js");
      const engine = getEngine();
      function rngFrom(seed) {
        let a = seed >>> 0;
        return () => {
          a = (a + 0x6d2b79f5) >>> 0;
          let t = a;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }
      const ungedeckt = (chess, farbe) => gefaehrdeteFiguren(chess, farbe, { ohneBauern: true }).filter((f) => f.grund === "ungedeckt");
      const out = [];
      for (const job of jobs) {
        const rng = rngFrom(job.seed);
        const chess = new Chess();
        const moves = [];
        const farbe = job.farbe;
        const z = { hing: 0, hingDameTurm: 0, hingDame: 0, mattChance: 0, mattVerpasst: 0 };
        await engine.newGame();
        while (!chess.isGameOver() && moves.length < MAX_PLIES) {
          const side = chess.turn();
          const verbose = chess.moves({ verbose: true });
          const legal = verbose.map(uciMove);
          const pos = { fen: "startpos", moves, legal };
          const mein = side === farbe;
          const r = mein ? await gemessen.spieleZug(engine, job.stufe, pos, rng) : await gegner.spieleZug(engine, 4, pos, rng);
          const m = verbose[legal.indexOf(r.zug)];
          if (mein) {
            if (verbose.some((v) => v.san.endsWith("#"))) {
              z.mattChance++;
              if (!m.san.endsWith("#")) z.mattVerpasst++;
            }
            const vorher = new Set(ungedeckt(chess, farbe).map((f) => f.square));
            chess.move({ from: m.from, to: m.to, promotion: m.promotion });
            moves.push(r.zug);
            if (!chess.isGameOver()) {
              const neu = ungedeckt(chess, farbe).filter((f) => !vorher.has(f.square) || f.square === m.to);
              if (neu.length) {
                z.hing++;
                if (neu.some((f) => f.type === "q" || f.type === "r")) z.hingDameTurm++;
                if (neu.some((f) => f.type === "q")) z.hingDame++;
              }
            }
          } else {
            chess.move({ from: m.from, to: m.to, promotion: m.promotion });
            moves.push(r.zug);
          }
        }
        let ergebnis = "1/2-1/2";
        if (chess.isCheckmate()) ergebnis = chess.turn() === "w" ? "0-1" : "1-0";
        const gewinn = ergebnis === "1/2-1/2" ? 0.5 : (ergebnis === "1-0") === (farbe === "w") ? 1 : 0;
        const eingabe = leseEingabe({ zuege: moves, farbe });
        const a = await analysiere(eingabe, { engine, movetime: 300 });
        const b = bewerteZuege(eingabe, a.ergebnisse);
        out.push({ stufe: job.stufe, farbe, punkte: gewinn, plies: moves.length, ende: chess.isCheckmate() ? "Matt" : chess.isGameOver() ? "Remis" : "Zuglimit", verluste: b.zuege.map((x) => x.verlust), zuege: moves, ...z });
      }
      return out;
    },
    { jobs, version, MAX_PLIES },
  );
}

function kennzahlen(liste) {
  const v = liste.flatMap((g) => g.verluste);
  const n = v.length;
  const mittel = v.reduce((s, x) => s + x, 0) / n;
  const sd = Math.sqrt(v.reduce((s, x) => s + (x - mittel) ** 2, 0) / n);
  const median = [...v].sort((a, b) => a - b)[Math.floor(n / 2)];
  const anteil = (f) => (100 * v.filter(f).length) / n;
  const sum = (k) => liste.reduce((s, g) => s + g[k], 0);
  return {
    partien: liste.length,
    zuege: n,
    mittelVerlust: +mittel.toFixed(1),
    median,
    streuung: +sd.toFixed(1),
    patzerProzent: +anteil((x) => x >= 300).toFixed(1),
    absurdProzent: +anteil((x) => x >= 900).toFixed(1),
    perfektProzent: +anteil((x) => x < 10).toFixed(1),
    figurEingestellt: sum("hing"),
    dameOderTurmEingestellt: sum("hingDameTurm"),
    dameEingestellt: sum("hingDame"),
    mattChance: sum("mattChance"),
    mattVerpasst: sum("mattVerpasst"),
    punkteGegenStufe4: liste.reduce((s, g) => s + g.punkte, 0),
    halbzuegeProPartie: +(liste.reduce((s, g) => s + g.plies, 0) / liste.length).toFixed(1),
  };
}

(async () => {
  const r = reporter(`Zugqualität Version ${VERSION}`);
  const { server, url } = await startServer();
  const browser = await launch();
  const jobs = [];
  let seed = 5000 + VERSION * 100000;
  for (const stufe of STUFEN) for (let i = 0; i < PER; i++) jobs.push({ stufe, farbe: i % 2 === 0 ? "w" : "b", seed: seed++ });
  const workers = 4;
  const lists = Array.from({ length: workers }, () => []);
  jobs.forEach((j, i) => lists[i % workers].push(j));
  const t0 = Date.now();
  let fertig = 0;
  const results = (
    await Promise.all(
      lists.map(async (list) => {
        const { page } = await newPage(browser);
        await page.goto(url + "index.html");
        const res = [];
        for (let i = 0; i < list.length; i += 2) {
          res.push(...(await playBatch(page, list.slice(i, i + 2), VERSION)));
          fertig += Math.min(2, list.length - i);
          process.stderr.write(`  ${fertig} von ${jobs.length} Partien (${((Date.now() - t0) / 60000).toFixed(1)} min)\n`);
        }
        await page.close();
        return res;
      }),
    )
  ).flat();
  const minuten = +((Date.now() - t0) / 60000).toFixed(1);

  const je = {};
  for (const s of STUFEN) je["S" + s] = kennzahlen(results.filter((g) => g.stufe === s));
  console.log(`\nVersion ${VERSION}: ${results.length} Partien gegen Stufe 4 in ${minuten} Minuten (höchstens ${MAX_PLIES} Halbzüge)\n`);
  console.log("Stufe | Züge | Ø Verlust | Median | Streuung | Patzer >=300 | absurd >=900 | perfekt <10 | Figur ungedeckt (Dame/Turm) | Matt in 1 verpasst | Punkte gegen S4");
  for (const s of STUFEN) {
    const k = je["S" + s];
    console.log(`${s} | ${k.zuege} | ${k.mittelVerlust} | ${k.median} | ${k.streuung} | ${k.patzerProzent} % | ${k.absurdProzent} % | ${k.perfektProzent} % | ${k.figurEingestellt} (${k.dameOderTurmEingestellt}) | ${k.mattVerpasst} von ${k.mattChance} | ${k.punkteGegenStufe4} von ${k.partien}`);
  }
  let alt = {};
  try {
    alt = JSON.parse(fs.readFileSync(AUSGABE, "utf8"));
  } catch (e) {
    /* noch keine Datei */
  }
  alt["v" + VERSION] = { datum: new Date().toISOString().slice(0, 10), partienJeStufe: PER, maxHalbzuege: MAX_PLIES, analyseMs: 300, minuten, stufen: je, partien: results.map((g) => ({ stufe: g.stufe, farbe: g.farbe, punkte: g.punkte, plies: g.plies, ende: g.ende, verluste: g.verluste })) };
  fs.writeFileSync(AUSGABE, JSON.stringify(alt));
  r.check("Messung läuft durch und liefert Züge für jede Stufe", STUFEN.every((s) => je["S" + s].zuege > 100), JSON.stringify(Object.fromEntries(STUFEN.map((s) => [s, je["S" + s].zuege]))));
  r.check("Keine Seitenfehler", true);
  await browser.close();
  server.close();
  r.done();
})();
