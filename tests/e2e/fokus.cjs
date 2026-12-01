// Fokus-Rückblick (Teil A): Ergebnis, Wendepunkt, Muster-Zeile, nur die 3 größten Einträge, der Rest ausklappbar.
// Echte Engine für die Beispielpartie mit bekanntem Patzer; eine künstliche Analyse mit 5 Einträgen für die Liste. 390 px, Touch.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const ZUEGE = ["e2e4", "e7e5", "d1h5", "b8c6", "h5e5", "c6e5", "g1f3", "e5f3", "g2f3"];

async function seedPartie(page, id, zuege = ZUEGE) {
  await page.evaluate(async ({ id, zuege }) => {
    const { store } = await import("./js/storage.js");
    const { neueAktive, ende, eintrag, stellung } = await import("./js/partie.js");
    const a = neueAktive({ modus: "partie", farbe: "w", stufe: 2, warnung: false });
    a.zuege = zuege;
    a.aufgegeben = true;
    const e = eintrag(a, ende(stellung(a), a), { now: new Date("2026-11-18T18:30:00Z") });
    e.id = id;
    e.einschaetzung = "uebersprungen";
    store.update((d) => {
      d.spielen.partien.push(e);
    });
  }, { id, zuege });
}
async function until(page, fn, arg, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn, arg)) return true;
    await page.waitForTimeout(120);
  }
  throw new Error("Zeitüberschreitung");
}

