// Vorsatz-Schleife (Teil C): Vorschlag nach der häufigsten Ursache, Wahl (ein Vorsatz gleichzeitig), Zeile über dem Brett in
// der nächsten Partie, sachliche Zahlenzeile im nächsten Rückblick. Echte Engine, 390 px, Touch.
const { startServer, launch, newPage, reporter, waehle } = require("./lib.cjs");

const ZUEGE = ["e2e4", "e7e5", "d1h5", "b8c6", "h5e5", "c6e5", "g1f3", "e5f3", "g2f3"];

async function seedPartie(page, id) {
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
  }, { id, zuege: ZUEGE });
}
async function until(page, fn, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn)) return true;
    await page.waitForTimeout(120);
  }
  throw new Error("Zeitüberschreitung: " + fn.toString().slice(0, 80));
}
const stand = (page) =>
  page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    const s = store.get().spielen;
    const letzte = s.partien[s.partien.length - 1];
    return { offen: s.vorsatz, aktiv: s.aktiv ? s.aktiv.vorsatzAus || null : "keine", letzte: { id: letzte.id, vorsatz: letzte.vorsatz, vorsatzAus: letzte.vorsatzAus }, anzahl: s.partien.length };
  });

async function neuePartieAufgeben(page, url) {
  await page.goto(url + "index.html#/spielen");
  await page.waitForTimeout(400);
  await waehle(page, "#sp-stufe", "1");
  await page.evaluate(() => { document.getElementById("sp-optionen").open = true; });
  if ((await page.getAttribute("#sp-sw-warnung", "aria-checked")) === "true") await page.click("#sp-sw-warnung");
  await page.click("#sp-btn-start");
  await page.waitForSelector("#sp-lauf:not([hidden])");
}

