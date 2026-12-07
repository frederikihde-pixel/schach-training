// Lektion "Spezialzüge" (en passant und Rochade) bei 390 px mit Touch: alle sieben Aufgaben, falscher und richtiger Zug,
// Zielfelder (en passant ja oder nein, Rochade nein), Lernstand, Eintrag im Mittelspiel, Tagessitzung.
const { startServer, launch, newPage, reporter, tapMove, squareCenter } = require("./lib.cjs");
const fs = require("fs");
const path = require("path");

const LEK = JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/lektionen/spezialzuege.json"), "utf8"));
const text = (page, id) => page.evaluate((i) => document.getElementById(i).textContent.trim(), id);
const ueberlauf = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
const klein = (page) => page.evaluate(() => [...document.querySelectorAll("#page-lektion button, #page-lektion a")].filter((e) => e.offsetParent).filter((e) => { const b = e.getBoundingClientRect(); return b.width < 44 || b.height < 44; }).map((e) => e.id || e.textContent.trim()));
const dests = (page) => page.evaluate(() => [...document.querySelectorAll("#lk-board square.move-dest, #lk-board square.oc")].map((s) => s.cgKey).sort());

(async () => {
  const r = reporter("Lektion Spezialzüge");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);

  r.check("Lektion hat 10 Bildschirme, 7 Aufgaben, liegt im Mittelspiel und hat keine Übung", LEK.bildschirme.length === 10 && LEK.bildschirme.filter((b) => b.art === "aufgabe").length === 7 && LEK.bereich === "mittelspiel" && LEK.uebung === false);

  // Mittelspiel-Liste zeigt die Lektion
  await page.goto(url + "index.html#/lernen/mittelspiel");
  await page.waitForTimeout(500);
  r.check("Im Mittelspiel steht 'Spezialzüge, Lektion' als neuer Schritt", (await page.locator("#page-bereich li, #page-bereich a, #page-bereich button").filter({ hasText: "Spezialzüge" }).count()) >= 1);

  await page.goto(url + "index.html#/lernen/lektion/spezialzuege");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  r.check("Bildschirm 1 von 10: Idee mit 3 Absätzen, Titel Spezialzüge", (await text(page, "lk-fortschritt")) === "Bildschirm 1 von 10" && (await page.locator("#lk-text .lektion-text").count()) === 3 && (await text(page, "app-titel")) === "Spezialzüge");
  await page.tap("#lk-weiter");

  for (let i = 0; i < 7; i++) {
    const b = LEK.bildschirme[i + 1];
    const ex = LEK.beispiele[b.beispiel];
    const farbe = ex.fen.split(" ")[1] === "w" ? "white" : "black";
    r.check(`Aufgabe ${i + 1}: Bildschirm ${i + 2} von 10, Aufgabentext steht da, Seite am Zug stimmt`, (await text(page, "lk-fortschritt")) === `Bildschirm ${i + 2} von 10` && (await text(page, "lk-text")).includes(b.aufgabe.split(".")[0]) && (await text(page, "lk-seite")) === (farbe === "white" ? "Weiß am Zug" : "Schwarz am Zug"));
    const von = ex.zug.slice(0, 2);
    const nach = ex.zug.slice(2, 4);
    // Zielfelder: bei en passant ist das Zielfeld wählbar, bei den Regeln ohne Erlaubnis fehlt es
    const c = await squareCenter(page, von, farbe, "#lk-board");
    await page.touchscreen.tap(c.x, c.y);
    await page.waitForTimeout(250);
    const d = await dests(page);
    r.check(`Aufgabe ${i + 1}: Zielfeld ${nach} ist wählbar (richtiger Zug)`, d.includes(nach), JSON.stringify(d));
    if (b.beispiel === 2) {
      // Fall "nicht erlaubt": der Bauer e5 darf d6 nicht schlagen
      const e5 = await squareCenter(page, "e5", farbe, "#lk-board");
      await page.touchscreen.tap(e5.x, e5.y);
      await page.waitForTimeout(250);
      r.check("Aufgabe 3: Bauer e5 hat kein Zielfeld d6 (en passant nicht mehr erlaubt)", !(await dests(page)).includes("d6"));
    }
    if (b.beispiel >= 4) {
      // Der König darf nicht rochieren: e1 hat kein g1
      const e1 = await squareCenter(page, "e1", farbe, "#lk-board");
      await page.touchscreen.tap(e1.x, e1.y);
      await page.waitForTimeout(250);
      r.check(`Aufgabe ${i + 1}: König e1 hat kein Zielfeld g1 (Rochade nicht erlaubt)`, !(await dests(page)).includes("g1"));
    }
    if (b.beispiel === 0) {
      // falscher Zug: ruhige Rückmeldung
      await tapMove(page, "g2", "g3", "white", "#lk-board");
      await page.waitForTimeout(300);
      r.check("Aufgabe 1: falscher Zug (Kg3) bekommt die ruhige Rückmeldung", /noch nicht/.test(await text(page, "lk-meldung")));
      await page.waitForTimeout(800);
    }
    // den Zug ausführen: erst von (neu wählen), dann nach
    const cv = await squareCenter(page, von, farbe, "#lk-board");
    const cn = await squareCenter(page, nach, farbe, "#lk-board");
    await page.touchscreen.tap(cv.x, cv.y);
    await page.waitForTimeout(120);
    if (!(await dests(page)).includes(nach)) await page.touchscreen.tap(cv.x, cv.y); // war schon abgewählt oder anders gewählt
    await page.waitForTimeout(120);
    await page.touchscreen.tap(cn.x, cn.y);
    await page.waitForTimeout(500);
    const meldung = await text(page, "lk-meldung");
    r.check(`Aufgabe ${i + 1}: richtiger Zug, 'Richtig.' mit Erklärung`, meldung.startsWith("Richtig.") && meldung.includes(ex.erklaerung.slice(0, 25)), meldung + " | erwartet: " + ex.erklaerung.slice(0, 25));
    if (b.beispiel === 0) {
      r.check("Aufgabe 1: der Bauer d5 ist nach exd6 vom Brett, ein weißer Bauer steht auf d6", await page.evaluate(() => { const ps = [...document.querySelectorAll("#lk-board piece")]; return !ps.some((p) => p.cgKey === "d5") && ps.some((p) => p.cgKey === "d6" && /white pawn/.test(p.className)); }));
    }
    if (b.beispiel === 1) {
      r.check("Aufgabe 2: der Bauer e4 ist nach exd3 vom Brett, ein schwarzer Bauer steht auf d3, d4 ist leer", await page.evaluate(() => { const ps = [...document.querySelectorAll("#lk-board piece")]; return !ps.some((p) => p.cgKey === "d4") && ps.some((p) => p.cgKey === "d3" && /black pawn/.test(p.className)); }));
    }
    r.check(`Aufgabe ${i + 1}: kein Überlauf, Tippflächen mindestens 44 px`, !(await ueberlauf(page)) && (await klein(page)).length === 0, JSON.stringify(await klein(page)));
    await page.tap("#lk-weiter");
  }
  r.check("Bildschirm 9: Merksatz, ein Satz", (await text(page, "lk-fortschritt")) === "Bildschirm 9 von 10" && (await page.locator("#lk-text .lektion-merksatz").count()) === 1);
  let stand = await page.evaluate(async () => (await import("./js/storage.js")).store.get().lernen.lektionen.spezialzuege || null);
  r.check("Vor dem Ende ist die Lektion noch nicht als gesehen gespeichert", stand === null);
  await page.tap("#lk-weiter");
  r.check("Bildschirm 10: Ende ohne Übung ('Fertig')", (await text(page, "lk-fortschritt")) === "Bildschirm 10 von 10" && (await text(page, "lk-weiter")) === "Fertig" && !(await page.isVisible("#lk-ueben")));
  stand = await page.evaluate(async () => (await import("./js/storage.js")).store.get().lernen.lektionen.spezialzuege || null);
  r.check("Am Ende ist die Lektion als gesehen gespeichert", !!stand && stand.anzahl === 1);
  await page.tap("#lk-weiter");
  await page.waitForTimeout(400);
  r.check("Fertig führt zurück zum Mittelspiel", location_hash(await page.url()) === "#/lernen/mittelspiel");

  // Tagessitzung: Die Lektion ist der empfohlene nächste Schritt und wird als Lektion des Tages vorgeschlagen
  const vorschlag = await page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    const { schritteFuer, schrittStatus } = await import("./js/lernpfad.js");
    const { ladeIndex } = await import("./js/pages/lernen.js").catch(() => ({}));
    const idx = JSON.parse(await (await fetch("data/lektionen/index.json")).text()).lektionen;
    const d = store.get();
    const s = schritteFuer("mittelspiel", idx).find((x) => x.lektionId === "spezialzuege");
    return { schritt: s && s.id, status: s && schrittStatus(d, s) };
  });
  r.check("Im Lernpfad ist 'Spezialzüge, Lektion' ein Schritt und nach dem Ansehen 'gesehen'", vorschlag.schritt === "lektion:spezialzuege" && vorschlag.status.erledigt === true && vorschlag.status.wort === "gesehen", JSON.stringify(vorschlag));

  r.check("Keine Konsolenfehler", page.__errors.length === 0, page.__errors.join(" | "));
  await browser.close();
  server.close();
  r.done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
function location_hash(u) {
  return u.slice(u.indexOf("#"));
}
