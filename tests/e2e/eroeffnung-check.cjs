// Eröffnungs-Check (Teil F): vier Prüfungen aus den Zügen, ja oder nein, Link nach Lernen > Eröffnung,
// Anteil der Partien mit Rochade bis Zug 10 unter Fortschritt (ab 5 Partien). 390 px, Touch.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const MIT = ["e2e4", "e7e5", "g1f3", "b8c6", "f1c4", "f8c5", "e1g1", "g8f6", "d2d3", "d7d6", "b1c3", "e8g8"];
const OHNE = ["d2d3", "d7d6", "d1d2", "e7e6", "d2e3", "g8f6"]; // Dame früh, keine Rochade, keine Mitte
const SPAET = ["g1f3", "g8f6", "e2e3", "e7e6", "f1e2", "f8e7", "a2a3", "a7a6", "b2b3", "b7b6", "c2c3", "c7c6", "d2d3", "d7d6", "h2h3", "h7h6", "a3a4", "a6a5", "b3b4", "b6b5", "e1g1"]; // Rochade im 11. Zug

async function seedPartie(page, id, zuege, farbe = "w") {
  await page.evaluate(async ({ id, zuege, farbe }) => {
    const { store } = await import("./js/storage.js");
    const { neueAktive, ende, eintrag, stellung } = await import("./js/partie.js");
    const a = neueAktive({ modus: "partie", farbe, stufe: 2, warnung: false });
    a.zuege = zuege;
    a.aufgegeben = true;
    const e = eintrag(a, ende(stellung(a), a), { now: new Date("2026-11-18T18:30:00Z") });
    e.id = id;
    e.einschaetzung = "uebersprungen";
    store.update((d) => {
      d.spielen.partien.push(e);
    });
  }, { id, zuege, farbe });
}
async function until(page, fn, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn)) return true;
    await page.waitForTimeout(120);
  }
  throw new Error("Zeitüberschreitung");
}
async function check(page, url, id) {
  await page.goto(url + "index.html#/spielen/rueckblick/" + id);
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  return page.evaluate(() => [...document.querySelectorAll("#rb-check-liste > div")].map((r) => [r.querySelector("dt").textContent, r.querySelector("dd").textContent]));
}

(async () => {
  const r = reporter("Eröffnungs-Check");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html#/spielen");
  await page.waitForTimeout(400);

  // --- Partie mit Rochade ---
  await seedPartie(page, "p-mit", MIT);
  let c = await check(page, url, "p-mit");
  r.check("Vier Prüfungen mit den vorgegebenen Texten", JSON.stringify(c.map((x) => x[0])) === JSON.stringify(["Rochiert bis Zug 10", "Mitte besetzt (Bauer auf d4, e4, d5 oder e5 bis Zug 6)", "Mindestens 3 Springer oder Läufer entwickelt bis Zug 10", "Dame nicht vor Zug 8 gezogen"]), JSON.stringify(c));
  r.check("Beispiel mit Rochade in Zug 4: viermal ja", c.every((x) => x[1] === "ja"), JSON.stringify(c));
  r.check("Der Check steht im Rückblick und verweist auf Lernen > Eröffnung (Link mindestens 44 px)", (await page.locator("#rb-check-link").textContent()) === "Lernen > Eröffnung" && (await page.getAttribute("#rb-check-link", "href")) === "#/lernen/eroeffnung" && (await page.locator("#rb-check-link").boundingBox()).height >= 44);
  r.check("Seite läuft bei 390 px nicht über", await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  await page.tap("#rb-check-link");
  await page.waitForTimeout(400);
  r.check("Der Link führt zum Bereich Eröffnung", (await page.evaluate(() => location.hash)) === "#/lernen/eroeffnung");

  // --- Partie ohne Rochade, Dame früh ---
  await seedPartie(page, "p-ohne", OHNE);
  c = await check(page, url, "p-ohne");
  r.check("Beispiel mit früher Dame: viermal nein", c.every((x) => x[1] === "nein"), JSON.stringify(c));
  r.check("Kürzer als 10 Züge: ein ehrlicher Hinweis", await page.locator("#rb-check-kurz").isVisible());

  // --- Rochade erst im 11. Zug; Schwarz rochiert ---
  await seedPartie(page, "p-spaet", SPAET);
  c = await check(page, url, "p-spaet");
  r.check("Rochade erst im 11. Zug zählt nicht (nein), Dame nicht gezogen (ja), nur zwei Figuren entwickelt (nein), keine Mitte (nein)", c[0][1] === "nein" && c[3][1] === "ja" && c[2][1] === "nein" && c[1][1] === "nein", JSON.stringify(c));
  await seedPartie(page, "p-schwarz", MIT, "b");
  c = await check(page, url, "p-schwarz");
  r.check("Als Schwarz zählen nur die Schwarz-Züge (Rochade in Zug 6, e5, drei Figuren)", c.every((x) => x[1] === "ja"), JSON.stringify(c));

  // --- Fortschritt: Anteil mit Rochade ---
  await page.goto(url + "index.html#/fortschritt");
  await page.waitForTimeout(500);
  const t1 = await page.textContent("#fs-einschaetzung");
  r.check("Unter 5 Partien: 'zu wenig Daten' bei der Rochade", /Rochade bis Zug 10\s*zu wenig Daten/.test(t1), t1);
  await seedPartie(page, "p-x1", OHNE);
  await page.goto(url + "index.html#/fortschritt");
  await page.reload();
  await page.waitForTimeout(500);
  const t2 = await page.textContent("#fs-einschaetzung");
  r.check("Ab 5 Partien: Anteil mit Rochade bis Zug 10 (mit, ohne, später, Schwarz mit, ohne: 2 von 5)", /Rochade bis Zug 10in 2 von 5 Partien \(40 %\)/.test(t2), t2);
  r.check("Fortschritt läuft bei 390 px nicht über", await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  r.check("Keine Skriptfehler", page.__errors.length === 0, page.__errors.join("; "));

  await browser.close();
  server.close();
  r.done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
