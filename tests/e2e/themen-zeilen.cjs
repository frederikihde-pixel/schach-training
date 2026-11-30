// Themen sind überall tippbar: Statistik und Fortschritt, Sitzungs-Zusammenfassung, "Für heute erledigt". Die ganze Zeile startet die Übung;
// läuft eine Sitzung, kommt die Rückfrage mit zwei Knöpfen. 390 x 844, Touch.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const state = (page, fn) => page.evaluate(new Function("return (async () => { const { store } = await import('./js/storage.js'); return (" + fn.toString() + ")(store.get()); })()"));
async function setze(page, js) {
  await page.evaluate(async (code) => {
    const { store } = await import("./js/storage.js");
    store.update((d) => {
      d.einstellungen.einfuehrungGesehen = true;
      new Function("d", code)(d);
    });
  }, js);
}
const BASIS = "d.taktik.eingestuft = true; d.taktik.staerke = 600; d.taktik.anzahl = 40; d.taktik.themen = { fork: { n: 8, ok: 3, ms: 80000 }, pin: { n: 6, ok: 5, ms: 60000 }, skewer: { n: 9, ok: 2, ms: 90000 } };";
const AKTIV = "d.taktik.aktiv = { typ: 'sitzung', plan: [{ art: 'neu', puzzle: { id: 'x', themen: ['fork'], rating: 500 } }], index: 1, ergebnisse: [{ id: 'x', themen: ['fork'], ok: false, ms: 5000, art: 'neu' }], filter: '', start: new Date().toISOString() };";
const hoch = (page, sel) => page.$$eval(sel, (b) => b.length > 0 && b.every((x) => x.getBoundingClientRect().height >= 43.5 && /›/.test(x.textContent)));
const ohneUeberlauf = (page) => page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth);

