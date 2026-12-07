// En passant im Spiel (390 px, Touch, echte Engine): Zielfelder, Entfernen des Bauern, Regelhinweis (an/aus), beide Farben,
// Computer spielt en passant, Zug zurück, Start aus FEN mit en-passant-Feld, Brett-Seite.
const { startServer, launch, newPage, tapMove, dragMove, reporter, squareCenter } = require("./lib.cjs");

const HINWEIS = "En passant: Der Bauer ist gerade zwei Felder gezogen. Du darfst ihn schlagen, als wäre er nur eins gezogen. Das geht nur jetzt, direkt nach seinem Zug.";

async function aktivSetzen(page, { farbe, startFen, zuege, zuruecknahme = false, stufe = 1 }) {
  await page.evaluate(async (x) => {
    const { store } = await import("./js/storage.js");
    const { neueAktive } = await import("./js/partie.js");
    const a = neueAktive({ modus: "fortsetzung", farbe: x.farbe, stufe: x.stufe, startFen: x.startFen, zuruecknahme: x.zuruecknahme, warnung: false });
    a.zuege = x.zuege || [];
    store.update((d) => {
      d.spielen.aktiv = a;
    });
  }, { farbe, startFen, zuege, zuruecknahme, stufe });
}
// Zuerst auf die Startseite, dann in den Lauf: Ein Sprung auf dieselbe Adresse würde die neue Partie nicht laden.
const oeffneLauf = async (page, url) => {
  if (!page.url().includes("index.html")) await page.goto(url + "index.html#/spielen");
  await page.evaluate(() => { location.hash = "#/spielen"; });
  await page.waitForTimeout(250);
  await page.evaluate(() => { location.hash = "#/spielen/lauf"; });
  await page.waitForSelector("#sp-lauf:not([hidden])");
  await page.waitForTimeout(600);
};
const warteAufZuege = async (page, n, ms = 40000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if ((await aktivZuege(page)).length >= n) return true;
    await page.waitForTimeout(150);
  }
  return false;
};
const feld = (page, f) => page.evaluate((f) => { const p = [...document.querySelectorAll("#sp-board piece")].find((e) => e.cgKey === f); return p ? p.className : null; }, f);
const hinweis = async (page) => {
  const el = page.locator("#sp-regelhinweis");
  return (await el.isVisible()) ? await el.textContent() : null;
};
const dests = (page) => page.evaluate(() => [...document.querySelectorAll("#sp-board square.move-dest, #sp-board square.oc")].map((s) => s.cgKey).sort());
const aktivZuege = (page) => page.evaluate(async () => (await import("./js/storage.js")).store.get().spielen.aktiv.zuege);

