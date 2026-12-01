// Eröffnung: Bereichsseite (Schritte, Hinweis auf das spätere Eröffnungssystem), Übung "Gute Entwicklungszüge" (zehn Stellungen, richtig und falsch,
// Satz zum Ziel des Zuges, Rückmeldung am Brett, "7 von 10", Lernstand, Stand), echte Daten. 390 x 844, Touch.
const { startServer, launch, newPage, reporter, tapMove } = require("./lib.cjs");
const fs = require("fs");
const path = require("path");

const ECHT = JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/lektionen/eroeffnung.json"), "utf8")).stellungen;
const P1 = "rnbqkb1r/pppp1ppp/4pn2/8/8/2N2N2/PPPPPPPP/R1BQKB1R w KQkq - 2 3"; // richtig: e2e4
const P2 = "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2"; // richtig: g1f3
const pool = (fen, richtig, n, spielbar = []) => JSON.stringify({ version: 2, quelle: "Test", toleranz: 40, toleranzMax: 60, stellungen: Array.from({ length: n }, (_, i) => ({ id: "t" + i, fen, ply: 3, linie: "", beste: richtig[0], bewertung: 0, toleranz: 40, richtig, spielbar })) });

const text = (page, id) => page.evaluate((i) => document.getElementById(i).textContent.trim(), id);
const ueberlauf = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
const klein = (page) => page.evaluate(() => [...document.querySelectorAll("#page-entwicklung button, #page-entwicklung a")].filter((e) => e.offsetParent).filter((e) => { const b = e.getBoundingClientRect(); return b.width < 44 || b.height < 44; }).map((e) => e.id || e.textContent.trim()));
const FARBE = { "#15781B": "green", "#882020": "red", "#e68f00": "yellow", "#003088": "blue" };
const formen = (page) => page.evaluate((farbe) => [...document.querySelectorAll("#en-board svg line, #en-board svg circle")].map((e) => farbe[e.getAttribute("stroke")] || e.getAttribute("stroke") || "?"), FARBE);
const lernstand = (page) => page.evaluate(async () => JSON.parse(JSON.stringify((await import("./js/storage.js")).store.get().lernen)));

async function seite(url, body) {
  const srv = await startServer(0, { "/data/lektionen/eroeffnung.json": { type: "application/json", body } });
  const browser = await launch();
  const { page } = await newPage(browser);
  return { srv, browser, page };
}

