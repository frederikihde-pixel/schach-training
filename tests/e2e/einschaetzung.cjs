// Selbsteinschätzung (Teil B): Frage vor der Analyse, Antwort gespeichert, ruhiger Vergleich, Überspringen ohne Wertung,
// Quote in Fortschritt (Partien) ab 5 Partien. Echte Engine, 390 px, Touch.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const ZUEGE = ["e2e4", "e7e5", "d1h5", "b8c6", "h5e5", "c6e5", "g1f3", "e5f3", "g2f3"];

async function seedPartie(page, id, { einschaetzung = null, zuege = ZUEGE } = {}) {
  await page.evaluate(async ({ id, zuege, einschaetzung }) => {
    const { store } = await import("./js/storage.js");
    const { neueAktive, ende, eintrag, stellung } = await import("./js/partie.js");
    const a = neueAktive({ modus: "partie", farbe: "w", stufe: 2, warnung: false });
    a.zuege = zuege;
    a.aufgegeben = true;
    const e = eintrag(a, ende(stellung(a), a), { now: new Date("2026-11-18T18:30:00Z") });
    e.id = id;
    e.einschaetzung = einschaetzung;
    store.update((d) => {
      d.spielen.partien.push(e);
    });
  }, { id, zuege, einschaetzung });
}
async function until(page, fn, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn)) return true;
    await page.waitForTimeout(120);
  }
  throw new Error("Zeitüberschreitung: " + fn.toString().slice(0, 80));
}
const gespeichert = (page, id) =>
  page.evaluate(async (id) => {
    const { store } = await import("./js/storage.js");
    const s = store.get().spielen;
    return { einschaetzung: (s.partien.find((p) => p.id === id) || {}).einschaetzung, lauf: !!s.analyseLauf, analysen: s.analysen.length };
  }, id);

(async () => {
  const r = reporter("Selbsteinschätzung");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html#/spielen");
  await page.waitForTimeout(400);

  // --- Frage vor der Analyse ---
  await seedPartie(page, "p-a");
  await page.goto(url + "index.html#/spielen/rueckblick/p-a");
  await page.waitForSelector("#rb-frage:not([hidden])");
  r.check("Die Frage 'Woran lag es für dich?' erscheint vor der Analyse", (await page.textContent("#rb-frage-titel")) === "Woran lag es für dich?");
  const texte = await page.locator("#rb-antworten button").allTextContents();
  r.check("Sechs Antworten in der verlangten Reihenfolge", JSON.stringify(texte) === JSON.stringify(["Figur eingestellt", "Drohung übersehen", "Angriff oder Matt verpasst", "Der Gegner war besser", "Weiß nicht", "Überspringen"]), JSON.stringify(texte));
  r.check("Alle Antworten mindestens 44 px hoch, kein Überlauf", await page.evaluate(() => [...document.querySelectorAll("#rb-antworten button")].every((b) => b.getBoundingClientRect().height >= 44) && document.documentElement.scrollWidth <= 390));
  let g = await gespeichert(page, "p-a");
  r.check("Vor der Antwort läuft noch keine Analyse", !g.lauf && g.analysen === 0 && g.einschaetzung === null);
  await page.tap('#rb-antworten button:has-text("Drohung übersehen")');
  g = await gespeichert(page, "p-a");
  r.check("Die Antwort wird mit der Partie gespeichert", g.einschaetzung === "drohung", g.einschaetzung);
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  r.check("Vergleich ruhig und sachlich: Vermutung gegen Analyse", (await page.textContent("#rb-vergleich")) === "Du hast vermutet: Drohung übersehen. Die Analyse zeigt: 1 Figur eingestellt.", await page.textContent("#rb-vergleich"));
  r.check("Keine Wertung wie richtig oder falsch", !/richtig|falsch|leider|gut gemacht|Erfolg/i.test(await page.textContent("#rb-vergleich")));
  await page.reload();
  await page.waitForTimeout(600);
  r.check("Nach Neuladen keine zweite Frage, der Vergleich steht noch da", (await page.locator("#rb-frage").isHidden()) && /Du hast vermutet: Drohung übersehen/.test(await page.textContent("#rb-vergleich")));

  // --- Überspringen und Weiß nicht: ohne Wertung ---
  for (const [id, text, wert] of [["p-b", "Überspringen", "uebersprungen"], ["p-c", "Weiß nicht", "unklar"]]) {
    await seedPartie(page, id);
    await page.goto(url + "index.html#/spielen/rueckblick/" + id);
    await page.waitForSelector("#rb-frage:not([hidden])");
    await page.tap(`#rb-antworten button:has-text("${text}")`);
    await until(page, () => !document.getElementById("rb-ergebnis").hidden);
    g = await gespeichert(page, id);
    r.check(`${text}: gespeichert, aber kein Vergleich`, g.einschaetzung === wert && (await page.locator("#rb-vergleich").isHidden()), g.einschaetzung);
    r.check(`${text}: die Muster-Zeile steht trotzdem da`, /Figur eingestellt/.test(await page.textContent("#rb-muster")));
  }

  // --- Quote in Fortschritt (Partien) ---
  await page.goto(url + "index.html#/fortschritt");
  await page.waitForTimeout(400);
  r.check("Unter 5 Partien mit Antwort: 'zu wenig Daten'", /zu wenig Daten/.test(await page.textContent("#fs-einschaetzung")), await page.textContent("#fs-einschaetzung"));

  // Weitere Partien mit fertigem Rückblick und Antwort (künstlich): 5 Partien zählen, 3 passen
  await page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    const { ANALYSE_VERSION } = await import("./js/analyse.js");
    const mk = (id, einschaetzung, ursachen) => {
      const p = JSON.parse(JSON.stringify(store.get().spielen.partien.find((x) => x.id === "p-a")));
      p.id = id;
      p.einschaetzung = einschaetzung;
      const eintraege = ursachen.map((u, i) => ({ ply: i * 2, nr: i + 1, uci: "e2e4", san: "e4", art: "patzer", ursache: u, phase: "eroeffnung", verlust: 400 }));
      store.update((d) => {
        d.spielen.partien.push(p);
        d.spielen.analysen.push({ id, quelle: "partie", version: ANALYSE_VERSION, datum: "2026-11-19T00:00:00Z", farbe: "w", startFen: p.startFen, zuegeUci: [], zuege: [], eintraege, summe: { zuege: 0, patzer: eintraege.length, fehler: 0, chancen: 0, verlustSumme: 0 } });
      });
    };
    mk("q1", "figur", ["figur", "figur", "drohung"]); // passt
    mk("q2", "drohung", ["matt", "figur"]); // Gleichstand: passt
    mk("q3", "chance", ["figur"]); // passt nicht
    mk("q4", "gegner", ["sonstig"]); // passt (nichts Grobes)
    mk("q5", "unklar", ["figur"]); // zählt nicht
  });
  await page.reload();
  await page.waitForTimeout(500);
  const t = await page.textContent("#fs-einschaetzung");
  r.check("Ab 5 Partien mit Antwort steht die Quote: p-a (nein), q1, q2, q4 passen, q3 nicht", /stimmte in 3 von 5 Partien/.test(t), t);
  r.check("Fortschritt läuft bei 390 px nicht über", await page.evaluate(() => document.documentElement.scrollWidth <= 390));

  await browser.close();
  server.close();
  r.done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
