// Lernen: Reiter, drei Karten mit "Stand", Bereichsseiten mit Schritten und Status, Grundmatts im Endspiel, Weiterleitungen,
// kein Überlauf, Tippflächen mindestens 44 px (390 x 844, Touch).
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const INDEX = {
  version: 1,
  lektionen: [
    { id: "gabel", datei: "gabel.json", bereich: "mittelspiel", titel: "Gabel", thema: "fork", uebung: true },
    { id: "spiess", datei: "spiess.json", bereich: "mittelspiel", titel: "Spieß", thema: "skewer", uebung: false },
  ],
};

async function tippflaechen(page, sel) {
  return page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.offsetParent).filter((e) => { const b = e.getBoundingClientRect(); return b.width < 44 || b.height < 44; }).map((e) => e.id || e.textContent.trim().slice(0, 30)), sel);
}
const sichtbar = (page) => page.evaluate(() => [...document.querySelectorAll(".page")].filter((p) => !p.hidden).map((p) => p.id).join());
const ueberlauf = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);

(async () => {
  const r = reporter("Lernen: Struktur");
  const { server, url } = await startServer(0, { "/data/lektionen/index.json": { type: "application/json", body: JSON.stringify({ version: 1, lektionen: [] }) } });
  const browser = await launch();
  const { page } = await newPage(browser);
  const errors = page.__errors;

  // ---- Ohne Lektionen: Karten, Endspiel mit Grundmatts ----
  await page.goto(url + "index.html#/lernen");
  await page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    store.update((d) => { d.taktik.eingestuft = true; d.taktik.staerke = 500; });
  });
  await page.reload();
  await page.waitForSelector("#lernen-karte-mittelspiel");
  r.check("Reiter heißt Lernen und ist markiert", await page.evaluate(() => { const a = document.getElementById("tab-lernen"); return a.textContent.trim() === "Lernen" && a.getAttribute("aria-current") === "page" && !document.getElementById("tab-taktik"); }));
  r.check("Kopfzeile: Lernen, kein Zurück-Pfeil", await page.evaluate(() => document.getElementById("app-titel").textContent === "Lernen" && document.getElementById("btn-zurueck").hidden));
  r.check("oben Taktikstärke und Hauptknopf Rätsel-Sitzung", await page.evaluate(() => { const b = document.getElementById("btn-sitzung"); return !!b.offsetParent && b.textContent.trim() === "Rätsel-Sitzung" && /500/.test(document.getElementById("taktik-staerke").textContent); }));
  r.check("drei Karten in der Reihenfolge Eröffnung, Mittelspiel, Endspiel, jede mit Stand 'Noch nicht begonnen'", await page.evaluate(() => {
    const k = [...document.querySelectorAll("#page-taktik .karte")];
    return k.length === 3 && k.map((a) => a.querySelector("strong").textContent).join() === "Eröffnung,Mittelspiel,Endspiel" && k.every((a) => /Stand: Noch nicht begonnen/.test(a.textContent));
  }));
  r.check("Karten stehen unter dem Hauptknopf", await page.evaluate(() => document.getElementById("btn-sitzung").getBoundingClientRect().bottom <= document.getElementById("lernen-karte-eroeffnung").getBoundingClientRect().top));
  r.check("kein Überlauf, Tippflächen mindestens 44 px (Lernen)", !(await ueberlauf(page)) && (await tippflaechen(page, "#page-taktik a, #page-taktik button")).length === 0, JSON.stringify(await tippflaechen(page, "#page-taktik a, #page-taktik button")));

  await page.tap("#lernen-karte-endspiel");
  await page.waitForTimeout(300);
  r.check("Karte Endspiel öffnet die Bereichsseite, Kopfzeile Endspiel mit Zurück-Pfeil", (await page.evaluate(() => location.hash)) === "#/lernen/endspiel" && (await sichtbar(page)) === "page-bereich" && await page.evaluate(() => document.getElementById("app-titel").textContent === "Endspiel" && !document.getElementById("btn-zurueck").hidden && document.getElementById("btn-zurueck").getAttribute("href") === "#/lernen"));
  r.check("Reiter Lernen bleibt markiert", await page.evaluate(() => document.getElementById("tab-lernen").getAttribute("aria-current") === "page"));
  const schritte = await page.evaluate(() => [...document.querySelectorAll("#bereich-schritte .schritt")].map((b) => b.textContent.replace(/\s+/g, " ").trim()));
  r.check("Endspiel (ohne Lektionen-Liste): zwei Grundmatt-Übungen und die Endspiel-Rätsel, alle mit Status 'neu'", schritte.length === 3 && /Dame und König gegen König, Übung\s*neu/.test(schritte[0]) && /Turm und König gegen König, Übung\s*neu/.test(schritte[1]) && /Endspiel-Rätsel, Übung\s*neu/.test(schritte[2]), JSON.stringify(schritte));
  r.check("Hauptknopf nennt den empfohlenen nächsten Schritt", await page.evaluate(() => { const b = document.getElementById("bereich-weiter"); return !b.hidden && b.textContent.trim() === "Weiter: Dame und König gegen König, Übung" && document.querySelector("#bereich-schritte .schritt[data-empfohlen]").textContent.includes("Dame"); }));
  r.check("keine Sperren: jeder Schritt ist ein bedienbarer Knopf", await page.evaluate(() => [...document.querySelectorAll("#bereich-schritte .schritt")].every((b) => !b.disabled && !b.hasAttribute("aria-disabled"))));
  r.check("kein Überlauf, Tippflächen mindestens 44 px (Bereich)", !(await ueberlauf(page)) && (await tippflaechen(page, "#page-bereich a, #page-bereich button")).length === 0);

  await page.tap("#bereich-schritte li:nth-child(2) .schritt");
  await page.waitForTimeout(400);
  r.check("Grundmatt-Schritt öffnet die Grundmatt-Seite unter Lernen > Endspiel", (await page.evaluate(() => location.hash)) === "#/lernen/endspiel/grundmatt" && await page.evaluate(() => !document.getElementById("sp-grundmatt").hidden && document.getElementById("app-titel").textContent === "Grundmatts üben" && document.getElementById("btn-zurueck").getAttribute("href") === "#/lernen/endspiel" && document.getElementById("tab-lernen").getAttribute("aria-current") === "page"));
  await page.tap("#btn-zurueck");
  await page.waitForTimeout(300);
  r.check("Zurück-Pfeil führt zum Endspiel", (await page.evaluate(() => location.hash)) === "#/lernen/endspiel");

  // Status der Grundmatts aus den Versuchen (Daten und Statistik bleiben unverändert)
  await page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    store.update((d) => { d.spielen.versuche.push({ id: "g1", modus: "grundmatt", art: "dame", matt: true, mattIn: 7, stufenversion: 2, datum: new Date().toISOString() }, { id: "g2", modus: "grundmatt", art: "dame", matt: false, mattIn: null, stufenversion: 2, datum: new Date().toISOString() }); });
  });
  await page.reload();
  await page.waitForSelector("#bereich-schritte .schritt");
  const s2 = await page.evaluate(() => [...document.querySelectorAll("#bereich-schritte .schritt")].map((b) => b.textContent.replace(/\s+/g, " ").trim()));
  r.check("Status zeigt 'Übung: 1 von 2' für Dame, Turm bleibt 'neu'", /Übung: 1 von 2/.test(s2[0]) && /neu$/.test(s2[1]), JSON.stringify(s2));
  await page.goto(url + "index.html#/lernen");
  await page.waitForSelector("#lernen-karte-endspiel");
  const stand = await page.evaluate(() => ({ e: document.getElementById("lernen-stand-endspiel").textContent, m: document.getElementById("lernen-stand-mittelspiel").textContent }));
  r.check("Karte Endspiel zeigt den Stand, Mittelspiel bleibt 'Noch nicht begonnen'", stand.e === "0 von 3 Schritten erledigt" && stand.m === "Noch nicht begonnen", JSON.stringify(stand));

  // ---- Eröffnung und Mittelspiel ohne Schritte (kommen mit den Lektionen) ----
  await page.goto(url + "index.html#/lernen/eroeffnung");
  await page.waitForSelector("#bereich-hinweis");
  await page.waitForTimeout(200);
  r.check("Eröffnung (ohne Lektionen-Liste): ein Schritt 'Gute Entwicklungszüge, Übung', Hinweis auf das spätere Eröffnungssystem", await page.evaluate(() => document.querySelectorAll("#bereich-schritte .schritt").length === 1 && document.getElementById("bereich-weiter").textContent.trim() === "Weiter: Gute Entwicklungszüge, Übung" && /Ein festes Eröffnungssystem folgt später\./.test(document.getElementById("bereich-hinweis").textContent) && document.getElementById("app-titel").textContent === "Eröffnung"));

  // ---- Spielen: Grundmatts sind weg, Vorteil bleibt ----
  await page.goto(url + "index.html#/spielen");
  await page.waitForSelector("#sp-weg-vorteil");
  r.check("Spielen: keine Karte Grundmatts mehr, 'Vorteil verwerten' bleibt", await page.evaluate(() => !document.getElementById("sp-weg-grundmatt") && !!document.getElementById("sp-weg-vorteil").offsetParent));

  // ---- Themen-Übersicht unter Lernen ----
  await page.goto(url + "index.html#/lernen/themen");
  await page.waitForTimeout(400);
  r.check("Themen-Übersicht liegt unter Lernen (Zurück-Pfeil zu Lernen)", (await sichtbar(page)) === "page-themen" && (await page.evaluate(() => document.getElementById("btn-zurueck").getAttribute("href"))) === "#/lernen");
  r.check("keine Skriptfehler", errors.length === 0, errors.join(" | "));
  await browser.close();
  server.close();

  // ---- Mit Lektionen: Liste, Status, Empfehlung ----
  const s2srv = await startServer(0, { "/data/lektionen/index.json": { type: "application/json", body: JSON.stringify(INDEX) } });
  const b2 = await launch();
  const { page: p2 } = await newPage(b2);
  const e2 = p2.__errors;
  await p2.goto(s2srv.url + "index.html#/lernen/mittelspiel");
  await p2.waitForSelector("#bereich-schritte .schritt");
  const l1 = await p2.evaluate(() => [...document.querySelectorAll("#bereich-schritte .schritt")].map((b) => b.textContent.replace(/\s+/g, " ").trim()));
  r.check("Mittelspiel: Sicherheits-Check zuerst, dann Lektionen und Übungen in Reihenfolge; Spieß hat nur die Lektion (keine Übung)", JSON.stringify(l1) === JSON.stringify(["Sicherheits-Check neu", "Gabel, Lektion neu", "Gabel, Übung neu", "Spieß, Lektion neu"]), JSON.stringify(l1));
  r.check("Hauptknopf: Weiter: Sicherheits-Check (erster offener Schritt)", await p2.evaluate(() => document.getElementById("bereich-weiter").textContent.trim() === "Weiter: Sicherheits-Check"));
  await p2.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    const { markiereGesehen, registriereUebung, registriereSicherheit } = await import("./js/lernen.js");
    store.update((d) => { registriereSicherheit(d, 7, 10); markiereGesehen(d, "gabel"); [1, 1, 1, 0].forEach((ok) => registriereUebung(d, "fork", !!ok)); });
  });
  await p2.reload();
  await p2.waitForSelector("#bereich-schritte .schritt");
  const l2 = await p2.evaluate(() => ({ s: [...document.querySelectorAll("#bereich-schritte .schritt")].map((b) => b.textContent.replace(/\s+/g, " ").trim()), w: document.getElementById("bereich-weiter").textContent.trim(), st: document.getElementById("bereich-stand").textContent }));
  r.check("nach Lernstand: 'gesehen', 'Übung: 3 von 4', empfohlen ist die Übung (erst ab 10 erledigt)", JSON.stringify(l2.s) === JSON.stringify(["Sicherheits-Check Zuletzt: 7 von 10", "Gabel, Lektion gesehen", "Gabel, Übung Übung: 3 von 4", "Spieß, Lektion neu"]) && l2.w === "Weiter: Gabel, Übung", JSON.stringify(l2));
  r.check("Stand der Bereichsseite: '2 von 4 Schritten erledigt'", l2.st === "2 von 4 Schritten erledigt", l2.st);
  r.check("keine Skriptfehler (mit Lektionen)", e2.length === 0, e2.join(" | "));
  await b2.close();
  s2srv.server.close();
  r.done();
})();
