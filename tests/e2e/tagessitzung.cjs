// Tagessitzung: ein Tipp von Heute, Etiketten je Rätsel, Neuladen mittendrin, kurzer Check, "Für heute erledigt" mit "Mehr üben",
// Lektion zuerst (und überspringen), Einstellung der Länge. 390 x 844, Touch.
const { startServer, launch, newPage, reporter, solveCurrent } = require("./lib.cjs");

const text = (page, id) => page.evaluate((i) => document.getElementById(i).textContent.trim(), id);
const stand = (js) => `(async () => { const { store } = await import("./js/storage.js"); return (${js})(store.get()); })()`;
const lies = (page, fn) => page.evaluate(new Function("return " + stand(fn.toString())));
const EINGESTUFT = (staerke) => `d.taktik.eingestuft = true; d.taktik.staerke = ${staerke}; d.taktik.anzahl = 30;`;

async function setze(page, js) {
  await page.evaluate(async (code) => {
    const { store } = await import("./js/storage.js");
    const { dayKey } = await import("./js/leitner.js");
    const heute = dayKey(new Date());
    store.reset();
    store.update((d) => {
      d.einstellungen.einfuehrungGesehen = true;
      new Function("d", "heute", code)(d, heute);
    });
  }, js);
}

(async () => {
  const r = reporter("Tagessitzung");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  page.__url = url;
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(500);

  // Stärke 1200: kein Check; alle Lektionen gesehen, damit keine Lektion angeboten wird; Partie von gestern
  const ALLE_LEKTIONEN = "for (const id of ['matt-in-1','ungedeckte-figur','gabel','fesselung','spiess','matt-in-2','abzugsangriff','dame-gegen-koenig','dame-kasten','dame-matt-patt','turm-gegen-koenig','turm-abschneiden','turm-zurueckdraengen','turm-matt-am-rand','koenig-bauer-opposition','eroeffnung-ziele','eroeffnung-fehler']) d.lernen.lektionen[id] = { gesehen: new Date().toISOString(), zuletzt: new Date().toISOString(), anzahl: 1 };";
  const PARTIE = "d.spielen.partien.push({ id: 'p1', datum: new Date(Date.now() - 86400000).toISOString(), modus: 'partie', farbe: 'w', stufe: 2, stufenversion: 2, ausgang: 'verloren', grund: 'Aufgabe', zuege: 3, pgn: '1. e4 e5' }); d.spielen.analysen.push({ id: 'p1', version: 1, summe: {}, eintraege: [] });";
  await setze(page, EINGESTUFT(1200) + PARTIE + ALLE_LEKTIONEN);
  await page.goto(url + "index.html#/lernen");
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(400);

  r.check("Heute: Hauptknopf 'Tagessitzung (ca. 8 Minuten)'", (await text(page, "heute-haupt")) === "Tagessitzung (ca. 8 Minuten)", await text(page, "heute-haupt"));
  const h = await page.evaluate(() => { const b = document.getElementById("heute-haupt").getBoundingClientRect(); return { h: Math.round(b.height), w: Math.round(b.width) }; });
  r.check("Hauptknopf mindestens 44 px hoch", h.h >= 44, JSON.stringify(h));

  await page.tap("#heute-haupt");
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 45000 });
  const plan = await lies(page, (d) => ({ n: d.taktik.aktiv.plan.length, tag: !!d.taktik.aktiv.tag, ids: d.taktik.aktiv.plan.map((x) => x.puzzle.id), et: d.taktik.aktiv.plan.map((x) => x.etikett), lauf: d.tagessitzung.lauf && d.tagessitzung.lauf.phase }));
  r.check("Ein Tipp startet die Sitzung: 10 Rätsel, jedes mit Etikett, Phase 'raetsel'", plan.n === 10 && plan.tag && plan.et.every((e) => !!e) && plan.lauf === "raetsel", JSON.stringify(plan.et));
  r.check("Das Etikett steht über dem Rätsel", (await text(page, "lauf-art")) === plan.et[0], await text(page, "lauf-art"));

  // zwei Rätsel lösen, dann Neuladen: dieselben Rätsel, derselbe Stand
  for (let i = 0; i < 2; i++) {
    await solveCurrent(page);
    await page.waitForFunction(() => /Richtig|Nicht gelöst/.test(document.getElementById("lauf-meldung").textContent), null, { timeout: 15000 });
    await page.waitForSelector("#btn-weiter:not([hidden])", { timeout: 30000 });
    await page.tap("#btn-weiter");
  }
  await page.reload();
  await page.waitForTimeout(600);
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(400);
  r.check("Nach Neuladen: 'Tagessitzung fortsetzen'", (await text(page, "heute-haupt")) === "Tagessitzung fortsetzen", await text(page, "heute-haupt"));
  const plan2 = await lies(page, (d) => ({ ids: d.taktik.aktiv.plan.map((x) => x.puzzle.id), index: d.taktik.aktiv.index }));
  r.check("Dieselben Rätsel, Stand 2 von 10", JSON.stringify(plan2.ids) === JSON.stringify(plan.ids) && plan2.index === 2, JSON.stringify(plan2.index));
  await page.tap("#heute-haupt");
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
  r.check("Weiter bei Rätsel 3 von 10", /Rätsel 3 von 10/.test(await text(page, "lauf-fortschritt")), await text(page, "lauf-fortschritt"));

  // den Rest lösen
  for (let i = 2; i < 10; i++) {
    await solveCurrent(page);
    await page.waitForFunction(() => /Richtig|Nicht gelöst/.test(document.getElementById("lauf-meldung").textContent), null, { timeout: 15000 });
    if (i < 9) {
      await page.waitForSelector("#btn-weiter:not([hidden])", { timeout: 30000 });
      await page.tap("#btn-weiter");
    } else {
      await page.waitForSelector("#btn-weiter:not([hidden])", { timeout: 30000 });
      await page.tap("#btn-weiter");
    }
  }
  await page.waitForFunction(() => location.hash === "#/heute/erledigt", null, { timeout: 20000 });
  r.check("Nach dem letzten Rätsel (ohne Check bei Stärke 1200): 'Für heute erledigt'", (await page.textContent("#page-tagesende h2")) === "Für heute erledigt");
  const rec = await lies(page, (d) => ({ e: d.tagessitzung.erledigt, lauf: d.tagessitzung.lauf, aktiv: d.taktik.aktiv }));
  r.check("Eintrag 'erledigt' für heute, Lauf und Sitzung sind abgeschlossen", rec.e.length === 1 && rec.e[0].n === 10 && rec.lauf === null && rec.aktiv === null, JSON.stringify(rec.e));
  r.check("Die Zahl der richtigen Rätsel steht da ('x von 10')", /\d+ von 10/.test(await text(page, "te-fakten")), await text(page, "te-fakten"));
  r.check("Keine Punkte, keine Serie, keine Auszeichnung", !/Punkt|Serie|Streak|Abzeichen|Glückwunsch/i.test(await text(page, "page-tagesende")));
  r.check("'Mehr üben' ist zu, die Vorschläge sind verborgen", (await page.getAttribute("#te-mehr", "aria-expanded")) === "false" && (await page.isHidden("#te-mehr-liste")));
  await page.tap("#te-mehr");
  const mehr = await page.evaluate(() => [...document.querySelectorAll("#te-mehr-liste button")].map((b) => ({ t: b.textContent.trim(), h: Math.round(b.getBoundingClientRect().height) })));
  r.check("'Mehr üben': höchstens drei Vorschläge, jeder mindestens 44 px", mehr.length >= 1 && mehr.length <= 3 && mehr.every((m) => m.h >= 44), JSON.stringify(mehr));
  r.check("Kein seitlicher Überlauf", await page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth));
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(400);
  r.check("Danach zeigt Heute nicht wieder die Tagessitzung", !/^Tagessitzung/.test(await text(page, "heute-haupt")), await text(page, "heute-haupt"));

  // ---- Einstellung der Länge ----
  await setze(page, EINGESTUFT(1200) + PARTIE + ALLE_LEKTIONEN);
  await page.goto(url + "index.html#/einstellungen");
  await page.waitForTimeout(300);
  const wahl = await page.evaluate(() => [...document.querySelectorAll("#set-tagessitzung .choice")].map((b) => ({ t: b.textContent.trim(), p: b.getAttribute("aria-pressed"), h: Math.round(b.getBoundingClientRect().height) })));
  r.check("Einstellung: Kurz 6, Normal 10, Lang 15; Normal gewählt; Tippflächen mindestens 44 px", wahl.length === 3 && /Kurz/.test(wahl[0].t) && /6 Rätsel/.test(wahl[0].t) && /15 Rätsel/.test(wahl[2].t) && wahl[1].p === "true" && wahl.every((b) => b.h >= 44), JSON.stringify(wahl));
  await page.tap('#set-tagessitzung [data-wert="kurz"]');
  r.check("Kurz gespeichert", (await lies(page, (d) => d.einstellungen.tagessitzung)) === "kurz");
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(400);
  r.check("Heute: 'Tagessitzung (ca. 5 Minuten)' bei Kurz", (await text(page, "heute-haupt")) === "Tagessitzung (ca. 5 Minuten)", await text(page, "heute-haupt"));
  await page.tap("#heute-haupt");
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 45000 });
  r.check("Kurz: 6 Rätsel", (await lies(page, (d) => d.taktik.aktiv.plan.length)) === 6);

  // ---- Lektion zuerst (und Sicherheits-Check zuletzt bei Stärke unter 1000) ----
  await setze(page, EINGESTUFT(700) + PARTIE + "d.lernen.sicherheit.push({ t: new Date().toISOString(), richtig: 8, von: 10 });");
  await page.goto(url + "index.html#/lernen");
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(500);
  r.check("Mit offener Lektion: Knopf mit Minuten inkl. Lektion und Check, Nebenzeile 'Ohne Lektion starten'", /^Tagessitzung \(ca\. 12 Minuten\)$/.test(await text(page, "heute-haupt")) && /Zuerst eine kurze Lektion/.test(await text(page, "heute-text")) && (await page.locator("#heute-neben button", { hasText: "Ohne Lektion starten" }).count()) === 1, (await text(page, "heute-haupt")) + " | " + (await text(page, "heute-text")));
  await page.tap("#heute-haupt");
  await page.waitForFunction(() => /^#\/lernen\/lektion\//.test(location.hash), null, { timeout: 45000 });
  const lektionId = await page.evaluate(() => location.hash.split("/")[3]);
  r.check("Die Lektion öffnet sich direkt", !!lektionId, lektionId);
  const lauf = await lies(page, (d) => ({ p: d.tagessitzung.lauf.phase, l: d.tagessitzung.lauf.lektion.id, c: !!d.tagessitzung.lauf.check, d: d.tagessitzung.lektionDatum }));
  r.check("Phase 'lektion', Check geplant, Lektionstag gemerkt", lauf.p === "lektion" && lauf.c && !!lauf.d && lauf.l === lektionId, JSON.stringify(lauf));
  // Lektion bis zum Ende durchgehen
  for (let i = 0; i < 12; i++) {
    const n = await text(page, "lk-fortschritt");
    const m = n.match(/(\d+) von (\d+)/);
    if (m && m[1] === m[2]) break;
    await page.tap("#lk-weiter");
  }
  r.check("Am Ende der Lektion heißt der Knopf 'Weiter mit den Rätseln', es gibt kein 'Üben'", (await text(page, "lk-weiter")) === "Weiter mit den Rätseln" && !(await page.isVisible("#lk-ueben")));
  await page.tap("#lk-weiter");
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
  r.check("Danach die Rätsel (Phase 'raetsel')", (await lies(page, (d) => d.tagessitzung.lauf.phase)) === "raetsel");
  // Sitzung lösen bis zum kurzen Check
  const n = await lies(page, (d) => d.taktik.aktiv.plan.length);
  for (let i = 0; i < n; i++) {
    await solveCurrent(page);
    await page.waitForFunction(() => /Richtig|Nicht gelöst/.test(document.getElementById("lauf-meldung").textContent), null, { timeout: 15000 });
    await page.waitForSelector("#btn-weiter:not([hidden])", { timeout: 30000 });
    await page.tap("#btn-weiter");
  }
  await page.waitForFunction(() => location.hash === "#/lernen/mittelspiel/sicherheit", null, { timeout: 20000 });
  await page.waitForSelector("#si-lauf:not([hidden])", { timeout: 20000 });
  r.check("Zuletzt der kurze Sicherheits-Check mit 3 Aufgaben", /von 3/.test(await text(page, "si-fortschritt")), await text(page, "si-fortschritt"));
  for (let i = 0; i < 3; i++) {
    await page.waitForTimeout(400);
    if (await page.isVisible("#si-fertig")) await page.tap("#si-fertig");
    else await page.tap("#si-optionen .si-option >> nth=0");
    await page.waitForSelector("#si-weiter:not([hidden])", { timeout: 10000 });
    await page.tap("#si-weiter");
  }
  await page.waitForFunction(() => location.hash === "#/heute/erledigt", null, { timeout: 20000 });
  const fin = await lies(page, (d) => ({ e: d.tagessitzung.erledigt.slice(-1)[0], si: d.lernen.sicherheit.length, lauf: d.tagessitzung.lauf }));
  r.check("Danach 'Für heute erledigt' mit Lektion und Check; der Check zählt nicht als Durchgang des Lernpfads", !!fin.e.lektion && fin.e.check && fin.e.check.von === 3 && fin.si === 1 && fin.lauf === null, JSON.stringify(fin));
  r.check("Die Seite nennt Lektion und Check", /Neue Lektion/.test(await text(page, "te-fakten")) && /Sicherheits-Check\s*\d von 3/.test((await text(page, "te-fakten")).replace(/\s+/g, " ")), await text(page, "te-fakten"));

  // ---- Ohne Lektion starten ----
  await setze(page, EINGESTUFT(1200) + PARTIE + "d.lernen.sicherheit.push({ t: new Date().toISOString(), richtig: 8, von: 10 });");
  await page.goto(url + "index.html#/lernen");
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(500);
  await page.locator("#heute-neben button", { hasText: "Ohne Lektion starten" }).tap();
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 45000 });
  r.check("'Ohne Lektion starten' geht gleich zu den Rätseln, die Lektion ist nicht eingeplant", (await lies(page, (d) => d.tagessitzung.lauf.lektion)) === null);

  r.check("keine Skriptfehler", page.__errors.length === 0, page.__errors.join("; "));
  await browser.close();
  server.close();
  r.done();
})();
