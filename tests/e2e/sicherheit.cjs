// Sicherheits-Check: Aufgabe A (Figuren antippen), Aufgabe B (Zug wählen), Rückmeldung am Brett, "7 von 10", Lernstand, andere Stellungen im
// nächsten Durchgang, Stellungen aus eigenen Partien, echte Daten. 390 x 844, Touch.
const { startServer, launch, newPage, reporter, squareCenter } = require("./lib.cjs");

const FEN = "4k3/8/8/8/8/r1N5/8/4K3 w - - 0 1"; // Springer c3 ist ungedeckt und vom Turm a3 angegriffen
const POOL = (n) => JSON.stringify({ version: 1, quelle: "Test", stellungen: Array.from({ length: n }, (_, i) => ({ id: "t" + i, fen: FEN, schwierigkeit: 1 + (i % 3), gefahr: 1, b: true })) });

const text = (page, id) => page.evaluate((i) => document.getElementById(i).textContent.trim(), id);
const ueberlauf = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
const klein = (page) => page.evaluate(() => [...document.querySelectorAll("#page-sicherheit button, #page-sicherheit a")].filter((e) => e.offsetParent).filter((e) => { const b = e.getBoundingClientRect(); return b.width < 44 || b.height < 44; }).map((e) => e.id || e.textContent.trim()));
// Chessground zeichnet die Formen mit festen Farben: grün #15781B, rot #882020, gelb #e68f00, blau #003088.
const FARBE = { "#15781B": "green", "#882020": "red", "#e68f00": "yellow", "#003088": "blue" };
const formen = (page) => page.evaluate((farbe) => [...document.querySelectorAll("#si-board svg line, #si-board svg circle")].map((e) => farbe[e.getAttribute("stroke")] || e.getAttribute("stroke") || "?"), FARBE);
const lernstand = (page) => page.evaluate(async () => JSON.parse(JSON.stringify((await import("./js/storage.js")).store.get().lernen)));

async function tippeFeld(page, feld) {
  const p = await squareCenter(page, feld, "white", "#si-board");
  await page.touchscreen.tap(p.x, p.y);
  await page.waitForTimeout(120);
}
const art = (page) => page.evaluate(() => (document.getElementById("si-optionen").hidden ? "A" : "B"));

