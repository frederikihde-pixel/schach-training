// Prüfung der Lektionen (ohne Engine): Aufbau der Dateien und die Behauptungen zu den Beispielen.
// Jede Behauptung wird aus der Stellung berechnet (chess.js), nicht geglaubt. Der Aufbau der Dateien steht in docs/LEKTIONEN.md.
import { Chess } from "../vendor/chess.js/chess.js";
import { zielDesZuges } from "../js/eroeffnung.js";

export const BEREICHE = ["eroeffnung", "mittelspiel", "endspiel"];
export const BILDSCHIRM_ARTEN = ["idee", "beispiel", "aufgabe", "merksatz", "ende"];
export const MAX_BILDSCHIRME = 5;
// Endspiel-Lektionen dürfen länger sein (Methode in mehreren Schritten, mindestens zwei Aufgaben).
export const MAX_BILDSCHIRME_ENDSPIEL = 7;
// Ausnahme: "Spezialzüge" zeigt sieben Stellungen (vier en passant, drei Rochade), je eine Aufgabe mit Erklärung, und braucht darum bis zu zehn Bildschirme.
export const LANGE_LEKTIONEN = Object.freeze({ spezialzuege: 10 });
export const maxBildschirme = (bereich, id = null) => LANGE_LEKTIONEN[id] || (bereich === "endspiel" ? MAX_BILDSCHIRME_ENDSPIEL : MAX_BILDSCHIRME);
export const BEHAUPTUNGEN = ["matt_in_1", "matt_in_2", "ungedeckt", "gabel", "fesselung", "spiess", "abzugsangriff", "opposition", "ziel", "kasten", "turm_sicher", "fernschach", "kein_patt", "koenig_naeher", "gedeckt", "en_passant", "kein_en_passant", "rochade_nicht"];
// Anerkannte Figurenwerte; der König zählt hier wie "unendlich" (nur für Vergleiche bei Fesselung und Spieß).
const WERT = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

// ---------- Geometrie ----------

const spalte = (s) => s.charCodeAt(0) - 97;
const reihe = (s) => Number(s[1]) - 1;
const feld = (c, r) => String.fromCharCode(97 + c) + (r + 1);

// Felder zwischen a und b (ohne beide), wenn sie auf einer Linie liegen: { felder, art: "gerade" | "diagonal" }, sonst null.
export function dazwischen(a, b) {
  const dc = spalte(b) - spalte(a);
  const dr = reihe(b) - reihe(a);
  if (dc === 0 && dr === 0) return null;
  const gerade = dc === 0 || dr === 0;
  const diagonal = Math.abs(dc) === Math.abs(dr);
  if (!gerade && !diagonal) return null;
  const sc = Math.sign(dc);
  const sr = Math.sign(dr);
  const felder = [];
  let c = spalte(a) + sc;
  let r = reihe(a) + sr;
  while (c !== spalte(b) || r !== reihe(b)) {
    felder.push(feld(c, r));
    c += sc;
    r += sr;
  }
  return { felder, art: gerade ? "gerade" : "diagonal" };
}

// Größe des Kastens des Königs der Gegenseite: Felder, in die er (über Königsschritte) gelangen kann, ohne ein von der Seite `farbe` angegriffenes oder
// besetztes Feld zu betreten; sein eigenes Feld zählt mit. Der König wird für die Rechnung vom Brett genommen (er verdeckt sonst die Linie der Dame).
export function kastenGroesse(chess, farbe) {
  const er = gegner(farbe);
  const kingFeld = koenigFeld(chess, er);
  const c = new Chess(chess.fen());
  c.remove(kingFeld);
  const gesehen = new Set([kingFeld]);
  const schlange = [kingFeld];
  while (schlange.length) {
    const f = schlange.shift();
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (!dc && !dr) continue;
        const sc = spalte(f) + dc;
        const sr = reihe(f) + dr;
        if (sc < 0 || sc > 7 || sr < 0 || sr > 7) continue;
        const n = feld(sc, sr);
        if (gesehen.has(n)) continue;
        const besetzt = c.get(n);
        if (besetzt && besetzt.color === farbe) continue;
        if (c.attackers(n, farbe).length) continue;
        gesehen.add(n);
        schlange.push(n);
      }
    }
  }
  return gesehen.size;
}

function laeuferArt(typ, linie) {
  if (typ === "q") return true;
  if (typ === "r") return linie.art === "gerade";
  if (typ === "b") return linie.art === "diagonal";
  return false;
}

const gegner = (farbe) => (farbe === "w" ? "b" : "w");
const name = (t) => ({ p: "Bauer", n: "Springer", b: "Läufer", r: "Turm", q: "Dame", k: "König" })[t];

function koenigFeld(chess, farbe) {
  for (const reihenListe of chess.board()) for (const f of reihenListe) if (f && f.type === "k" && f.color === farbe) return f.square;
  return null;
}

function spiele(fen, uci) {
  const chess = new Chess(fen);
  const m = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(uci || "");
  if (!m) throw new Error(`Zug "${uci}" ist keine UCI-Schreibweise.`);
  const zug = chess.move({ from: m[1], to: m[2], promotion: m[3] });
  return { chess, zug };
}

