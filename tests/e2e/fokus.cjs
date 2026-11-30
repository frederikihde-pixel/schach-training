// Fokus-Modus bei 390 x 664 (iPhone mit Browserleiste): In Lektion, Sicherheits-Check und Rätsel-Lauf ist die untere Leiste weg, oben steht der
// Zurück-Pfeil, und der Hauptknopf ist ohne Scrollen sichtbar und antippbar (nicht von etwas verdeckt).
const { startServer, launch, newPage, reporter, tapMove, squareCenter, solveCurrent } = require("./lib.cjs");
const fs = require("fs");
const path = require("path");

const LEKTIONEN = JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/lektionen/index.json"), "utf8")).lektionen;
const FEN = "4k3/8/8/8/8/r1N5/8/4K3 w - - 0 1";
const POOL = JSON.stringify({ version: 1, quelle: "Test", stellungen: Array.from({ length: 24 }, (_, i) => ({ id: "t" + i, fen: FEN, schwierigkeit: 1 + (i % 3), gefahr: 1, b: true })) });

// Zustand der Seite: Leiste, Pfeil, und für jeden sichtbaren gefüllten Hauptknopf (oder den genannten Knopf), ob er ohne Scrollen im Fenster liegt
// und beim Antippen nicht von etwas anderem verdeckt wird.
async function zustand(page, knoepfe) {
  await page.evaluate(() => window.scrollTo(0, 0));
  return page.evaluate((sels) => {
    const sichtbar = (e) => !!e && e.getBoundingClientRect().width > 0 && !e.closest("[hidden]");
    const tab = document.querySelector(".tabbar");
    const pfeil = document.getElementById("btn-zurueck");
    const ph = innerHeight;
    const knopf = (e) => {
      const b = e.getBoundingClientRect();
      const mitte = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return { id: e.id || e.textContent.trim(), imFenster: b.top >= 0 && b.bottom <= ph, frei: mitte === e || e.contains(mitte), h: Math.round(b.height), w: Math.round(b.width) };
    };
    const liste = sels ? sels.flatMap((s) => [...document.querySelectorAll(s)]).filter(sichtbar) : [...document.querySelectorAll(".page:not([hidden]) .btn-haupt")].filter(sichtbar);
    return {
      leiste: getComputedStyle(tab).display !== "none",
      pfeil: !pfeil.hidden && pfeil.getBoundingClientRect().width >= 44,
      href: pfeil.getAttribute("href"),
      knoepfe: liste.map(knopf),
      ueberlauf: document.documentElement.scrollWidth > innerWidth,
      scrollNoetig: document.documentElement.scrollHeight > ph,
      fenster: ph,
    };
  }, knoepfe);
}
const gut = (z, n = 1) => !z.leiste && z.pfeil && z.knoepfe.length >= n && z.knoepfe.every((k) => k.imFenster && k.frei && k.h >= 44 && k.w >= 44) && !z.ueberlauf;