(async () => {
  const r = reporter("Vorsatz");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html#/spielen");
  await page.waitForTimeout(400);

  // --- Wahl im Rückblick ---
  await seedPartie(page, "p-dame");
  await page.goto(url + "index.html#/spielen/rueckblick/p-dame");
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  r.check("Am Ende steht 'Dein Vorsatz für die nächste Partie'", /Dein Vorsatz für die nächste Partie/.test(await page.textContent("#rb-vorsatz")));
  const saetze = await page.locator("#rb-vorsatz-liste button").allTextContents();
  r.check("Vier Sätze zur Auswahl", saetze.length === 4 && saetze[0] === "Wenn ich ziehen will, prüfe ich zuerst: Ist meine Figur danach gedeckt?" && saetze[3] === "Ich rochiere bis Zug 10.", JSON.stringify(saetze));
  r.check("Vorausgewählt nach der häufigsten Ursache (Figur eingestellt)", (await page.getAttribute('#rb-vorsatz-liste button[data-satz="figur"]', "aria-pressed")) === "true" && (await page.locator('#rb-vorsatz-liste [aria-pressed="true"]').count()) === 1);
  r.check("Vor dem Bestätigen ist noch nichts gespeichert", (await stand(page)).offen === null);
  r.check("Alle Vorsatz-Knöpfe mindestens 44 px hoch, kein Überlauf", await page.evaluate(() => [...document.querySelectorAll("#rb-vorsatz button")].every((b) => b.getBoundingClientRect().height >= 44) && document.documentElement.scrollWidth <= 390));
  await page.tap('#rb-vorsatz-liste button[data-satz="drohung"]');
  r.check("Anderen Satz wählen: genau einer ist gewählt", (await page.getAttribute('#rb-vorsatz-liste button[data-satz="drohung"]', "aria-pressed")) === "true" && (await page.locator('#rb-vorsatz-liste [aria-pressed="true"]').count()) === 1);
  await page.tap("#rb-vorsatz-ok");
  let st = await stand(page);
  r.check("Bestätigt: Vorsatz bei der Partie und als offener Vorsatz", st.offen && st.offen.satz === "drohung" && st.offen.von === "p-dame" && st.letzte.vorsatz && st.letzte.vorsatz.satz === "drohung", JSON.stringify(st.offen));
  await page.tap('#rb-vorsatz-liste button[data-satz="figur"]');
  await page.tap("#rb-vorsatz-ok");
  st = await stand(page);
  r.check("Neue Wahl ersetzt den alten Vorsatz (immer nur einer), Zähler 1 Figur", st.offen.satz === "figur" && st.offen.zaehler === 1 && st.letzte.vorsatz.satz === "figur", JSON.stringify(st.offen));
  r.check("Die Rückmeldung nennt den Vorsatz sachlich", /Übernommen für die nächste Partie: Figuren nicht einstellen\./.test(await page.textContent("#rb-vorsatz-status")), await page.textContent("#rb-vorsatz-status"));
  await page.tap("#rb-vorsatz-nein");
  st = await stand(page);
  r.check("Überspringen: kein Vorsatz mehr", st.offen === null && st.letzte.vorsatz === null);
  await page.tap("#rb-vorsatz-ok");
  r.check("Wieder übernommen (Vorbereitung für die nächste Partie)", (await stand(page)).offen.satz === "figur");

  // --- Nächste Partie: Zeile über dem Brett ---
  await neuePartieAufgeben(page, url);
  st = await stand(page);
  r.check("Beim Start ist der Vorsatz in der Partie und der offene Vorsatz geleert", st.aktiv && st.aktiv.satz === "figur" && st.aktiv.von === "p-dame" && st.aktiv.vorher === 1 && st.offen === null, JSON.stringify(st.aktiv));
  r.check("Die Zeile über dem Brett steht da und ist eingeklappt", (await page.locator("#sp-vorsatz").isVisible()) && !(await page.evaluate(() => document.getElementById("sp-vorsatz").open)));
  r.check("Die Zeile ist mindestens 44 px hoch", (await page.locator("#sp-vorsatz summary").boundingBox()).height >= 44);
  const yZeile = (await page.locator("#sp-vorsatz").boundingBox()).y;
  const yBrett = (await page.locator("#sp-board").boundingBox()).y;
  r.check("Sie steht über dem Brett", yZeile < yBrett);
  await page.tap("#sp-vorsatz summary");
  r.check("Ausklappen zeigt den Satz", (await page.textContent("#sp-vorsatz-text")) === "Wenn ich ziehen will, prüfe ich zuerst: Ist meine Figur danach gedeckt?" && (await page.locator("#sp-vorsatz-text").isVisible()));
  const brett1 = await page.locator("#sp-board").boundingBox();
  await page.tap("#sp-vorsatz summary");
  const brett2 = await page.locator("#sp-board").boundingBox();
  r.check("Das Brett bleibt beim Auf- und Zuklappen gleich groß", Math.abs(brett1.width - brett2.width) < 1 && brett2.width >= 380);
  await page.reload();
  await page.waitForSelector("#sp-lauf:not([hidden])");
  r.check("Nach Neuladen steht die Zeile weiter da", await page.locator("#sp-vorsatz").isVisible());
  r.check("Seite läuft bei 390 px nicht über", await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  await page.click("#sp-btn-aufgeben");
  await page.click("#sp-btn-aufgeben-ja");
  await page.waitForSelector("#sp-ende:not([hidden])");
  st = await stand(page);
  r.check("Die beendete Partie trägt den Vorsatz mit", st.letzte.vorsatzAus && st.letzte.vorsatzAus.satz === "figur" && st.letzte.vorsatzAus.vorher === 1, JSON.stringify(st.letzte.vorsatzAus));
  const neueId = st.letzte.id;

  // --- Nächster Rückblick: sachliche Zahlenzeile ---
  await page.goto(url + "index.html#/spielen/rueckblick/" + neueId);
  await page.waitForSelector("#rb-frage:not([hidden])");
  await page.tap('#rb-antworten button:has-text("Überspringen")');
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  const zeile = await page.textContent("#rb-vorsatz-zeile");
  r.check("Zahlenzeile: Vorsatz, diesmal 0, in der letzten Partie 1", zeile === "Vorsatz: Figuren nicht einstellen. Diesmal 0, in der letzten Partie 1.", zeile);
  r.check("Keine Wertung und keine Serie", !/Erfolg|Fehlschlag|geschafft|leider|Serie|Glückwunsch|super/i.test(zeile));
  r.check("Der Rückblick bietet wieder einen Vorsatz an (Rochade, da nichts Grobes gefunden)", (await page.getAttribute('#rb-vorsatz-liste button[data-satz="rochade"]', "aria-pressed")) === "true");

  // --- Übernommen ist verbraucht ---
  await neuePartieAufgeben(page, url);
  r.check("Die dritte Partie hat keine Vorsatz-Zeile (der Vorsatz galt nur für die nächste Partie)", (await page.locator("#sp-vorsatz").isHidden()) && (await stand(page)).aktiv === null);
  await page.click("#sp-btn-aufgeben");
  await page.click("#sp-btn-aufgeben-ja");
  await page.waitForSelector("#sp-ende:not([hidden])");
  r.check("Keine Skriptfehler", page.__errors.length === 0, page.__errors.join("; "));

  await browser.close();
  server.close();
  r.done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