(async () => {
  const r = reporter("Themen tippbar");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(400);

  // ---- Fortschritt: schwächste Themen und Themenliste ----
  await setze(page, BASIS + "d.taktik.sitzungen.push({ datum: new Date().toISOString(), typ: 'sitzung', n: 10, ok: 6, fehler: 4, msSchnitt: 9000, schwaechstes: 'skewer', staerke: 600 });");
  await page.goto(url + "index.html#/fortschritt");
  await page.waitForTimeout(500);
  r.check("Fortschritt: schwächste Themen sind ganze tippbare Zeilen mit '›', mindestens 44 px", await hoch(page, "#stat-schwach .thema-zeile"));
  await page.evaluate(() => { document.querySelector("#stat-inhalt details").open = true; });
  r.check("Fortschritt: auch die Themenliste ist tippbar", await hoch(page, "#stat-themen .thema-zeile"));
  r.check("Fortschritt: kein Überlauf", await ohneUeberlauf(page));
  const zeile = await page.locator("#stat-schwach .thema-zeile").first().boundingBox();
  await page.touchscreen.tap(zeile.x + zeile.width - 12, zeile.y + zeile.height / 2);
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
  r.check("Ein Tipp rechts außen auf die Zeile startet die Übung mit diesem Thema", (await state(page, (d) => d.taktik.aktiv && d.taktik.aktiv.filter)) === "skewer");

  // laufende Sitzung: Rückfrage in der Statistik
  await page.goto(url + "index.html#/fortschritt");
  await page.waitForTimeout(400);
  await page.locator("#stat-schwach .thema-zeile").nth(1).tap();
  const f = await page.evaluate(() => ({ s: !document.getElementById("sitzung-frage").hidden, a: document.getElementById("sf-haupt").textContent, b: document.getElementById("sf-zweit").textContent, t: document.getElementById("sf-text").textContent }));
  r.check("Läuft eine Sitzung: Rückfrage 'Sitzung fortsetzen' / 'Verwerfen und Thema üben', ohne Seitennamen", f.s && f.a === "Sitzung fortsetzen" && f.b === "Verwerfen und Thema üben" && !/Seite/.test(f.t), JSON.stringify(f));
  await page.keyboard.press("Escape");
  r.check("Escape schließt die Rückfrage ohne etwas zu ändern", (await page.evaluate(() => document.getElementById("sitzung-frage").hidden)) && (await state(page, (d) => d.taktik.aktiv.filter)) === "skewer");
  // Standortbestimmung: dieselbe Rückfrage
  await page.locator("#btn-standort").tap();
  r.check("Standortbestimmung bei laufender Sitzung: dieselbe Rückfrage ('Verwerfen und Standortbestimmung starten')", (await page.evaluate(() => !document.getElementById("sitzung-frage").hidden)) && (await page.textContent("#sf-zweit")) === "Verwerfen und Standortbestimmung starten");
  await page.keyboard.press("Escape");

  // Fortschritt, Abschnitt Lernen
  await setze(page, "d.taktik.aktiv = null;");
  await page.goto(url + "index.html#/fortschritt");
  await page.waitForTimeout(500);
  await page.evaluate(() => { for (const x of document.querySelectorAll("#page-fortschritt details")) x.open = true; });
  r.check("Fortschritt, Abschnitt Lernen: Themen sind tippbare Zeilen", await hoch(page, "#fl-themen .thema-zeile"));
  await page.locator("#fl-themen .thema-zeile").first().tap();
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
  r.check("Tipp startet die Übung", !!(await state(page, (d) => d.taktik.aktiv && d.taktik.aktiv.filter)));

  // ---- Sitzungs-Zusammenfassung ----
  await setze(page, AKTIV);
  await page.goto(url + "index.html#/lernen");
  await page.reload();
  await page.waitForTimeout(500);
  await page.locator("#btn-fortsetzen").tap();
  await page.waitForSelector("#taktik-zusammenfassung:not([hidden])", { timeout: 10000 });
  r.check("Zusammenfassung: 'Schwächstes Thema dieser Sitzung' ist eine tippbare Zeile mit '›', mindestens 44 px", await hoch(page, "#zus-thema .thema-zeile") && /Schwächstes Thema dieser Sitzung/.test(await page.textContent("#zus-thema")) && /Gabel/.test(await page.textContent("#zus-thema")));
  r.check("Zusammenfassung: kein Überlauf", await ohneUeberlauf(page));
  await page.locator("#zus-thema .thema-zeile").tap();
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
  r.check("Tipp auf die Zeile startet eine Sitzung nur mit Gabel", (await state(page, (d) => d.taktik.aktiv.filter)) === "fork");

  // ---- Für heute erledigt ----
  await setze(page, "d.taktik.aktiv = null; d.tagessitzung.erledigt.push({ datum: new Date().toLocaleDateString('sv-SE'), n: 10, ok: 7, lektion: null, schwaeche: 'pin', check: null });");
  await page.goto(url + "index.html#/heute/erledigt");
  await page.waitForTimeout(400);
  r.check("Für heute erledigt: Schwäche-Thema ist eine tippbare Zeile", await hoch(page, "#te-thema .thema-zeile") && /Schwäche-Thema von heute/.test(await page.textContent("#te-thema")));
  r.check("Für heute erledigt: kein Überlauf", await ohneUeberlauf(page));
  await page.locator("#te-thema .thema-zeile").tap();
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
  r.check("Tipp startet die Übung mit dem Thema", (await state(page, (d) => d.taktik.aktiv.filter)) === "pin");

  // Rückfrage bei laufender Tagessitzung: 'Sitzung fortsetzen' geht zur Tagessitzung, Verwerfen löscht auch den Lauf von heute
  await setze(page, "d.taktik.aktiv = { typ: 'sitzung', plan: [{ art: 'neu', puzzle: { id: 'x', themen: ['fork'], rating: 500 }, etikett: 'Neu' }], index: 0, ergebnisse: [], filter: '', start: new Date().toISOString(), tag: { datum: 'x' } }; d.tagessitzung.lauf = { datum: new Date().toLocaleDateString('sv-SE'), phase: 'raetsel', lektion: null, check: null, ergebnis: null };");
  await page.goto(url + "index.html#/heute/erledigt");
  await page.waitForTimeout(300);
  await page.locator("#te-thema .thema-zeile").tap();
  await page.click("#sf-zweit");
  await page.waitForFunction(async () => (await import("./js/storage.js")).store.get().taktik.aktiv?.filter === "pin", null, { timeout: 20000 });
  r.check("'Verwerfen und Thema üben' löscht auch den Lauf der Tagessitzung (kein Rest)", (await state(page, (d) => d.tagessitzung.lauf)) === null);
  r.check("keine Skriptfehler", page.__errors.length === 0, page.__errors.join("; "));
  await browser.close();
  server.close();
  r.done();
})();
