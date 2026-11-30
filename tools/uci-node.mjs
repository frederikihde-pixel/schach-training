// Stockfish in Node (für die Werkzeuge in tools/ und die Tests): startet dieselbe Engine-Datei wie die App
// (vendor/stockfish/) als Kindprozess und spricht UCI über Standardeingabe und -ausgabe.
// Nicht Teil der App; die App benutzt js/engine.js.
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import path from "node:path";
import { parseInfo, parseBestmove, scoreToCp } from "../js/engine.js";

const ENGINE_DATEI = path.resolve(import.meta.dirname, "../vendor/stockfish/stockfish-19-lite-single.js");

export function starteEngine() {
  const kind = spawn(process.execPath, [ENGINE_DATEI], { stdio: ["pipe", "pipe", "ignore"] });
  const zeilen = createInterface({ input: kind.stdout });
  let abnehmer = null; // Funktion, die jede Zeile bekommt
  zeilen.on("line", (z) => abnehmer && abnehmer(z));
  let kette = Promise.resolve();
  let timer = null;

  const senden = (text) => kind.stdin.write(text + "\n");
  const warte = (bis) =>
    new Promise((ok, fehler) => {
      timer = setTimeout(() => {
        abnehmer = null;
        fehler(new Error("Die Engine hat nicht rechtzeitig geantwortet."));
      }, 120000);
      abnehmer = (z) => {
        if (bis(z)) {
          clearTimeout(timer);
          abnehmer = null;
          ok();
        }
      };
    });

  const bereit = (async () => {
    const fertig = warte((z) => z === "uciok");
    senden("uci");
    await fertig;
    senden("setoption name Threads value 1");
    senden("setoption name Hash value 16");
    const b = warte((z) => z === "readyok");
    senden("isready");
    await b;
  })();
  bereit.catch(() => {}); // Fehler beim Start melden wir erst, wenn jemand etwas fragt

  // Gibt die besten Linien zurück (höchstens multipv), beste zuerst:
  // [{ rang, zug, cp (aus Sicht des Zugrechts, auf +/-1000 gedeckelt), score, pv }]
  function analysiere(fen, { tiefe = 14, multipv = 1, mate = null } = {}) {
    const lauf = async () => {
      await bereit;
      const infos = new Map();
      senden("ucinewgame");
      senden(`setoption name MultiPV value ${multipv}`);
      senden(`position fen ${fen}`);
      const fertig = warte((z) => {
        const info = parseInfo(z);
        if (info && info.bound === null) infos.set(info.multipv, info);
        return parseBestmove(z) !== null;
      });
      // mate: nur nach einem Matt in höchstens so vielen Zügen suchen (schnell, aber die Länge ist nicht immer die kürzeste); sonst feste Tiefe
      senden(mate ? `go mate ${mate}` : `go depth ${tiefe}`);
      await fertig;
      return [...infos.values()]
        .sort((a, b) => a.multipv - b.multipv)
        .map((i) => ({ rang: i.multipv, zug: i.pv[0], cp: scoreToCp(i.score), score: i.score, pv: i.pv }));
    };
    const ergebnis = kette.then(lauf);
    kette = ergebnis.catch(() => {});
    return ergebnis;
  }

  async function schliessen() {
    clearTimeout(timer);
    abnehmer = null;
    try {
      senden("quit");
    } catch (e) {
      /* schon beendet */
    }
    kind.kill();
    zeilen.close();
  }

  return { analysiere, schliessen };
}