(async () => {
  const r = reporter("Fokus-Rückblick");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html#/spielen");
  await page.waitForTimeout(400);

  // --- Beispielpartie mit bekanntem Patzer (echte Engine) ---
  await seedPartie(page, "p-dame");
  await page.goto(url + "index.html#/spielen/rueckblick/p-dame");
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  r.check("Oben steht das Ergebnis", /^Ergebnis: verloren/.test(await page.textContent("#rb-ausgang")), await page.textContent("#rb-ausgang"));
  r.check("Wendepunkt ist der Dame-Zug (Zug 3)", /^Wendepunkt: Zug 3, Dxe5\+$/.test(await page.textContent("#rb-wende")), await page.textContent("#rb-wende"));
  r.check("Muster-Zeile: 1 Figur eingestellt", (await page.textContent("#rb-muster")) === "In dieser Partie: 1 Figur eingestellt", await page.textContent("#rb-muster"));
  r.check("Bei 1 Eintrag gibt es kein 'Weitere anzeigen'", await page.locator("#rb-btn-mehr").isHidden());
  r.check("Knopf 'Diese Stelle ansehen' mindestens 44 px hoch", (await page.locator("#rb-btn-wende").boundingBox()).height >= 44);
  await page.click("#rb-btn-wende");
  await page.waitForSelector("#rb-detail:not([hidden])");
  r.check("Der Wendepunkt öffnet die Stelle", /Zug 3: Dxe5\+/.test(await page.textContent("#rb-detail-titel")));
  await page.click("#rb-btn-liste");

  // --- Partie ohne groben Fehler ---
  await seedPartie(page, "p-ruhig", ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "g8f6"]);
  await page.goto(url + "index.html#/spielen/rueckblick/p-ruhig");
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  r.check("Ohne Fund: 'Keine groben Fehler gefunden' und 'Kein klarer Wendepunkt'", (await page.textContent("#rb-muster")) === "Keine groben Fehler gefunden" && (await page.textContent("#rb-wende")) === "Kein klarer Wendepunkt");
  r.check("Ohne Eintrag kein Knopf zur Stelle", await page.locator("#rb-btn-wende").isHidden());

  // --- Künstliche Analyse mit 5 Einträgen ---
  await seedPartie(page, "p-viele");
  await page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    const { ANALYSE_VERSION } = await import("./js/analyse.js");
    const z = ["e2e4", "e7e5", "d1h5", "b8c6", "h5e5", "c6e5", "g1f3", "e5f3", "g2f3"];
    const mk = (ply, art, ursache, verlust, san) => ({ ply, nr: Math.floor(ply / 2) + 1, uci: z[ply], san, art, ursache, phase: "eroeffnung", verlust, best: z[ply], bestSan: san, bestPv: [], lines: [], mattErlaubt: null, mattVerpasst: null, ungedeckt: null, text: `Text ${ply}` });
    const eintraege = [mk(0, "fehler", "sonstig", 190, "e4"), mk(2, "chance", "chance", 350, "Dh5"), mk(4, "patzer", "figur", 600, "Dxe5+"), mk(6, "fehler", "sonstig", 280, "Sf3"), mk(8, "fehler", "sonstig", 160, "gxf3")];
    const zuege = [{ ply: 0, nr: 1, verlust: 190, phase: "eroeffnung", art: "fehler", vor: 10, nach: -180 }, { ply: 2, nr: 2, verlust: 350, phase: "eroeffnung", art: "chance", vor: -180, nach: -100 }, { ply: 4, nr: 3, verlust: 600, phase: "eroeffnung", art: "patzer", vor: -100, nach: -700 }];
    store.update((d) => {
      d.spielen.analysen.push({ id: "p-viele", quelle: "partie", version: ANALYSE_VERSION, datum: "2026-11-18T19:00:00Z", farbe: "w", startFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", zuegeUci: z, zuege, eintraege, summe: { zuege: 5, patzer: 1, fehler: 3, chancen: 1, verlustSumme: 1580 } });
    });
  });
  await page.goto(url + "index.html#/spielen/rueckblick/p-viele");
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  const sichtbar = () => page.locator("#rb-liste li:not([hidden]) .rb-eintrag").allTextContents();
  let s = await sichtbar();
  r.check("Nur 3 Einträge sichtbar: Patzer, verpasste Chance, größter Fehler", s.length === 3 && /Dxe5\+ \(Patzer\)/.test(s[0]) && /\(Verpasste Chance\)/.test(s[1]) && /Sf3 \(Fehler\)/.test(s[2]), JSON.stringify(s));
  r.check("Wendepunkt aus den gespeicherten Bewertungen: erster Zug von über -50 auf unter -150 (Zug 1)", (await page.textContent("#rb-wende")) === "Wendepunkt: Zug 1, e4", await page.textContent("#rb-wende"));
  r.check("Muster: 1 Figur, 1 Chance, 3 sonstige Fehler", (await page.textContent("#rb-muster")) === "In dieser Partie: 1 Figur eingestellt, 1 Chance verpasst, 3 sonstige Fehler", await page.textContent("#rb-muster"));
  r.check("'Weitere 2 anzeigen' ist da, zu und mindestens 44 px hoch", (await page.textContent("#rb-btn-mehr")) === "Weitere 2 anzeigen" && (await page.getAttribute("#rb-btn-mehr", "aria-expanded")) === "false" && (await page.locator("#rb-btn-mehr").boundingBox()).height >= 44);
  await page.tap("#rb-btn-mehr");
  s = await sichtbar();
  r.check("Aufgeklappt: alle 5, letzter ist der kleinste Fehler", s.length === 5 && /gxf3/.test(s[4]));
  r.check("Aufgeklappt heißt der Knopf 'Weniger anzeigen'", (await page.textContent("#rb-btn-mehr")) === "Weniger anzeigen");
  await page.tap("#rb-btn-mehr");
  r.check("Wieder zugeklappt: 3 Einträge", (await sichtbar()).length === 3);
  await page.tap("#rb-liste li:first-child .rb-eintrag");
  await page.waitForSelector("#rb-detail:not([hidden])");
  await page.tap("#rb-btn-weiter-stelle");
  r.check("'Nächste Stelle' folgt der Reihenfolge der Liste (nach dem Patzer die verpasste Chance)", /Zug 2: Dh5/.test(await page.textContent("#rb-detail-titel")), await page.textContent("#rb-detail-titel"));
  r.check("Als Rätsel üben bleibt", await page.locator("#rb-btn-raetsel").isVisible());
  await page.tap("#rb-btn-liste");
  r.check("Seite läuft bei 390 px nicht über", await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  r.check("Alle Knöpfe mindestens 44 px hoch", await page.evaluate(() => [...document.querySelectorAll("#rb-ergebnis button")].filter((b) => b.offsetParent).every((b) => b.getBoundingClientRect().height >= 44)));

  await browser.close();
  server.close();
  r.done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