// Hat Weiß oder Schwarz (farbe) einen Zug, der sofort mattsetzt?
function hatMatt1(chess) {
  for (const z of chess.moves({ verbose: true })) {
    chess.move(z);
    const matt = chess.isCheckmate();
    chess.undo();
    if (matt) return true;
  }
  return false;
}

// Spielt einen Verlauf ({ fen, zuege (UCI) }) nach und vergleicht die Endstellung (Figuren, Seite am Zug, Rochaderechte, en-passant-Feld)
// mit der Stellung des Beispiels. Ergebnis: { fehler }.
function pruefeVerlauf(fen, verlauf) {
  const fehler = [];
  try {
    const c = new Chess(verlauf.fen);
    for (const z of verlauf.zuege) {
      const m = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(z);
      if (!m) throw new Error(`Zug "${z}" ist keine UCI-Schreibweise.`);
      c.move({ from: m[1], to: m[2], promotion: m[3] });
    }
    const soll = fen.split(" ").slice(0, 4).join(" ");
    const ist = c.fen().split(" ").slice(0, 4).join(" ");
    if (soll !== ist) fehler.push(`Der Verlauf endet in einer anderen Stellung (${ist}), nicht in ${soll}.`);
  } catch (e) {
    fehler.push(`Verlauf ungültig: ${e.message}`);
  }
  return { fehler };
}

// ---------- Behauptungen ----------

// Eine Behauptung (Objekt) oder mehrere zugleich (Liste: alle müssen stimmen; die betroffenen Felder werden vereinigt).
// Ergebnis: { ok, fehler: [Text], felder: [Felder der betroffenen Figuren] }
export function pruefeBehauptung(fen, uci, b) {
  if (Array.isArray(b)) {
    if (!b.length) return { ok: false, fehler: ["Die Liste der Behauptungen ist leer."], felder: [] };
    const alle = b.map((x) => pruefeBehauptung(fen, uci, x));
    const fehler = alle.flatMap((r) => r.fehler);
    return { ok: fehler.length === 0, fehler, felder: [...new Set(alle.flatMap((r) => r.felder))].sort() };
  }
  return pruefeEinzeln(fen, uci, b);
}

// Die Arten der Behauptungen eines Beispiels (Objekt oder Liste).
export const behauptungsArten = (ex) => (Array.isArray(ex.behauptung) ? ex.behauptung : [ex.behauptung]).filter(Boolean).map((x) => x.art);