(async () => {
  const r = reporter("Eröffnung: Gute Entwicklungszüge");

  // ---- Bereichsseite und Übung mit bekannten Stellungen ----
  let { srv, browser, page } = await seite(null, pool(P1, ["e2e4"], 24));
  const errors = page.__errors;
  await page.goto(srv.url + "index.html#/lernen/eroeffnung");
  await page.waitForSelector("#bereich-schritte .schritt");
  const schritte = await page.evaluate(() => [...document.querySelectorAll("#bereich-schritte .schritt")].map((b) => b.textContent.replace(/\s+/g, " ").trim()));
  r.check("Eröffnung: Die drei Ziele (Lektion), Typische Fehler (Lektion), Gute Entwicklungszüge (Übung), alle 'neu'", JSON.stringify(schritte) === JSON.stringify(["Die drei Ziele, Lektion neu", "Typische Fehler in der Eröffnung, Lektion neu", "Gute Entwicklungszüge, Übung neu"]), JSON.stringify(schritte));
  r.check("Hinweis: ein festes Eröffnungssystem folgt später", /Ein festes Eröffnungssystem folgt später\./.test(await text(page, "bereich-hinweis")));
  r.check("Hauptknopf: Weiter: Die drei Ziele, Lektion", (await text(page, "bereich-weiter")) === "Weiter: Die drei Ziele, Lektion");
  await page.tap('.schritt[data-schritt="entwicklung"]');
  await page.waitForSelector("#en-start:not([hidden])");
  r.check("Übung: Kopfzeile 'Gute Entwicklungszüge', Zurück zur Eröffnung, noch nichts geübt, ein Hauptknopf", (await text(page, "app-titel")) === "Gute Entwicklungszüge" && (await page.getAttribute("#btn-zurueck", "href")) === "#/lernen/eroeffnung" && /Noch keine Entwicklungszüge/.test(await text(page, "en-zuletzt")) && (await page.locator("#page-entwicklung .btn-haupt:visible").count()) === 1);
  await page.tap("#en-start-btn");
  await page.waitForSelector("#en-lauf:not([hidden])");

  const ids1 = [];
  for (let i = 0; i < 10; i++) {
    const ids = await page.evaluate(() => document.getElementById("en-board").dataset.id);
    ids1.push(ids);
    if (i === 0) {
      r.check("Aufgabe 1 von 10, Weiß am Zug, Brett quadratisch, Frage steht da", (await text(page, "en-fortschritt")) === "Aufgabe 1 von 10" && /Weiß/.test(await text(page, "en-seite")) && /Finde einen guten Eröffnungszug/.test(await text(page, "en-frage")) && (await page.evaluate(() => { const b = document.getElementById("en-board").getBoundingClientRect(); return Math.round(b.width) === Math.round(b.height) && b.width >= 380; })));
      r.check("kein Überlauf, Tippflächen mindestens 44 px", !(await ueberlauf(page)) && (await klein(page)).length === 0);
    }
    if (i < 7) {
      await tapMove(page, "e2", "e4", "white", "#en-board");
      await page.waitForTimeout(250);
      const m = await text(page, "en-rueckmeldung");
      if (i === 0) r.check("richtig: 'Richtig. Mitte: Der Bauer besetzt ein Mittelfeld.', grüner Pfeil, Weiter da", m === "Richtig. Mitte: Der Bauer besetzt ein Mittelfeld." && (await formen(page)).join() === "green" && (await page.isVisible("#en-weiter")), m + " " + (await formen(page)));
    } else {
      await tapMove(page, "c3", "b5", "white", "#en-board");
      await page.waitForTimeout(250);
      const m = await text(page, "en-rueckmeldung");
      if (i === 7) r.check("nicht gut: 'Nicht ganz. Gut wäre zum Beispiel: e4 (Mitte).', ohne Satz zum eigenen Zug, roter und grüner Pfeil", m === "Nicht ganz. Gut wäre zum Beispiel: e4 (Mitte)." && !/keinem der drei Ziele/.test(m) && (await formen(page)).sort().join() === "green,red", m + " " + (await formen(page)));
    }
    await page.tap("#en-weiter");
    await page.waitForTimeout(80);
  }
  await page.waitForSelector("#en-ende:not([hidden])");
  r.check("Ergebnis ruhig als '7 von 10'", (await text(page, "en-ergebnis")) === "7 von 10");
  const l = await lernstand(page);
  r.check("Lernstand: zehn Antworten für 'entwicklung', 7 richtig, mit den Ids der Stellungen", l.uebungen.entwicklung.length === 10 && l.uebungen.entwicklung.filter((x) => x.ok).length === 7 && l.uebungen.entwicklung.every((x) => /^t\d+$/.test(x.id)) && new Set(ids1).size === 10);
  r.check("kein Überlauf, Tippflächen mindestens 44 px, ein Hauptknopf (Ende)", !(await ueberlauf(page)) && (await klein(page)).length === 0 && (await page.locator("#page-entwicklung .btn-haupt:visible").count()) === 1);
  await page.tap("#en-nochmal");
  await page.waitForSelector("#en-lauf:not([hidden])");
  const ids2 = [];
  for (let i = 0; i < 10; i++) {
    ids2.push(await page.evaluate(() => document.getElementById("en-board").dataset.id));
    await tapMove(page, "e2", "e4", "white", "#en-board");
    await page.tap("#en-weiter");
    await page.waitForTimeout(60);
  }
  await page.waitForSelector("#en-ende:not([hidden])");
  r.check("zweiter Durchgang: andere Stellungen als die zehn letzten Antworten (genug im Vorrat)", ids2.every((id) => !ids1.includes(id)), ids1.join() + " / " + ids2.join());
  await page.tap("#page-entwicklung a.btn-link-quiet");
  await page.waitForSelector("#bereich-schritte .schritt");
  const nach = await text(page, "bereich-schritte");
  r.check("Eröffnung: 'Gute Entwicklungszüge, Übung: 10 von 10' und die Übung gilt als erledigt (Empfehlung geht weiter)", /Gute Entwicklungszüge, Übung\s+Übung: 10 von 10/.test(nach) && (await text(page, "bereich-weiter")) === "Weiter: Die drei Ziele, Lektion");
  r.check("Stand der Bereichsseite: '1 von 3 Schritten erledigt'", (await text(page, "bereich-stand")) === "1 von 3 Schritten erledigt");
  await page.goto(srv.url + "index.html#/fortschritt");
  await page.waitForSelector("#fl-liste .fl-zeile");
  await page.waitForTimeout(300);
  const zeile = await page.evaluate(() => document.querySelector("#fl-liste .fl-zeile").textContent.replace(/\s+/g, " ").trim());
  r.check("Fortschritt: Eröffnung zeigt die Trefferquote der Entwicklungszüge (letzte 10)", /^Eröffnung\s*1 von 3 Schritten erledigt\. Entwicklungszüge: 100 Prozent richtig \(10 von 10\)\.$/.test(zeile), zeile);
  r.check("keine Skriptfehler", errors.length === 0, errors.join(" | "));
  await browser.close();
  srv.server.close();

  // ---- Falscher Entwicklungszug: Satz zur Entwicklung ----
  ({ srv, browser, page } = await seite(null, pool(P2, ["g1f3"], 12)));
  await page.goto(srv.url + "index.html#/lernen/eroeffnung/entwicklung");
  await page.waitForSelector("#en-start:not([hidden])");
  await page.tap("#en-start-btn");
  await page.waitForSelector("#en-lauf:not([hidden])");
  await tapMove(page, "f1", "c4", "white", "#en-board");
  await page.waitForTimeout(250);
  const m2 = await text(page, "en-rueckmeldung");
  r.check("Zug dient der Entwicklung, ist aber nicht in der Liste (zu schwach): 'Nicht ganz. Gut wäre zum Beispiel: Sf3 (Entwicklung).', rot und grün", m2 === "Nicht ganz. Gut wäre zum Beispiel: Sf3 (Entwicklung)." && (await formen(page)).sort().join() === "green,red", m2 + " " + (await formen(page)));
  await page.tap("#en-weiter");
  await tapMove(page, "g1", "f3", "white", "#en-board");
  await page.waitForTimeout(250);
  r.check("richtiger Entwicklungszug: 'Richtig. Entwicklung: Der Springer verlässt die Grundreihe.'", (await text(page, "en-rueckmeldung")) === "Richtig. Entwicklung: Der Springer verlässt die Grundreihe.");

  // ---- Spielbar, aber ohne Ziel: gelb und grün, kein 'Richtig.' ----
  await browser.close();
  srv.server.close();
  ({ srv, browser, page } = await seite(null, pool(P1, ["e2e4"], 12, ["a2a3"])));
  await page.goto(srv.url + "index.html#/lernen/eroeffnung/entwicklung");
  await page.waitForSelector("#en-start:not([hidden])");
  await page.tap("#en-start-btn");
  await page.waitForSelector("#en-lauf:not([hidden])");
  await tapMove(page, "a2", "a3", "white", "#en-board");
  await page.waitForTimeout(250);
  const m3 = await text(page, "en-rueckmeldung");
  r.check("spielbar, ohne Ziel: 'Nicht ganz. Der Zug ist spielbar, dient aber keinem der drei Ziele. Gut wäre zum Beispiel: e4 (Mitte).', gelb und grün", m3 === "Nicht ganz. Der Zug ist spielbar, dient aber keinem der drei Ziele. Gut wäre zum Beispiel: e4 (Mitte)." && (await formen(page)).sort().join() === "green,yellow", m3 + " " + (await formen(page)));
  r.check("spielbar zählt nicht als richtig, 'Richtig.' steht nie zusammen mit 'keinem der drei Ziele'", !/^Richtig\./.test(m3) && (await page.evaluate(async () => { const u = (await import("./js/storage.js")).store.get().lernen.uebungen.entwicklung; return u.length === 1 && u[0].ok === false; })));
  r.check("kein Überlauf, Tippflächen mindestens 44 px (Rückmeldung)", !(await ueberlauf(page)) && (await klein(page)).length === 0);
  r.check("keine Skriptfehler (zweite Seite)", page.__errors.length === 0, page.__errors.join(" | "));
  await browser.close();
  srv.server.close();

  // ---- Echte Daten: zehn Stellungen, jeweils ein richtiger Zug ----
  const s3 = await startServer();
  const b3 = await launch();
  const { page: p3 } = await newPage(b3);
  await p3.goto(s3.url + "index.html#/lernen/eroeffnung/entwicklung");
  await p3.waitForSelector("#en-start:not([hidden])");
  await p3.tap("#en-start-btn");
  await p3.waitForSelector("#en-lauf:not([hidden])");
  const gesehen = [];
  let ok = 0;
  for (let i = 0; i < 10; i++) {
    const info = await p3.evaluate(() => ({ id: document.getElementById("en-board").dataset.id, seite: document.getElementById("en-seite").textContent }));
    const st = ECHT.find((x) => x.id === info.id);
    gesehen.push(st.ply);
    const farbe = /Schwarz/.test(info.seite) ? "black" : "white";
    const u = st.richtig[0];
    await tapMove(p3, u.slice(0, 2), u.slice(2, 4), farbe, "#en-board");
    await p3.waitForTimeout(200);
    if (/^Richtig\./.test(await text(p3, "en-rueckmeldung"))) ok += 1;
    await p3.tap("#en-weiter");
  }
  await p3.waitForSelector("#en-ende:not([hidden])");
  r.check("echte Daten: zehn Aufgaben, immer einen richtigen Zug gespielt: '10 von 10', Halbzüge aufsteigend", ok === 10 && (await text(p3, "en-ergebnis")) === "10 von 10" && JSON.stringify(gesehen) === JSON.stringify([...gesehen].sort((a, b) => a - b)), `${ok} ${gesehen}`);
  r.check("echte Daten: keine Skriptfehler", p3.__errors.length === 0, p3.__errors.join(" | "));
  await b3.close();
  s3.server.close();
  r.done();
})();