(async () => {
  const r = reporter("En passant im Spiel");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html#/spielen");
  await page.waitForTimeout(400);

  // --- Weiß: e5 gegen d5 (gerade gezogen), Computer = Schwarz ---
  const FEN_W = "rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3";
  await aktivSetzen(page, { farbe: "w", startFen: FEN_W });
  await oeffneLauf(page, url);
  r.check("Beim Start ist keine Zeile zu sehen", (await hinweis(page)) === null);
  const e5 = await squareCenter(page, "e5", "white", "#sp-board");
  await page.touchscreen.tap(e5.x, e5.y);
  await page.waitForTimeout(250);
  r.check("Bauer e5 gewählt: Zielfelder sind d6 und e6", JSON.stringify(await dests(page)) === JSON.stringify(["d6", "e6"]), JSON.stringify(await dests(page)));
  r.check("Die Zeile steht unter dem Brett, mit dem festen Text", (await hinweis(page)) === HINWEIS, await hinweis(page));
  const boardBox = await page.locator("#sp-board").boundingBox();
  const hinBox = await page.locator("#sp-regelhinweis").boundingBox();
  r.check("Die Zeile liegt unter dem Brett", hinBox.y >= boardBox.y + boardBox.height - 1, `${hinBox.y} / ${boardBox.y + boardBox.height}`);
  r.check("Seite läuft bei 390 px nicht über", await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  // anderes Feld wählen: Zeile weg
  const a2 = await squareCenter(page, "a2", "white", "#sp-board");
  await page.touchscreen.tap(a2.x, a2.y);
  await page.waitForTimeout(250);
  r.check("Anderen Bauern gewählt: Zeile verschwindet", (await hinweis(page)) === null);
  // Gegenprobe: der Bauer d2 (kein en passant)
  await page.touchscreen.tap(e5.x, e5.y);
  await page.waitForTimeout(250);
  r.check("Wieder e5 gewählt: Zeile erscheint", (await hinweis(page)) === HINWEIS);
  // Zug ausführen: Zeile weg, Bauer d5 entfernt, Bauer auf d6
  const d6 = await squareCenter(page, "d6", "white", "#sp-board");
  await page.touchscreen.tap(d6.x, d6.y);
  await page.waitForTimeout(300);
  r.check("Nach dem Zug verschwindet die Zeile", (await hinweis(page)) === null);
  r.check("Der geschlagene Bauer auf d5 ist weg, auf d6 steht ein weißer Bauer", (await feld(page, "d5")) === null && /white pawn/.test((await feld(page, "d6")) || ""), `${await feld(page, "d5")} / ${await feld(page, "d6")}`);
  r.check("Zug in der Liste gespeichert (e5d6)", (await aktivZuege(page))[0] === "e5d6");
  // Der Computer antwortet (kein Fehler)
  r.check("Der Computer hat geantwortet", await warteAufZuege(page, 2));

  // --- Ziehen (Drag) zeigt die Zeile auch ---
  await aktivSetzen(page, { farbe: "w", startFen: FEN_W });
  await oeffneLauf(page, url);
  {
    const client = await page.context().newCDPSession(page);
    const a = await squareCenter(page, "e5", "white", "#sp-board");
    const b = await squareCenter(page, "d6", "white", "#sp-board");
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: a.x, y: a.y }] });
    await page.waitForTimeout(40);
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }] });
    await page.waitForTimeout(40);
    const waehrend = await hinweis(page);
    await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: b.x, y: b.y }] });
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(300);
    r.check("Ziehen: Zeile erscheint beim Anfassen", waehrend === HINWEIS, String(waehrend));
    r.check("Ziehen: en passant ausgeführt, Zeile danach weg", (await aktivZuege(page))[0] === "e5d6" && (await hinweis(page)) === null);
  }

  // --- Schalter in den Einstellungen: aus ---
  await page.goto(url + "index.html#/einstellungen");
  await page.waitForSelector("#set-regelhinweise");
  r.check("Schalter 'Regelhinweise anzeigen' ist standardmäßig an, mindestens 44 px hoch", (await page.getAttribute("#set-regelhinweise", "aria-checked")) === "true" && (await page.locator("#set-regelhinweise").boundingBox()).height >= 44);
  await page.tap("#set-regelhinweise");
  r.check("Schalter aus gespeichert", await page.evaluate(async () => (await import("./js/storage.js")).store.get().einstellungen.regelhinweise === false));
  await aktivSetzen(page, { farbe: "w", startFen: FEN_W });
  await oeffneLauf(page, url);
  await page.touchscreen.tap(e5.x, e5.y);
  await page.waitForTimeout(250);
  r.check("Bei ausgeschaltetem Schalter erscheint keine Zeile (Zielfelder trotzdem da)", (await hinweis(page)) === null && (await dests(page)).includes("d6"));
  await page.goto(url + "index.html#/einstellungen");
  await page.tap("#set-regelhinweise");
  r.check("Schalter wieder an", await page.evaluate(async () => (await import("./js/storage.js")).store.get().einstellungen.regelhinweise === true));

  // --- Schwarz: Spieler schwarz, d4 gegen e4 (gerade gezogen) ---
  const FEN_S = "rnbqkbnr/ppp2ppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3";
  await aktivSetzen(page, { farbe: "b", startFen: FEN_S });
  await oeffneLauf(page, url);
  const d4 = await squareCenter(page, "d4", "black", "#sp-board");
  await page.touchscreen.tap(d4.x, d4.y);
  await page.waitForTimeout(250);
  r.check("Schwarz (Brett gedreht): Zielfelder von d4 sind d3 und e3", JSON.stringify(await dests(page)) === JSON.stringify(["d3", "e3"]), JSON.stringify(await dests(page)));
  r.check("Schwarz: Zeile erscheint", (await hinweis(page)) === HINWEIS);
  const e3 = await squareCenter(page, "e3", "black", "#sp-board");
  await page.touchscreen.tap(e3.x, e3.y);
  await page.waitForTimeout(300);
  r.check("Schwarz: Bauer e4 entfernt, schwarzer Bauer auf e3, Zeile weg", (await feld(page, "e4")) === null && /black pawn/.test((await feld(page, "e3")) || "") && (await hinweis(page)) === null, `${await feld(page, "e4")} / ${await feld(page, "e3")}`);

  // --- Nicht direkt danach: keine Zeile ---
  const FEN_SPAET = "rnbqkbnr/1pp1pppp/p7/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3"; // Doppelschritt war nicht der letzte Zug
  await aktivSetzen(page, { farbe: "w", startFen: FEN_SPAET });
  await oeffneLauf(page, url);
  await page.touchscreen.tap(e5.x, e5.y);
  await page.waitForTimeout(250);
  r.check("Ohne en-passant-Feld: Zielfeld d6 fehlt, keine Zeile", !(await dests(page)).includes("d6") && (await hinweis(page)) === null);

  // --- Fesselung auf der Reihe: kein en passant, keine Zeile ---
  await aktivSetzen(page, { farbe: "w", startFen: "7k/8/8/KPp4r/8/8/8/8 w - c6 0 1" });
  await oeffneLauf(page, url);
  const b5 = await squareCenter(page, "b5", "white", "#sp-board");
  await page.touchscreen.tap(b5.x, b5.y);
  await page.waitForTimeout(250);
  r.check("Fesselung auf der Reihe: kein Zielfeld c6, keine Zeile", !(await dests(page)).includes("c6") && (await hinweis(page)) === null && (await dests(page)).includes("b6"), JSON.stringify(await dests(page)));

  // --- Computer als Gegner: spielt en passant (Schwarz = Spieler, Computer Weiß) ---
  await aktivSetzen(page, { farbe: "b", startFen: "7k/3p4/8/4P3/8/8/6K1/8 b - - 0 1", stufe: 6 });
  await oeffneLauf(page, url);
  await dragMove(page, "d7", "d5", "black", "#sp-board"); // gegen den Rat: Doppelschritt
  await warteAufZuege(page, 2);
  const zz = await aktivZuege(page);
  r.check("Der Computer (Weiß) schlägt en passant (e5d6)", zz[0] === "d7d5" && zz[1] === "e5d6", JSON.stringify(zz));
  r.check("Auf dem Brett fehlt der Bauer d5, ein weißer Bauer steht auf d6", (await feld(page, "d5")) === null && /white pawn/.test((await feld(page, "d6")) || ""));

  // --- Zug zurück nach en passant des Computers ---
  await aktivSetzen(page, { farbe: "w", startFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", zuege: ["e2e4", "a7a6", "e4e5", "d7d5", "e5d6", "g8f6"], zuruecknahme: true });
  await oeffneLauf(page, url);
  r.check("Vor 'Zug zurück': Bauer d6 steht, d5 leer", /white pawn/.test((await feld(page, "d6")) || "") && (await feld(page, "d5")) === null);
  await page.tap("#sp-btn-zurueck");
  await page.waitForTimeout(500);
  r.check("Nach 'Zug zurück' steht der schwarze Bauer wieder auf d5, en passant geht wieder", /black pawn/.test((await feld(page, "d5")) || "") && (await aktivZuege(page)).length === 4);
  await page.touchscreen.tap(e5.x, e5.y);
  await page.waitForTimeout(250);
  r.check("Nach 'Zug zurück': Zeile erscheint wieder", (await hinweis(page)) === HINWEIS);

  // --- Im Brett ansehen (Brett-Seite mit PGN) ---
  await page.goto(url + "index.html#/brett");
  await page.waitForTimeout(400);
  const ok = await page.evaluate(async () => {
    const m = await import("./js/pages/brett.js");
    const n = m.ladePgn('[SetUp "1"]\n[FEN "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"]\n\n1. e4 a6 2. e5 d5 3. exd6 *');
    return n;
  });
  await page.waitForTimeout(300);
  r.check("Brett: PGN mit exd6 wird geladen (5 Halbzüge)", ok === 5);
  await page.tap("#btn-forward").catch(() => {});
  const fenEnde = await page.evaluate(() => document.getElementById("fen-input").value);
  // zum Ende vorblättern
  for (let i = 0; i < 6; i++) await page.locator("#btn-forward").tap({ force: true }).catch(() => {});
  await page.waitForTimeout(200);
  const fenSpaeter = await page.evaluate(() => document.getElementById("fen-input").value);
  r.check("Brett: Endstellung hat den Bauern auf d6 und kein d5", fenSpaeter.startsWith("rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR"), fenSpaeter + " | " + fenEnde);
  const liste = await page.evaluate(() => document.getElementById("move-list").textContent);
  r.check("Brett: Zugliste zeigt exd6", /exd6/.test(liste), liste);
  // Brett-Seite: FEN mit en-passant-Feld laden, en passant ziehen
  await page.fill("#fen-input", FEN_W);
  await page.tap("#btn-fen-load");
  await page.waitForTimeout(300);
  await tapMove(page, "e5", "d6");
  const fenBrett = await page.inputValue("#fen-input");
  r.check("Brett: FEN mit en-passant-Feld, en passant per Tippen", fenBrett.startsWith("rnbqkbnr/1pp1pppp/p2P4/8/8/8/PPPP1PPP/RNBQKBNR"), fenBrett);

  r.check("Keine Konsolenfehler", page.__errors.length === 0, page.__errors.join(" | "));
  await browser.close();
  server.close();
  r.done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