(async () => {
  const r = reporter("Sicherheits-Check");
  const { server, url } = await startServer(0, { "/data/lektionen/sicherheit.json": { type: "application/json", body: POOL(24) } });
  const browser = await launch();
  const { page } = await newPage(browser);
  const errors = page.__errors;

  await page.goto(url + "index.html#/lernen/mittelspiel/sicherheit");
  await page.waitForSelector("#si-start:not([hidden])");
  r.check("Startseite: Kopfzeile 'Sicherheits-Check', Zurück zum Mittelspiel, Reiter Lernen, ein Hauptknopf", (await text(page, "app-titel")) === "Sicherheits-Check" && (await page.getAttribute("#btn-zurueck", "href")) === "#/lernen/mittelspiel" && (await page.getAttribute("#tab-lernen", "aria-current")) === "page" && (await page.locator("#page-sicherheit .btn-haupt:visible").count()) === 1);
  r.check("noch kein Durchgang: ruhiger Hinweis", /Noch kein Durchgang/.test(await text(page, "si-zuletzt")));
  await page.tap("#si-start-btn");
  await page.waitForSelector("#si-lauf:not([hidden])");

  const ergebnisse = [];
  for (let i = 0; i < 10; i++) {
    const a = await art(page);
    const kopf = await text(page, "si-fortschritt");
    if (i === 0) {
      r.check("Aufgabe 1 von 10, Aufgabe A, Brett quadratisch, Weiß am Zug", kopf === "Aufgabe 1 von 10" && a === "A" && /Du bist am Zug: Weiß/.test(await text(page, "si-seite")) && (await page.evaluate(() => { const b = document.getElementById("si-board").getBoundingClientRect(); return Math.round(b.width) === Math.round(b.height) && b.width >= 380; })));
      r.check("die Frage steht da und nennt die Regel (ohne Verlust, Bauern zählen nicht)", /ohne etwas zu verlieren/.test(await text(page, "si-frage")) && /Bauern zählen hier nicht/.test(await text(page, "si-frage")));
      // Antippen: König und gegnerische Figur zählen nicht, Springer wird markiert und wieder abgewählt
      await tippeFeld(page, "e1");
      await tippeFeld(page, "a3");
      r.check("König und gegnerische Figur lassen sich nicht anwählen", (await formen(page)).length === 0);
      await tippeFeld(page, "c3");
      const marke = (await formen(page)).length;
      await tippeFeld(page, "c3");
      r.check("ein Tipp wählt die Figur an, der zweite wieder ab", marke === 1 && (await formen(page)).length === 0, String(marke));
      r.check("kein Überlauf, Tippflächen mindestens 44 px", !(await ueberlauf(page)) && (await klein(page)).length === 0, JSON.stringify(await klein(page)));
    }
    const richtigGeben = i < 7;
    if (a === "A") {
      if (richtigGeben) await tippeFeld(page, "c3");
      await page.tap("#si-fertig");
      await page.waitForTimeout(150);
      const m = await text(page, "si-rueckmeldung");
      const f = await formen(page);
      if (i === 0) r.check("A richtig: 'Richtig.', der Springer auf c3 ist als in Gefahr erklärt, grüner Ring", /^Richtig\./.test(m) && /Springer auf c3 war in Gefahr \(ungedeckt\)/.test(m) && f.includes("green"), m + " " + f);
      if (i === 8) r.check("A falsch: 'Nicht ganz.', der übersehene Springer ist gelb markiert", /^Nicht ganz\./.test(m) && f.includes("yellow"), m + " " + f);
    } else {
      const opts = await page.evaluate(() => [...document.querySelectorAll(".si-option")].map((b) => b.textContent.trim()));
      if (i === 1) r.check("B: drei verschiedene Züge zur Auswahl, einer ist 'Der Turm auf a3 schlägt den Springer auf c3.'", opts.length === 3 && new Set(opts).size === 3 && opts.includes("Der Turm auf a3 schlägt den Springer auf c3."), JSON.stringify(opts));
      const richtigIdx = opts.indexOf("Der Turm auf a3 schlägt den Springer auf c3.");
      const wahl = richtigGeben ? richtigIdx : (richtigIdx + 1) % 3;
      await page.locator(".si-option").nth(wahl).tap();
      await page.waitForTimeout(150);
      const m = await text(page, "si-rueckmeldung");
      const f = await formen(page);
      if (i === 1) r.check("B richtig: 'Richtig.' mit der Drohung, grüner Pfeil, Auswahl gesperrt", /^Richtig\. Der Turm auf a3 schlägt den Springer auf c3\./.test(m) && f.includes("green") && (await page.locator(".si-option:disabled").count()) === 3, m + " " + f);
      if (i === 7) r.check("B falsch: 'Nicht ganz. Die Drohung war: ...', grüner und roter Pfeil", /^Nicht ganz\. Die Drohung war: Der Turm auf a3 schlägt den Springer auf c3\./.test(m) && f.includes("green") && f.includes("red"), m + " " + f);
    }
    ergebnisse.push(a);
    await page.tap("#si-weiter");
    await page.waitForTimeout(100);
  }
  r.check("Aufgaben wechseln zwischen A und B", ergebnisse.join("") === "ABABABABAB", ergebnisse.join(""));
  await page.waitForSelector("#si-ende:not([hidden])");
  r.check("Ergebnis ruhig als '7 von 10'", (await text(page, "si-ergebnis")) === "7 von 10");
  const l = await lernstand(page);
  r.check("Lernstand: Durchgang mit 7 von 10 und den Ids der zehn Stellungen gespeichert", l.sicherheit.length === 1 && l.sicherheit[0].richtig === 7 && l.sicherheit[0].von === 10 && l.sicherheit[0].ids.length === 10 && new Set(l.sicherheit[0].ids).size === 10);
  r.check("kein Überlauf, Tippflächen mindestens 44 px (Ende), ein Hauptknopf", !(await ueberlauf(page)) && (await klein(page)).length === 0 && (await page.locator("#page-sicherheit .btn-haupt:visible").count()) === 1);
  await page.tap("#si-nochmal");
  await page.waitForSelector("#si-lauf:not([hidden])");
  const ids1 = l.sicherheit[0].ids;
  // zweiten Durchgang schnell durchspielen (alles gleich beantworten)
  for (let i = 0; i < 10; i++) {
    if ((await art(page)) === "A") await page.tap("#si-fertig");
    else await page.locator(".si-option").first().tap();
    await page.tap("#si-weiter");
  }
  await page.waitForSelector("#si-ende:not([hidden])");
  const l2 = await lernstand(page);
  r.check("zweiter Durchgang: andere Stellungen als der erste (genug im Vorrat)", l2.sicherheit.length === 2 && l2.sicherheit[1].ids.every((id) => !ids1.includes(id)));
  // Zurück zum Mittelspiel: Status
  await page.tap("#page-sicherheit a.btn-link-quiet");
  await page.waitForSelector("#bereich-schritte .schritt");
  r.check("Mittelspiel: 'Sicherheits-Check' zuerst, Status zeigt das letzte Ergebnis, Schritt gilt als erledigt", /^Sicherheits-Check\s+Zuletzt: \d+ von 10/.test(await text(page, "bereich-schritte")) && (await page.evaluate(() => !document.querySelector('.schritt[data-schritt="sicherheit"][data-empfohlen]'))));
  r.check("Karte Mittelspiel zeigt den Stand", await page.evaluate(() => /Schritten erledigt/.test(document.getElementById("bereich-stand").textContent)));

  // ---- Neuladen: Ergebnis bleibt ----
  await page.reload();
  await page.waitForSelector("#bereich-schritte .schritt");
  r.check("nach Neuladen: der Lernstand ist noch da", /Zuletzt: \d+ von 10/.test(await text(page, "bereich-schritte")));
  await page.evaluate(() => (location.hash = "#/lernen/mittelspiel/sicherheit"));
  await page.waitForSelector("#si-start:not([hidden])");
  r.check("Startseite nennt die letzten Durchgänge", /Letzte Durchgänge: \d+ von 10, 7 von 10|Letzte Durchgänge: 7 von 10, \d+ von 10/.test(await text(page, "si-zuletzt")) || /Letzte Durchgänge/.test(await text(page, "si-zuletzt")));
  r.check("keine Skriptfehler", errors.length === 0, errors.join(" | "));
  await browser.close();
  server.close();

  // ---- Echte Daten und eine eigene Partie ----
  const s2 = await startServer();
  const b2 = await launch();
  const { page: p2 } = await newPage(b2);
  const e2 = p2.__errors;
  await p2.goto(s2.url + "index.html#/lernen/mittelspiel/sicherheit");
  await p2.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    store.update((d) => {
      d.spielen.partien = [{ id: "p-eigen", datum: new Date().toISOString(), modus: "partie", farbe: "w", stufe: 2, stufenversion: 2, ausgang: "verloren", grund: "Matt", zuege: 8, pgn: "1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. d3 d6 6. Bg5 Bg4 7. Nc3 h6 8. a3 a6", warnung: false }];
    });
  });
  await p2.reload();
  await p2.waitForSelector("#si-start:not([hidden])");
  await p2.tap("#si-start-btn");
  await p2.waitForSelector("#si-lauf:not([hidden])");
  const koepfe = [];
  const arten = [];
  const schwierig = [];
  for (let i = 0; i < 10; i++) {
    koepfe.push(await text(p2, "si-fortschritt"));
    arten.push(await art(p2));
    if (arten[i] === "A") await p2.tap("#si-fertig");
    else await p2.locator(".si-option").first().tap();
    await p2.waitForTimeout(60);
    await p2.tap("#si-weiter");
  }
  await p2.waitForSelector("#si-ende:not([hidden])");
  r.check("echte Daten: zehn Aufgaben ohne Fehler durchgespielt, Ergebnis als 'x von 10'", /^\d+ von 10$/.test(await text(p2, "si-ergebnis")) && koepfe.length === 10 && e2.length === 0, e2.join(" | "));
  r.check("Stellungen aus der eigenen Partie sind dabei ('aus deiner Partie')", koepfe.filter((k) => /aus deiner Partie/.test(k)).length >= 1, koepfe.join(" / "));
  const ld = await lernstand(p2);
  r.check("echte Daten: zehn verschiedene Stellungen gespeichert", ld.sicherheit[0].ids.length === 10 && new Set(ld.sicherheit[0].ids).size === 10);
  void arten;
  void schwierig;
  await b2.close();
  s2.server.close();
  r.done();
})();