function pruefeEinzeln(fen, uci, b) {
  const fehler = [];
  const ergebnis = (felder = []) => ({ ok: fehler.length === 0, fehler, felder: [...new Set(felder)].sort() });
  if (!b || typeof b !== "object" || !BEHAUPTUNGEN.includes(b.art)) {
    fehler.push(`Unbekannte Behauptung "${b && b.art}".`);
    return ergebnis();
  }
  let vorher, nachher, zug;
  try {
    vorher = new Chess(fen);
    ({ chess: nachher, zug } = spiele(fen, uci));
  } catch (e) {
    fehler.push(`Stellung oder Zug ungültig: ${e.message}`);
    return ergebnis();
  }
  const ich = zug.color;
  const er = gegner(ich);
  const stuck = (chess, f) => chess.get(f);

  switch (b.art) {
    case "matt_in_1": {
      if (!nachher.isCheckmate()) fehler.push("Der Zug setzt nicht matt.");
      return ergebnis([zug.to, koenigFeld(nachher, er)]);
    }
    case "ziel": {
      // Eröffnungsziel des Zuges (js/eroeffnung.js): "mitte", "entwicklung" oder "rochade".
      const z = zielDesZuges(zug);
      if (!["mitte", "entwicklung", "rochade"].includes(b.ziel)) fehler.push(`Unbekanntes Ziel "${b.ziel}".`);
      else if (z !== b.ziel) fehler.push(`Der Zug dient dem Ziel "${z || "keines"}", nicht "${b.ziel}".`);
      const felder = z === "rochade" ? [zug.to, zug.color === "w" ? (zug.to === "g1" ? "f1" : "d1") : zug.to === "g8" ? "f8" : "d8"] : [zug.to];
      return ergebnis(felder);
    }
    case "opposition": {
      // Nach dem Zug stehen die Könige auf derselben Linie (Reihe oder Spalte) mit genau einem Feld dazwischen, und der Gegner ist am Zug:
      // Der ziehende Spieler hat die Opposition. Standard: Sie entsteht durch einen Königszug. Mit figur "r" entsteht sie durch einen Wartezug
      // des Turms (er zieht entlang seiner Reihe oder Linie und ändert dabei nichts an den Königen).
      const k1 = koenigFeld(nachher, ich);
      const k2 = koenigFeld(nachher, er);
      const linie = dazwischen(k1, k2);
      if (!linie || linie.art !== "gerade" || linie.felder.length !== 1) fehler.push("Die Könige stehen sich nicht mit genau einem Feld Abstand auf einer Reihe oder Linie gegenüber.");
      const figur = b.figur || "k";
      if (zug.piece !== figur) fehler.push(figur === "k" ? "Die Opposition entsteht hier durch einen Königszug." : "Die Opposition entsteht hier durch einen Zug des Turms.");
      if (figur === "r" && b.warten && !(zug.from[0] === zug.to[0] || zug.from[1] === zug.to[1])) fehler.push("Ein Wartezug des Turms geht entlang derselben Reihe oder Linie.");
      return ergebnis([k1, k2]);
    }
    case "kasten": {
      // Dame im Springerabstand zum gegnerischen König; der Kasten (die Felder, in die der König noch gelangen kann) ist nach dem Zug kleiner.
      const bk = koenigFeld(nachher, er);
      if (zug.piece !== "q") fehler.push("Der Zug muss ein Damenzug sein.");
      const dc = Math.abs(spalte(zug.to) - spalte(bk));
      const dr = Math.abs(reihe(zug.to) - reihe(bk));
      if (!((dc === 1 && dr === 2) || (dc === 2 && dr === 1))) fehler.push("Die Dame steht nicht im Springerabstand zum gegnerischen König.");
      const vor = kastenGroesse(vorher, ich);
      const nach = kastenGroesse(nachher, ich);
      if (!(nach < vor)) fehler.push(`Der Kasten wird nicht kleiner (${vor} Felder davor, ${nach} danach).`);
      if (Number.isInteger(b.vorher) && b.vorher !== vor) fehler.push(`Der Kasten hatte vorher ${vor} Felder, nicht ${b.vorher}.`);
      if (Number.isInteger(b.nachher) && b.nachher !== nach) fehler.push(`Der Kasten hat nachher ${nach} Felder, nicht ${b.nachher}.`);
      return ergebnis([zug.to, bk]);
    }
    case "turm_sicher": {
      // Der Turm sperrt dem König eine ganze Reihe oder Linie (jedes Feld davon wird vom Turm angegriffen oder ist von einer weißen Figur besetzt),
      // der König steht nicht im Schach, und der König kann den Turm nicht schlagen.
      const feldT = zug.to;
      const t = stuck(nachher, feldT);
      const bk = koenigFeld(nachher, er);
      if (zug.piece !== "r" || !t) fehler.push("Der Zug muss ein Turmzug sein.");
      else {
        if (nachher.isCheck()) fehler.push("Der König steht im Schach; hier geht es um das Abschneiden ohne Schach.");
        const reiheOderLinie = b.linie === "linie" ? "linie" : "reihe";
        const felder = [];
        for (let i = 0; i < 8; i++) felder.push(reiheOderLinie === "reihe" ? feld(i, reihe(feldT)) : feld(spalte(feldT), i));
        const ohneKoenig = new Chess(fen);
        ohneKoenig.move({ from: zug.from, to: zug.to, promotion: zug.promotion });
        ohneKoenig.remove(bk);
        for (const f of felder) {
          if (f === feldT) continue;
          const besetzt = ohneKoenig.get(f);
          if (besetzt && besetzt.color === ich) continue;
          if (!ohneKoenig.attackers(f, ich).includes(feldT)) fehler.push(`Das Feld ${f} auf der ${reiheOderLinie === "reihe" ? "Reihe" : "Linie"} des Turms ist nicht gesperrt.`);
        }
        const kaennteSchlagen = nachher.moves({ verbose: true }).some((m) => m.piece === "k" && m.to === feldT);
        if (kaennteSchlagen) fehler.push("Der gegnerische König kann den Turm schlagen.");
        if (reiheOderLinie === "reihe" ? reihe(bk) === reihe(feldT) : spalte(bk) === spalte(feldT)) fehler.push("Der König steht auf der Reihe beziehungsweise Linie des Turms.");
      }
      return ergebnis([feldT, bk]);
    }
    case "fernschach": {
      // Der Turm gibt Schach aus der Ferne (mindestens zwei Felder dazwischen); jeder erlaubte Königszug geht danach von unserem König weg (eine Reihe
      // oder Linie zurück).
      const bk = koenigFeld(nachher, er);
      const wk = koenigFeld(nachher, ich);
      if (zug.piece !== "r") fehler.push("Der Zug muss ein Turmzug sein.");
      if (!nachher.isCheck()) fehler.push("Der Zug gibt kein Schach.");
      const l = dazwischen(zug.to, bk);
      if (!l || l.art !== "gerade") fehler.push("Der Turm und der König stehen nicht auf einer Reihe oder Linie.");
      else {
        if (l.felder.length < 2) fehler.push("Das Schach kommt nicht aus der Ferne (weniger als zwei Felder zwischen Turm und König).");
        const entlangReihe = reihe(zug.to) === reihe(bk);
        const abstand = (f) => (entlangReihe ? Math.abs(reihe(f) - reihe(wk)) : Math.abs(spalte(f) - spalte(wk)));
        const antworten = nachher.moves({ verbose: true });
        if (!antworten.length) fehler.push("Der Zug setzt matt (kein Zurückdrängen).");
        for (const m of antworten) {
          if (m.piece !== "k") fehler.push(`Gegen das Schach gibt es auch den Zug ${m.san}.`);
          else if (!(abstand(m.to) > abstand(bk))) fehler.push(`Der König könnte nach ${m.to} gehen und wäre dann nicht weiter von deinem König entfernt.`);
        }
      }
      return ergebnis([zug.to, bk, wk]);
    }
    case "koenig_naeher": {
      // Der eigene König rückt näher an den gegnerischen König heran (Abstand in Königsschritten wird kleiner).
      const bk = koenigFeld(nachher, er);
      const abstand = (a, c) => Math.max(Math.abs(spalte(a) - spalte(c)), Math.abs(reihe(a) - reihe(c)));
      if (zug.piece !== "k") fehler.push("Der Zug muss ein Königszug sein.");
      else if (!(abstand(zug.to, bk) < abstand(zug.from, bk))) fehler.push(`Der König kommt nicht näher (Abstand ${abstand(zug.from, bk)}, danach ${abstand(zug.to, bk)}).`);
      return ergebnis([zug.to, bk]);
    }
    case "gedeckt": {
      // Die Figur auf `feld` (Standard: das Zielfeld des Zuges) ist von einer anderen Figur derselben Farbe gedeckt.
      const f = b.feld || zug.to;
      const p = stuck(nachher, f);
      if (!p || p.color !== ich) fehler.push(`Auf ${f} steht keine Figur des ziehenden Spielers.`);
      const decker = p ? nachher.attackers(f, ich).filter((x) => x !== f) : [];
      if (p && !decker.length) fehler.push(`Die Figur auf ${f} ist nicht gedeckt.`);
      return ergebnis([f, ...decker]);
    }
    case "kein_patt": {
      // Nach dem Zug ist es kein Patt; mit fluchtfelder wird geprüft, wie viele Züge der Gegner noch hat.
      const bk = koenigFeld(nachher, er);
      if (nachher.isStalemate()) fehler.push("Der Zug setzt den Gegner patt.");
      const zahl = nachher.moves().length;
      if (Number.isInteger(b.fluchtfelder) && b.fluchtfelder !== zahl) fehler.push(`Der Gegner hat nach dem Zug ${zahl} legale Züge, nicht ${b.fluchtfelder}.`);
      return ergebnis([bk, zug.to]);
    }
    case "matt_in_2": {
      if (nachher.isCheckmate()) fehler.push("Der Zug setzt sofort matt (Matt in 1, nicht Matt in 2).");
      else if (nachher.isGameOver()) fehler.push("Nach dem Zug ist die Partie zu Ende, aber nicht durch Matt.");
      else {
        for (const antwort of nachher.moves({ verbose: true })) {
          nachher.move(antwort);
          const hat = hatMatt1(nachher);
          nachher.undo();
          if (!hat) {
            fehler.push(`Gegen die Antwort ${antwort.san} gibt es kein Matt im nächsten Zug.`);
            break;
          }
        }
      }
      return ergebnis([zug.to, koenigFeld(nachher, er)]);
    }
    case "ungedeckt": {
      const p = stuck(vorher, b.feld);
      if (!p || p.color !== er || p.type === "k") fehler.push(`Auf ${b.feld} steht keine Figur (kein König) des Gegners.`);
      else {
        if (!vorher.attackers(b.feld, ich).length) fehler.push(`${name(p.type)} auf ${b.feld} wird nicht angegriffen.`);
        if (vorher.attackers(b.feld, er).length) fehler.push(`${name(p.type)} auf ${b.feld} ist gedeckt.`);
        if (zug.to !== b.feld || !zug.captured) fehler.push(`Der Zug schlägt nicht auf ${b.feld}.`);
      }
      return ergebnis([b.feld, zug.from]);
    }
    case "gabel": {
      const ziele = Array.isArray(b.ziele) ? b.ziele : [];
      if (ziele.length < 2) fehler.push("Eine Gabel braucht mindestens zwei Ziele.");
      const gabler = stuck(nachher, zug.to);
      const gablerWert = WERT[gabler.type];
      for (const z of ziele) {
        const p = stuck(nachher, z);
        if (!p || p.color !== er) {
          fehler.push(`Auf ${z} steht keine Figur des Gegners.`);
          continue;
        }
        if (!nachher.attackers(z, ich).includes(zug.to)) fehler.push(`Die Figur auf ${zug.to} greift ${z} nicht an.`);
        const gedeckt = nachher.attackers(z, er).length > 0;
        if (!(p.type === "k" || !gedeckt || WERT[p.type] > gablerWert)) fehler.push(`${name(p.type)} auf ${z} ist gedeckt und nicht mehr wert als die angreifende Figur.`);
      }
      // Die gabelnde Figur darf nicht einfach geschlagen werden können.
      const schlaeger = nachher.attackers(zug.to, er);
      if (schlaeger.length) {
        const billigster = Math.min(...schlaeger.map((s) => WERT[stuck(nachher, s).type]));
        const meineDecker = nachher.attackers(zug.to, ich).length;
        if (meineDecker === 0 || billigster < gablerWert) fehler.push(`Die gabelnde Figur auf ${zug.to} kann ohne Verlust geschlagen werden.`);
      }
      return ergebnis([zug.to, ...ziele]);
    }
    case "fesselung":
    case "spiess": {
      const vorn = b.art === "fesselung" ? b.gefesselt : b.vorne;
      const hinten = b.art === "fesselung" ? b.dahinter : b.hinten;
      const a = stuck(nachher, b.angreifer);
      const fv = stuck(nachher, vorn);
      const fh = stuck(nachher, hinten);
      if (!a || a.color !== ich || !["b", "r", "q"].includes(a.type)) fehler.push(`Auf ${b.angreifer} steht kein Läufer, Turm oder keine Dame des ziehenden Spielers.`);
      if (!fv || fv.color !== er) fehler.push(`Auf ${vorn} steht keine Figur des Gegners.`);
      if (!fh || fh.color !== er) fehler.push(`Auf ${hinten} steht keine Figur des Gegners.`);
      if (!fehler.length) {
        const linie = dazwischen(b.angreifer, hinten);
        if (!linie) fehler.push(`${b.angreifer} und ${hinten} liegen nicht auf einer Linie.`);
        else {
          if (!laeuferArt(a.type, linie)) fehler.push(`${name(a.type)} kann nicht entlang dieser Linie angreifen.`);
          const dazw = linie.felder.filter((f) => stuck(nachher, f));
          if (dazw.length !== 1 || dazw[0] !== vorn) fehler.push(`Zwischen ${b.angreifer} und ${hinten} muss genau eine Figur stehen, nämlich auf ${vorn}.`);
          if (b.art === "fesselung" && !(fh.type === "k" || WERT[fh.type] > WERT[fv.type])) fehler.push("Die Figur dahinter ist nicht der König und nicht mehr wert als die gefesselte.");
          if (b.art === "fesselung") {
            // Der Gegner ist am Zug. Seine gefesselte Figur darf bei einer Fesselung am König die Linie nicht verlassen; entlang der Linie
            // (auch auf den Fesselnden) darf sie ziehen, wenn sie diese Zugart hat.
            const eigene = nachher.moves({ verbose: true }).filter((m) => m.from === vorn);
            if (b.absolut) {
              if (fh.type !== "k") fehler.push("Eine absolute Fesselung braucht den König dahinter.");
              const erlaubt = new Set([...linie.felder, b.angreifer]);
              const raus = eigene.filter((m) => !erlaubt.has(m.to));
              if (raus.length) fehler.push(`Die gefesselte Figur dürfte die Linie verlassen (zum Beispiel nach ${raus[0].to}).`);
            }
            if (b.kannNichtSchlagen && eigene.some((m) => m.to === b.angreifer)) fehler.push(`Die gefesselte Figur auf ${vorn} kann die fesselnde Figur auf ${b.angreifer} schlagen.`);
          }
          if (b.art === "spiess" && !(WERT[fv.type] > WERT[fh.type])) fehler.push("Beim Spieß muss die vordere Figur mehr wert sein als die hintere.");
        }
      }
      return ergebnis([b.angreifer, vorn, hinten]);
    }
    case "en_passant": {
      // Der Zug schlägt en passant: Das Zielfeld war das en-passant-Feld der Stellung, der geschlagene Bauer stand neben dem ziehenden Bauern
      // (auf der Reihe des Startfelds, in der Spalte des Zielfelds) und ist nach dem Zug vom Brett.
      const geschlagen = zug.to[0] + zug.from[1];
      if (!zug.flags.includes("e")) fehler.push("Der Zug schlägt nicht en passant.");
      const p = stuck(vorher, geschlagen);
      if (!p || p.type !== "p" || p.color !== er) fehler.push(`Auf ${geschlagen} steht kein gegnerischer Bauer.`);
      if (stuck(nachher, geschlagen)) fehler.push(`Der Bauer auf ${geschlagen} wird nicht vom Brett genommen.`);
      const epFeld = fen.split(" ")[3];
      if (epFeld !== zug.to) fehler.push(`Das en-passant-Feld der Stellung ist ${epFeld}, nicht ${zug.to}.`);
      if (b.schach === true && !nachher.isCheck()) fehler.push("Der Zug gibt kein Schach.");
      return ergebnis([zug.from, zug.to, geschlagen]);
    }
    case "kein_en_passant": {
      // Ein gegnerischer Bauer steht neben unserem Bauern auf der fünften Reihe (aus Sicht des Ziehenden), aber en passant ist nicht erlaubt,
      // weil sein Doppelschritt nicht der letzte Zug war. Mit "verlauf" ({ fen, zuege }) wird der Weg zur Stellung nachgespielt: Der Doppelschritt
      // liegt davor, mindestens einen Zug früher.
      const mein = stuck(vorher, b.bauer);
      const sein = stuck(vorher, b.gegner);
      if (!mein || mein.type !== "p" || mein.color !== ich) fehler.push(`Auf ${b.bauer} steht kein Bauer des ziehenden Spielers.`);
      if (!sein || sein.type !== "p" || sein.color !== er) fehler.push(`Auf ${b.gegner} steht kein gegnerischer Bauer.`);
      if (!fehler.length) {
        if (reihe(b.bauer) !== reihe(b.gegner) || Math.abs(spalte(b.bauer) - spalte(b.gegner)) !== 1) fehler.push("Die beiden Bauern stehen nicht nebeneinander.");
        if (reihe(b.bauer) !== (ich === "w" ? 4 : 3)) fehler.push("Die Bauern stehen nicht auf der fünften Reihe des ziehenden Spielers.");
        const ziel = b.gegner[0] + (ich === "w" ? "6" : "3");
        if (stuck(vorher, ziel)) fehler.push(`Das Feld ${ziel} ist besetzt.`);
        if (vorher.moves({ square: b.bauer, verbose: true }).some((m) => m.flags.includes("e"))) fehler.push("Hier ist en passant erlaubt.");
        if (fen.split(" ")[3] !== "-") fehler.push("Die Stellung hat ein en-passant-Feld.");
        if (b.verlauf) {
          const v = pruefeVerlauf(fen, b.verlauf);
          fehler.push(...v.fehler);
          if (!v.fehler.length) {
            const i = b.verlauf.zuege.findIndex((z) => z.slice(2, 4) === b.gegner && Math.abs(Number(z[1]) - Number(z[3])) === 2);
            if (i < 0) fehler.push(`Im Verlauf gibt es keinen Doppelschritt nach ${b.gegner}.`);
            else if (i >= b.verlauf.zuege.length - 1) fehler.push("Der Doppelschritt war der letzte Zug; dann wäre en passant erlaubt.");
          }
        }
      }
      return ergebnis([b.bauer, b.gegner]);
    }
    case "rochade_nicht": {
      // Die Rochade sieht möglich aus (König und Turm auf dem Startfeld, Felder dazwischen frei), ist aber nicht erlaubt. Grund:
      // "koenig_gezogen" (das Recht fehlt in der Stellung; mit "verlauf" wird gezeigt, dass der König schon zog), "im_schach" (König im Schach,
      // Recht noch da) oder "feld_angegriffen" (ein Feld, über das der König zieht oder auf dem er landet, wird angegriffen; "feld" und "angreifer").
      const seite = b.seite === "lang" ? "lang" : "kurz";
      const rh = ich === "w" ? "1" : "8";
      const kf = "e" + rh;
      const tf = (seite === "kurz" ? "h" : "a") + rh;
      const zwischen = (seite === "kurz" ? ["f", "g"] : ["b", "c", "d"]).map((c) => c + rh);
      const recht = seite === "kurz" ? "k" : "q";
      const rechtZeichen = ich === "w" ? recht.toUpperCase() : recht;
      const rechte = fen.split(" ")[2];
      const k = stuck(vorher, kf);
      const t = stuck(vorher, tf);
      if (!k || k.type !== "k" || k.color !== ich) fehler.push(`Auf ${kf} steht nicht der König des ziehenden Spielers.`);
      if (!t || t.type !== "r" || t.color !== ich) fehler.push(`Auf ${tf} steht nicht der eigene Turm.`);
      if (zwischen.some((f) => stuck(vorher, f))) fehler.push("Zwischen König und Turm stehen Figuren; die Rochade scheitert dann schon daran.");
      if (vorher.moves({ verbose: true }).some((m) => m.color === ich && m.flags.includes(recht))) fehler.push("Die Rochade ist hier erlaubt.");
      const felder = [kf];
      if (b.grund === "koenig_gezogen") {
        if (rechte.includes(rechtZeichen)) fehler.push("Die Stellung führt das Rochaderecht noch.");
        if (b.verlauf) {
          const v = pruefeVerlauf(fen, b.verlauf);
          fehler.push(...v.fehler);
          if (!v.fehler.length && !b.verlauf.zuege.some((z) => z.slice(0, 2) === kf)) fehler.push("Im Verlauf zieht der König nicht von seinem Startfeld.");
        }
        felder.push(tf);
      } else if (b.grund === "im_schach") {
        if (!rechte.includes(rechtZeichen)) fehler.push("Das Rochaderecht fehlt in der Stellung; hier soll nur das Schach die Rochade verbieten.");
        if (!vorher.isCheck()) fehler.push("Der König steht nicht im Schach.");
        felder.push(...vorher.attackers(kf, er));
      } else if (b.grund === "feld_angegriffen") {
        if (!rechte.includes(rechtZeichen)) fehler.push("Das Rochaderecht fehlt in der Stellung; hier soll nur der Angriff die Rochade verbieten.");
        if (vorher.isCheck()) fehler.push("Der König steht im Schach; hier soll ein angegriffenes Feld die Rochade verbieten.");
        const weg = (seite === "kurz" ? ["f", "g"] : ["d", "c"]).map((c) => c + rh); // Felder, die der König betritt
        if (!weg.includes(b.feld)) fehler.push(`Das Feld ${b.feld} liegt nicht auf dem Weg des Königs (${weg.join(", ")}).`);
        if (!vorher.attackers(b.feld, er).includes(b.angreifer)) fehler.push(`${b.angreifer} greift ${b.feld} nicht an.`);
        felder.push(tf, b.feld, b.angreifer);
      } else fehler.push(`Unbekannter Grund "${b.grund}".`);
      return ergebnis(felder);
    }
    case "abzugsangriff": {
      const a = stuck(nachher, b.angreifer);
      const ziel = stuck(nachher, b.ziel);
      if (!a || a.color !== ich || !["b", "r", "q"].includes(a.type)) fehler.push(`Auf ${b.angreifer} steht kein Läufer, Turm oder keine Dame des ziehenden Spielers.`);
      else if (!ziel || ziel.color !== er) fehler.push(`Auf ${b.ziel} steht keine Figur des Gegners.`);
      else {
        const linie = dazwischen(b.angreifer, b.ziel);
        if (!linie || !laeuferArt(a.type, linie)) fehler.push(`${name(a.type)} auf ${b.angreifer} kann ${b.ziel} nicht auf einer Linie erreichen.`);
        else {
          if (!linie.felder.includes(zug.from)) fehler.push(`${zug.from} liegt nicht zwischen ${b.angreifer} und ${b.ziel}.`);
          if (linie.felder.some((f) => stuck(nachher, f))) fehler.push("Nach dem Zug ist die Linie nicht frei.");
          if (!nachher.attackers(b.ziel, ich).includes(b.angreifer)) fehler.push(`${b.angreifer} greift ${b.ziel} nach dem Zug nicht an.`);
          if (vorher.attackers(b.ziel, ich).includes(b.angreifer)) fehler.push(`${b.angreifer} griff ${b.ziel} schon vor dem Zug an.`);
          if (!(ziel.type === "k" || WERT[ziel.type] >= 3)) fehler.push("Das Ziel ist ein Bauer; ein Abzugsangriff soll eine Figur oder den König treffen.");
        }
      }
      return ergebnis([b.angreifer, zug.to, b.ziel]);
    }
  }
  return ergebnis();
}

