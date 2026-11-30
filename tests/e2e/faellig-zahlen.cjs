// Fällige Wiederholungen: Mit 0, 3 und 37 fälligen Karten steht nirgends die Gesamtzahl. Der Hinweis bei Rückstau steht nur auf Lernen,
// der kleine Happen nimmt 5 (eigene Fehler zuerst, dann die ältesten, keine neuen Rätsel). 390 x 844, Touch.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const KARTEN = (n, eigene = 0) => `
  const k = (id, faellig, eigen) => ({ stufe: 1, faellig, raetsel: { id, eigen, themen: eigen ? ['eigenerFehler'] : ['fork'], fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', zuege: 'e2e4 e7e5 g1f3', rating: 800 } });
  for (let i = 0; i < ${n}; i++) { const id = 'n' + String(i).padStart(2, '0'); d.taktik.karten[id] = k(id, '2026-10-' + String(1 + (i % 28)).padStart(2, '0'), false); }
  for (let i = 0; i < ${eigene}; i++) { const id = 'e' + i; d.taktik.karten[id] = k(id, '2026-11-2' + i, true); }`;
const BASIS = "d.taktik.eingestuft = true; d.taktik.staerke = 1200; d.taktik.anzahl = 40; d.spielen.partien.push({ id: 'p1', datum: new Date(Date.now() - 86400000).toISOString(), modus: 'partie', farbe: 'w', stufe: 2, stufenversion: 2, ausgang: 'verloren', grund: 'Aufgabe', zuege: 3, pgn: '1. e4 e5' }); d.spielen.analysen.push({ id: 'p1', version: 1, summe: {}, eintraege: [] });";
const LEKTIONEN = "for (const id of ['matt-in-1','ungedeckte-figur','gabel','fesselung','spiess','matt-in-2','abzugsangriff','dame-gegen-koenig','dame-kasten','dame-matt-patt','turm-gegen-koenig','turm-abschneiden','turm-zurueckdraengen','turm-matt-am-rand','koenig-bauer-opposition','eroeffnung-ziele','eroeffnung-fehler']) d.lernen.lektionen[id] = { gesehen: new Date().toISOString(), zuletzt: new Date().toISOString(), anzahl: 1 };";

async function setze(page, js) {
  await page.evaluate(async (code) => {
    const { store } = await import("./js/storage.js");
    store.reset();
    store.update((d) => {
      d.einstellungen.einfuehrungGesehen = true;
      new Function("d", code)(d);
    });
  }, js);
}
const seitentext = async (page, route) => {
  await page.goto(page.__url + "index.html#/einstellungen"); // erst woanders hin, damit die Seite neu gezeichnet wird
  await page.goto(page.__url + "index.html#/" + route);
  await page.waitForTimeout(450);
  return page.evaluate(() => [...document.querySelectorAll(".page:not([hidden])")].map((p) => p.innerText).join("\n").replace(/\s+/g, " "));
};
const GESAMT = /\d+\s+(Wiederholungen?\s+(sind|ist)\s+)?fällig|Fällig\w*:?\s*\d|fällige Wiederholungen:?\s*\d/i;

(async () => {
  const r = reporter("Keine Gesamtzahl fälliger Wiederholungen");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  page.__url = url;
  await page.goto(url + "index.html#/heute");
  await page.waitForTimeout(400);

  for (const n of [0, 3, 37]) {
    await setze(page, BASIS + LEKTIONEN + KARTEN(n) + "d.tagessitzung.erledigt.push({ datum: new Date().toLocaleDateString('sv-SE'), n: 10, ok: 8, lektion: null, schwaeche: null, check: null });");
    const heuteErledigt = await seitentext(page, "heute");
    // Heute (Tagessitzung erledigt) und vor der Tagessitzung
    await setze(page, BASIS + LEKTIONEN + KARTEN(n));
    const heute = await seitentext(page, "heute");
    const lernen = await seitentext(page, "lernen");
    const fortschritt = await seitentext(page, "fortschritt");
    await setze(page, BASIS + LEKTIONEN + KARTEN(n) + "d.tagessitzung.erledigt.push({ datum: new Date().toLocaleDateString('sv-SE'), n: 10, ok: 8, lektion: null, schwaeche: 'fork', check: null });");
    await page.goto(url + "index.html#/heute/erledigt");
    await page.waitForTimeout(300);
    await page.locator("#te-mehr").tap();
    const erledigt = await seitentext(page, "heute/erledigt");
    await page.locator("#te-mehr").tap();
    const mehr = await page.evaluate(() => document.getElementById("te-mehr-liste").innerText.replace(/\s+/g, " "));
    const alle = { heuteErledigt, heute, lernen, fortschritt, erledigt, mehr };
    for (const [name, t] of Object.entries(alle)) {
      r.check(`${n} fällig, ${name}: keine Gesamtzahl`, !GESAMT.test(t) && (n < 37 || !/\b37\b/.test(t)), (t.match(GESAMT) || [""])[0] || (t.match(/\b37\b/) || [""])[0]);
    }
    r.check(`${n} fällig, Heute: nur die heutige Portion`, n === 0 ? /Die Sitzung bringt Neues/.test(heute) : n === 3 ? /Heute dabei: 3 Wiederholungen/.test(heute) : /Heute dabei: 6 Wiederholungen/.test(heute), heute.slice(0, 160));
    r.check(`${n} fällig, Heute: kein Rückstands-Hinweis`, !/Einige Wiederholungen warten/.test(heute));
    r.check(`${n} fällig, Lernen: Hinweis nur bei Rückstau (mehr als 20), mit dem Happen`, n === 37 ? /Einige Wiederholungen warten\. Eine kurze Runde reicht\./.test(lernen) && /Noch 5 Wiederholungen \(ca\. 3 Minuten\)/.test(lernen) : !/Einige Wiederholungen warten/.test(lernen) && !/Noch \d Wiederholung/.test(lernen), lernen.slice(0, 200));
    r.check(`${n} fällig, Mehr üben: Happen nur, wenn welche offen sind`, n === 0 ? !/Wiederholung/.test(mehr) : n === 3 ? /Noch 3 Wiederholungen \(ca\. 2 Minuten\)/.test(mehr) : /Noch 5 Wiederholungen \(ca\. 3 Minuten\)/.test(mehr), mehr);
    r.check(`${n} fällig: kein seitlicher Überlauf (Heute, Lernen, Fortschritt)`, await page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth));
  }

  // ---- Der Happen auf Lernen: 5 Wiederholungen, eigene Fehler zuerst, dann die ältesten, keine neuen Rätsel ----
  await setze(page, BASIS + LEKTIONEN + KARTEN(37, 2));
  await page.goto(url + "index.html#/lernen");
  await page.waitForTimeout(400);
  const knopf = await page.evaluate(() => { const b = document.getElementById("btn-happen"); const x = b.getBoundingClientRect(); return { sichtbar: !document.getElementById("taktik-rueckstau").hidden, h: Math.round(x.height), t: b.textContent }; });
  r.check("Lernen (Rückstau): Happen-Knopf sichtbar, mindestens 44 px", knopf.sichtbar && knopf.h >= 44 && knopf.t === "Noch 5 Wiederholungen (ca. 3 Minuten)", JSON.stringify(knopf));
  await page.locator("#btn-happen").tap();
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
  const plan = await page.evaluate(async () => { const a = (await import("./js/storage.js")).store.get().taktik.aktiv; return { typ: a.typ, tag: !!a.tag, art: a.plan.map((i) => i.art), ids: a.plan.map((i) => i.puzzle.id), filter: a.filter }; });
  r.check("Der Happen nimmt genau 5 Wiederholungen, keine neuen Rätsel", plan.ids.length === 5 && plan.art.every((a) => a === "wiederholung") && plan.typ === "sitzung" && !plan.tag, JSON.stringify(plan));
  r.check("Eigene Fehler zuerst (e0, e1), dann die ältesten (n00 und n28 vom 1. Oktober, n01 vom 2.)", plan.ids.join() === "e0,e1,n00,n28,n01", plan.ids.join());
  r.check("Der Happen zählt nicht als Tagessitzung", await page.evaluate(async () => (await import("./js/storage.js")).store.get().tagessitzung.lauf === null));

  // Rückstau-Hinweis nur ohne laufende Sitzung; Neuladen setzt die Sitzung fort
  await page.reload();
  await page.waitForTimeout(600);
  r.check("keine Skriptfehler", page.__errors.length === 0, page.__errors.join("; "));
  await browser.close();
  server.close();
  r.done();
})();
