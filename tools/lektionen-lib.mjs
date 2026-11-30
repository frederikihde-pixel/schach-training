// Prüfung der Lektionen (ohne Engine): Aufbau der Dateien und die Behauptungen zu den Beispielen.
// Jede Behauptung wird aus der Stellung berechnet (chess.js), nicht geglaubt. Der Aufbau der Dateien steht in docs/LEKTIONEN.md.
import { Chess } from "../vendor/chess.js/chess.js";
import { zielDesZuges } from "../js/eroeffnung.js";

export const BEREICHE = ["eroeffnung", "mittelspiel", "endspiel"];
export const BILDSCHIRM_ARTEN = ["idee", "beispiel", "aufgabe", "merksatz", "ende"];
export const MAX_BILDSCHIRME = 5;
export const BEHAUPTUNGEN = ["matt_in_1", "matt_in_2", "ungedeckt", "gabel", "fesselung", "spiess", "abzugsangriff", "opposition", "ziel"];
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

// ---------- Behauptungen ----------

// Ergebnis: { ok, fehler: [Text], felder: [Felder der betroffenen Figuren] }
export function pruefeBehauptung(fen, uci, b) {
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
      // Der ziehende Spieler hat die Opposition.
      const k1 = koenigFeld(nachher, ich);
      const k2 = koenigFeld(nachher, er);
      const linie = dazwischen(k1, k2);
      if (!linie || linie.art !== "gerade" || linie.felder.length !== 1) fehler.push("Die Könige stehen sich nicht mit genau einem Feld Abstand auf einer Reihe oder Linie gegenüber.");
      if (zug.piece !== "k") fehler.push("Die Opposition entsteht hier durch einen Königszug.");
      return ergebnis([k1, k2]);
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
  if (n < 1 || n > MAX_BILDSCHIRME) add(`Eine Lektion hat 1 bis ${MAX_BILDSCHIRME} Bildschirme, diese hat ${n}.`);
  const arten = l.bildschirme.map((b) => b && b.art);
  arten.forEach((a) => {
    if (!BILDSCHIRM_ARTEN.includes(a)) add(`Unbekannte Art eines Bildschirms: "${a}".`);
  });
  // Reihenfolge: idee, beispiel, aufgabe, merksatz, ende (Teilmenge in dieser Reihenfolge, jede Art höchstens einmal).
  const rang = arten.map((a) => BILDSCHIRM_ARTEN.indexOf(a));
  for (let i = 1; i < rang.length; i++) if (rang[i] <= rang[i - 1]) add("Die Bildschirme müssen in der Reihenfolge Idee, Beispiel, Aufgabe, Merksatz, Ende stehen, jeder höchstens einmal.");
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