(async () => {
  const r = reporter("Fokus-Modus (390 x 664)");
  const { server, url } = await startServer(0, { "/data/lektionen/sicherheit.json": { type: "application/json", body: POOL } });
  const browser = await launch();
  const { page } = await newPage(browser, { viewport: { width: 390, height: 664 } });
  const errors = page.__errors;

  // ---- Normale Seiten behalten die untere Leiste ----
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(400);
  r.check("Heute: untere Leiste sichtbar (kein Fokus-Modus)", (await zustand(page)).leiste === true);
  await page.goto(url + "index.html#/lernen/mittelspiel");
  await page.waitForSelector("#bereich-schritte .schritt");
  r.check("Bereichsseite Mittelspiel: untere Leiste sichtbar", (await zustand(page)).leiste === true);

  // ---- Jede Lektion, jeder Bildschirm ----
  for (const l of LEKTIONEN) {
    await page.goto(url + `index.html#/lernen/lektion/${l.id}`);
    await page.waitForSelector("#lk-inhalt:not([hidden])");
    const n = Number((await page.textContent("#lk-fortschritt")).match(/von (\d)/)[1]);
    const probleme = [];
    for (let i = 1; i <= n; i++) {
      let z = await zustand(page, ["#lk-zeigen", "#lk-ueben", "#lk-weiter"]);
      const art = await page.evaluate(() => ({ zeigen: !document.getElementById("lk-zeigen").hidden, brett: !document.getElementById("lk-brett").hidden }));
      if (!gut(z, art.zeigen ? 2 : 1)) probleme.push(`Bildschirm ${i}: ${JSON.stringify(z)}`);
      if (art.zeigen) {
        await page.tap("#lk-zeigen");
        await page.waitForTimeout(400);
        z = await zustand(page, ["#lk-zeigen", "#lk-weiter"]);
        if (!gut(z, 2)) probleme.push(`Bildschirm ${i} nach Zug zeigen: ${JSON.stringify(z)}`);
      }
      if (i < n) await page.tap("#lk-weiter");
    }
    r.check(`${l.titel}: alle ${n} Bildschirme ohne untere Leiste, mit Zurück-Pfeil, Knöpfe ohne Scrollen sichtbar und frei`, probleme.length === 0, probleme.join(" | "));
    r.check(`${l.titel}: Zurück-Pfeil führt zum Bereich`, (await zustand(page)).href === `#/lernen/${l.bereich}`);
  }
  // Aufgabe: falscher Versuch, Lösung zeigen
  await page.goto(url + "index.html#/lernen/lektion/gabel");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  await page.tap("#lk-weiter");
  await page.tap("#lk-weiter");
  await tapMove(page, "f5", "g7", "white", "#lk-board");
  await page.waitForTimeout(900);
  await tapMove(page, "f5", "h6", "white", "#lk-board");
  await page.waitForTimeout(900);
  const zl = await zustand(page, ["#lk-loesung", "#lk-weiter"]);
  r.check("Aufgabe nach zwei falschen Versuchen: 'Lösung zeigen' und 'Weiter' im Fenster", gut(zl, 2), JSON.stringify(zl));
  await page.tap("#lk-loesung");
  await page.waitForTimeout(400);
  const zr = await zustand(page, ["#lk-weiter"]);
  r.check("nach 'Lösung zeigen': 'Weiter' im Fenster, die Erklärung verdeckt nichts", gut(zr), JSON.stringify(zr));
  // Später: zurück zu Seiten mit Leiste
  await page.tap("#lk-weiter");
  await page.tap("#lk-weiter");
  await page.tap("#lk-weiter");
  await page.waitForTimeout(400);
  r.check("nach 'Später': Bereichsseite mit unterer Leiste", (await page.evaluate(() => location.hash)) === "#/lernen/mittelspiel" && (await zustand(page)).leiste === true);

  // ---- Sicherheits-Check: Start, zehn Aufgaben vor und nach der Antwort ----
  await page.goto(url + "index.html#/lernen/mittelspiel/sicherheit");
  await page.waitForSelector("#si-start:not([hidden])");
  const zs = await zustand(page);
  r.check("Sicherheits-Check, Start: keine untere Leiste, Zurück-Pfeil zum Mittelspiel, Startknopf im Fenster", gut(zs) && zs.href === "#/lernen/mittelspiel", JSON.stringify(zs));
  await page.tap("#si-start-btn");
  await page.waitForSelector("#si-lauf:not([hidden])");
  const probleme = [];
  for (let i = 0; i < 10; i++) {
    const a = await page.evaluate(() => (document.getElementById("si-optionen").hidden ? "A" : "B"));
    if (a === "A") {
      let z = await zustand(page, ["#si-fertig"]);
      if (!gut(z)) probleme.push(`Aufgabe ${i + 1} (A) vorher: ${JSON.stringify(z)}`);
      const p = await squareCenter(page, "c3", "white", "#si-board");
      const bb = await page.evaluate(() => { const b = document.getElementById("si-board").getBoundingClientRect(); return [b.top, b.bottom]; });
      if (bb[0] < 0 || bb[1] > 664) probleme.push(`Aufgabe ${i + 1} (A): Brett nicht ganz im Fenster ${bb}`);
      await page.touchscreen.tap(p.x, p.y);
      await page.tap("#si-fertig");
      await page.waitForTimeout(150);
      z = await zustand(page, ["#si-weiter"]);
      if (!gut(z)) probleme.push(`Aufgabe ${i + 1} (A) nachher: ${JSON.stringify(z)}`);
    } else {
      const z = await zustand(page, [".si-option"]);
      if (!gut(z, 3)) probleme.push(`Aufgabe ${i + 1} (B) vorher: ${JSON.stringify(z)}`);
      const bb = await page.evaluate(() => { const b = document.getElementById("si-board").getBoundingClientRect(); return [b.top, b.bottom]; });
      if (bb[0] < 0 || bb[1] > 664) probleme.push(`Aufgabe ${i + 1} (B): Brett nicht ganz im Fenster ${bb}`);
      await page.locator(".si-option").first().tap();
      await page.waitForTimeout(150);
      const z2 = await zustand(page, ["#si-weiter"]);
      if (!gut(z2)) probleme.push(`Aufgabe ${i + 1} (B) nachher: ${JSON.stringify(z2)}`);
    }
    await page.tap("#si-weiter");
    await page.waitForTimeout(80);
  }
  r.check("Sicherheits-Check: alle 10 Aufgaben (A und B), vor und nach der Antwort: Brett, Knöpfe im Fenster, keine untere Leiste", probleme.length === 0, probleme.join(" | "));
  await page.waitForSelector("#si-ende:not([hidden])");
  const ze = await zustand(page);
  r.check("Sicherheits-Check, Ende: Knopf 'Noch ein Durchgang' im Fenster, Zurück-Pfeil da", gut(ze), JSON.stringify(ze));

  // ---- Gute Entwicklungszüge (Eröffnung): zehn Aufgaben vor und nach der Antwort ----
  const ECHT = JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/lektionen/eroeffnung.json"), "utf8")).stellungen;
  await page.goto(url + "index.html#/lernen/eroeffnung/entwicklung");
  await page.waitForSelector("#en-start:not([hidden])");
  const ze0 = await zustand(page);
  r.check("Gute Entwicklungszüge, Start: keine untere Leiste, Zurück-Pfeil zur Eröffnung, Startknopf im Fenster", gut(ze0) && ze0.href === "#/lernen/eroeffnung", JSON.stringify(ze0));
  await page.tap("#en-start-btn");
  await page.waitForSelector("#en-lauf:not([hidden])");
  const pe = [];
  for (let i = 0; i < 10; i++) {
    const info = await page.evaluate(() => ({ id: document.getElementById("en-board").dataset.id, seite: document.getElementById("en-seite").textContent }));
    const st = ECHT.find((x) => x.id === info.id);
    const farbe = /Schwarz/.test(info.seite) ? "black" : "white";
    const bb = await page.evaluate(() => { const b = document.getElementById("en-board").getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; });
    const z0 = await zustand(page);
    if (z0.leiste || !z0.pfeil || bb[0] < 0 || bb[1] > 664) pe.push(`Aufgabe ${i + 1} vorher: Brett ${bb} ${JSON.stringify(z0)}`);
    // ungerade Aufgaben richtig, gerade falsch (ein anderer legaler Zug)
    let u = st.richtig[0];
    if (i % 2) {
      const ch = new (require("../../vendor/chess.js/chess.js")).Chess(st.fen);
      const falsch = ch.moves({ verbose: true }).find((m) => !st.richtig.includes(m.from + m.to + (m.promotion || "")));
      u = falsch.from + falsch.to;
    }
    await tapMove(page, u.slice(0, 2), u.slice(2, 4), farbe, "#en-board");
    await page.waitForTimeout(200);
    const z1 = await zustand(page, ["#en-weiter"]);
    if (!gut(z1)) pe.push(`Aufgabe ${i + 1} nachher: ${JSON.stringify(z1)}`);
    await page.tap("#en-weiter");
    await page.waitForTimeout(60);
  }
  r.check("Gute Entwicklungszüge: alle 10 Aufgaben, vor und nach der Antwort: Brett im Fenster, 'Weiter' im Fenster und frei, keine untere Leiste", pe.length === 0, pe.join(" | "));
  await page.waitForSelector("#en-ende:not([hidden])");
  r.check("Gute Entwicklungszüge, Ende: 'Noch ein Durchgang' im Fenster", gut(await zustand(page)));

  // ---- Rätsel-Lauf ----
  await page.evaluate(async () => { const { store } = await import("./js/storage.js"); store.update((d) => { d.taktik.eingestuft = true; d.taktik.staerke = 500; d.taktik.anzahl = 30; }); });
  await page.goto(url + "index.html#/lernen");
  await page.waitForSelector("#btn-sitzung");
  const zStart = await zustand(page);
  r.check("Lernen-Seite (Start): untere Leiste sichtbar", zStart.leiste === true);
  await page.tap("#btn-sitzung");
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 30000 });
  await page.waitForTimeout(500);
  const zl1 = await zustand(page, ["#btn-weiter"]);
  r.check("Rätsel-Lauf: keine untere Leiste, Zurück-Pfeil führt zu Heute", !zl1.leiste && zl1.pfeil && zl1.href === "#/heute", JSON.stringify(zl1));
  const bretter = await page.evaluate(() => { const b = document.getElementById("taktik-board").getBoundingClientRect(); return [Math.round(b.top), Math.round(b.bottom)]; });
  r.check("Rätsel: das ganze Brett liegt im Fenster (ohne Scrollen)", bretter[0] >= 0 && bretter[1] <= 664, JSON.stringify(bretter));
  // erstes Rätsel falsch lösen: Weiter erscheint, nachdem die Lösung gezeigt wurde
  await solveCurrent(page);
  await page.waitForSelector("#btn-weiter:not([hidden])", { timeout: 20000 });
  const zw = await zustand(page, ["#btn-weiter"]);
  r.check("nach dem Rätsel: 'Weiter' liegt im Fenster und ist frei antippbar", gut(zw), JSON.stringify(zw));
  const ueberdeckt = await page.evaluate(() => { const m = document.getElementById("lauf-meldung").getBoundingClientRect(); const w = document.getElementById("btn-weiter").getBoundingClientRect(); const b = document.getElementById("taktik-board").getBoundingClientRect(); return { meldungUnten: Math.round(m.bottom), weiterOben: Math.round(w.top), brettUnten: Math.round(b.bottom) }; });
  r.check("die Meldung ('Richtig.') liegt über dem Knopf 'Weiter', nichts wird verdeckt", ueberdeckt.meldungUnten <= ueberdeckt.weiterOben && ueberdeckt.brettUnten <= ueberdeckt.weiterOben, JSON.stringify(ueberdeckt));
  // Pfeil: zurück zu Heute, dort 'Sitzung fortsetzen', wieder Fokus-Modus
  await page.tap("#btn-zurueck");
  await page.waitForTimeout(500);
  const zh = await zustand(page);
  r.check("Pfeil führt zu Heute: untere Leiste wieder da, Hauptknopf 'Sitzung fortsetzen'", (await page.evaluate(() => location.hash)) === "#/heute" && zh.leiste === true && /fortsetzen/.test(await page.textContent("#heute-haupt")));
  await page.tap("#heute-haupt");
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
  await page.waitForTimeout(400);
  const zf = await zustand(page, ["#btn-weiter"]);
  r.check("nach 'Sitzung fortsetzen': wieder Fokus-Modus (keine Leiste, Pfeil sichtbar)", !zf.leiste && zf.pfeil, JSON.stringify(zf));
  // Sitzung beenden: Zusammenfassung zeigt die Leiste wieder
  await page.evaluate(() => document.getElementById("btn-beenden").scrollIntoView());
  await page.tap("#btn-beenden");
  await page.waitForSelector("#beenden-bestaetigung:not([hidden])");
  await page.tap("#btn-beenden-ja");
  await page.waitForSelector("#taktik-zusammenfassung:not([hidden])", { timeout: 20000 });
  r.check("Zusammenfassung nach dem Beenden: untere Leiste wieder sichtbar", (await zustand(page)).leiste === true);

  r.check("keine Skriptfehler", errors.length === 0, errors.join(" | "));
  await browser.close();
  server.close();
  r.done();
})();