// ---------- Aufbau der Dateien ----------

const EMOJI = /\p{Extended_Pictographic}/u;

function saetze(text) {
  return String(text).split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
}
function woerter(satz) {
  return satz.split(/\s+/).filter(Boolean).length;
}

const SATZ_MAX_WOERTER = 18;

// Prüft eine geladene Lektion auf den vorgeschriebenen Aufbau. Gibt eine Liste von Fehlertexten zurück.
export function pruefeAufbau(l) {
  const f = [];
  const add = (t) => f.push(t);
  if (!l || typeof l !== "object") return ["Die Lektion ist kein Objekt."];
  if (typeof l.id !== "string" || !/^[a-z0-9-]+$/.test(l.id)) add('"id" fehlt oder enthält andere Zeichen als a-z, 0-9 und "-".');
  if (!BEREICHE.includes(l.bereich)) add(`"bereich" muss einer von ${BEREICHE.join(", ")} sein.`);
  if (typeof l.titel !== "string" || !l.titel.trim()) add('"titel" fehlt.');
  if (l.thema !== null && typeof l.thema !== "string") add('"thema" muss ein Lichess-Thema oder null sein.');
  if (typeof l.uebung !== "boolean") add('"uebung" (true oder false) fehlt.');
  if (!Array.isArray(l.beispiele)) add('"beispiele" fehlt.');
  if (!Array.isArray(l.bildschirme)) {
    add('"bildschirme" fehlt.');
    return f;
  }
  const n = l.bildschirme.length;
  const grenze = maxBildschirme(l.bereich, l.id);
  if (n < 1 || n > grenze) add(`Eine Lektion im Bereich ${l.bereich} hat 1 bis ${grenze} Bildschirme, diese hat ${n}.`);
  const arten = l.bildschirme.map((b) => b && b.art);
  arten.forEach((a) => {
    if (!BILDSCHIRM_ARTEN.includes(a)) add(`Unbekannte Art eines Bildschirms: "${a}".`);
  });
  // Reihenfolge: idee, beispiel, aufgabe, merksatz, ende (Teilmenge in dieser Reihenfolge). Beispiel und Aufgabe dürfen mehrfach vorkommen,
  // Idee, Merksatz und Ende höchstens einmal.
  const rang = arten.map((a) => BILDSCHIRM_ARTEN.indexOf(a));
  for (let i = 1; i < rang.length; i++) {
    const wiederholbar = arten[i] === "beispiel" || arten[i] === "aufgabe";
    if (rang[i] < rang[i - 1] || (rang[i] === rang[i - 1] && !wiederholbar)) add("Die Bildschirme müssen in der Reihenfolge Idee, Beispiel, Aufgabe, Merksatz, Ende stehen; nur Beispiel und Aufgabe dürfen mehrfach vorkommen.");
  }
  if (arten[arten.length - 1] !== "ende") add('Der letzte Bildschirm muss "ende" sein.');
  if (!arten.includes("idee") || !arten.includes("merksatz")) add("Idee und Merksatz dürfen nicht fehlen.");
  const bsp = Array.isArray(l.beispiele) ? l.beispiele : [];
  for (const b of l.bildschirme) {
    if (!b) continue;
    if (b.art === "idee") {
      const s = Array.isArray(b.text) ? b.text : [];
      if (s.length < 2 || s.length > 3) add("Die Idee besteht aus 2 bis 3 kurzen Sätzen.");
    }
    if (b.art === "merksatz") {
      if (typeof b.text !== "string" || saetze(b.text).length !== 1) add("Der Merksatz ist genau ein Satz.");
    }
    if (b.art === "beispiel" || b.art === "aufgabe") {
      const ex = bsp[b.beispiel];
      if (!Number.isInteger(b.beispiel) || !ex) add(`Bildschirm "${b.art}" verweist auf ein Beispiel, das es nicht gibt.`);
      else if (b.art === "aufgabe" && (!Array.isArray(ex.richtig) || !ex.richtig.length)) add(`Beispiel ${b.beispiel} wird als Aufgabe benutzt und braucht "richtig" (alle guten Züge).`);
    }
    if (b.art === "ende" && typeof l.uebung === "boolean" && b.uebung !== l.uebung) add('"ende.uebung" muss mit "uebung" der Lektion übereinstimmen.');
  }
  // Endspiel: mindestens zwei Aufgaben. Methoden-Lektionen zu Dame oder Turm (Übungsart grundmatt-...): jede Aufgabe nennt die Länge des schnellsten
  // Matts ("mattIn"), und die Aufgaben werden nicht leichter (die Länge wird nicht kürzer).
  if (l.bereich === "endspiel") {
    const aufgaben = l.bildschirme.filter((b) => b && b.art === "aufgabe");
    if (aufgaben.length < 2) add(`Eine Endspiel-Lektion hat mindestens zwei Aufgaben, diese hat ${aufgaben.length}.`);
    if (typeof l.uebungsart === "string" && l.uebungsart.startsWith("grundmatt-")) {
      const laengen = aufgaben.map((b) => (bsp[b.beispiel] || {}).mattIn);
      if (laengen.some((x) => !Number.isInteger(x) || x < 1)) add('Jede Aufgabe einer Grundmatt-Lektion braucht "mattIn" (Länge des schnellsten Matts, mindestens 1).');
      else for (let i = 1; i < laengen.length; i++) if (laengen[i] < laengen[i - 1]) add(`Die Aufgaben werden leichter statt schwerer: Matt in ${laengen[i - 1]}, danach Matt in ${laengen[i]}.`);
    }
  }
  bsp.forEach((ex, i) => {
    const wo = `Beispiel ${i}`;
    if (typeof ex.fen !== "string") add(`${wo}: "fen" fehlt.`);
    else {
      try {
        new Chess(ex.fen);
      } catch (e) {
        add(`${wo}: Stellung ungültig (${e.message}).`);
      }
    }
    if (typeof ex.zug !== "string") add(`${wo}: "zug" fehlt.`);
    if (!Array.isArray(ex.markiert) || !ex.markiert.length) add(`${wo}: "markiert" fehlt.`);
    if (typeof ex.erklaerung !== "string" || !ex.erklaerung.trim()) add(`${wo}: "erklaerung" fehlt.`);
    if (!ex.behauptung) add(`${wo}: "behauptung" fehlt.`);
  });
  // Sprache: kurze Sätze, keine Emojis.
  const alleTexte = [];
  for (const b of l.bildschirme) if (b) alleTexte.push(...(Array.isArray(b.text) ? b.text : b.text ? [b.text] : []), ...(b.aufgabe ? [b.aufgabe] : []));
  for (const ex of bsp) alleTexte.push(ex.erklaerung || "");
  alleTexte.push(l.titel || "");
  for (const t of alleTexte) {
    if (EMOJI.test(t)) add(`Text mit Emoji: "${t}"`);
    for (const s of saetze(t)) if (woerter(s) > SATZ_MAX_WOERTER) add(`Satz zu lang (${woerter(s)} Wörter, erlaubt ${SATZ_MAX_WOERTER}): "${s}"`);
  }
  return f;
}

// Prüft Behauptung und markierte Felder aller Beispiele (ohne Engine). Gibt je Beispiel { index, fehler }.
export function pruefeBeispieleOhneEngine(l) {
  return (l.beispiele || []).map((ex, index) => {
    const r = pruefeBehauptung(ex.fen, ex.zug, ex.behauptung);
    const fehler = [...r.fehler];
    // pattZug (optional): Ein anderer Zug dieser Stellung, der den Gegner patt setzt; die Erklärung darf ihn als Warnung nennen.
    if (ex.pattZug !== undefined) {
      try {
        const patt = spiele(ex.fen, ex.pattZug);
        if (!patt.chess.isStalemate()) fehler.push(`Der Zug ${ex.pattZug} setzt nicht patt.`);
        if (ex.pattZug === ex.zug) fehler.push("pattZug und zug sind derselbe Zug.");
      } catch (e) {
        fehler.push(`pattZug ${ex.pattZug} ist nicht legal.`);
      }
    }
    if (r.ok) {
      const soll = r.felder.join(",");
      const ist = [...new Set(ex.markiert || [])].sort().join(",");
      if (soll !== ist) fehler.push(`Markierte Felder (${ist}) passen nicht zu den betroffenen Figuren (${soll}).`);
    }
    return { index, fehler };
  });
}

// Alle legalen Züge, die sofort Matt setzen (UCI), sortiert.
export function mattZuege(fen) {
  const chess = new Chess(fen);
  const out = [];
  for (const z of chess.moves({ verbose: true })) {
    chess.move(z);
    if (chess.isCheckmate()) out.push(z.from + z.to + (z.promotion || ""));
    chess.undo();
  }
  return out.sort();
}

// Alle legalen Züge einer Stellung in UCI-Schreibweise.
export function legaleZuege(fen) {
  return new Chess(fen).moves({ verbose: true }).map((m) => m.from + m.to + (m.promotion || ""));
}
