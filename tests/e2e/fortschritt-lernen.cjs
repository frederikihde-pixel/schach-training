// Fortschritt, Abschnitt "Lernen": je Bereich eine Zeile mit dem Stand; Mittelspiel mit Trefferquote (ab 5 Versuchen je Thema) und
// Sicherheits-Check; keine neue Seite; kein Überlauf, Tippflächen mindestens 44 px.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const text = (page, sel) => page.evaluate((s) => document.querySelector(s).textContent.replace(/\s+/g, " ").trim(), sel);

(async () => {
  const r = reporter("Fortschritt: Lernen");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  const errors = page.__errors;
  await page.goto(url + "index.html#/fortschritt");
  await page.waitForSelector("#fl-liste .fl-zeile");
  await page.waitForTimeout(300);
  const leer = await page.evaluate(() => [...document.querySelectorAll("#fl-liste .fl-zeile")].map((li) => li.textContent.replace(/\s+/g, " ").trim()));
  r.check("neuer Nutzer: drei Zeilen Eröffnung, Mittelspiel, Endspiel", leer.length === 3 && /^Eröffnung/.test(leer[0]) && /^Mittelspiel/.test(leer[1]) && /^Endspiel/.test(leer[2]), JSON.stringify(leer));
  r.check("Eröffnung ohne Daten: 'Noch nicht begonnen.' und Entwicklungszüge 'zu wenig Daten'", /^Eröffnung\s*Noch nicht begonnen\. Entwicklungszüge: noch zu wenig Daten \(ab 5 Zügen\)\.$/.test(leer[0]), leer[0]);
  r.check("Endspiel ohne Daten: Schritte, Grundmatt 'noch keine Versuche', Endspiel-Rätsel 'zu wenig Daten'", /Noch nicht begonnen\. Grundmatt, Züge bis zum Matt \(letzte 5 Versuche\): Dame: noch keine Versuche, Turm: noch keine Versuche\. Endspiel-Rätsel: noch zu wenig Daten \(ab 5 Rätseln\)\.$/.test(leer[2]), leer[2]);
  r.check("Mittelspiel ohne Daten: 'zu wenig Daten' und 'Sicherheits-Check: noch nicht gemacht'", /Themen-Rätsel: noch zu wenig Daten \(ab 5 Rätseln je Thema\)\. Sicherheits-Check: noch nicht gemacht\./.test(leer[1]), leer[1]);

  await page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    const { markiereGesehen, registriereSicherheit } = await import("./js/lernen.js");
    store.update((d) => {
      d.taktik.themen = { fork: { n: 8, ok: 5, ms: 1 }, pin: { n: 4, ok: 4, ms: 1 }, mateIn1: { n: 10, ok: 9, ms: 1 }, kingsideAttack: { n: 20, ok: 1, ms: 1 }, endgame: { n: 10, ok: 7, ms: 1 } };
      for (const x of [14, 12, 10, 9, 8]) d.spielen.versuche.push({ id: "g" + x, modus: "grundmatt", art: "dame", matt: true, mattIn: x, stufenversion: 2, datum: new Date().toISOString() });
      d.spielen.versuche.push({ id: "t1", modus: "grundmatt", art: "turm", matt: true, mattIn: 15, stufenversion: 2, datum: new Date().toISOString() });
      markiereGesehen(d, "gabel");
      [5, 8, 7].forEach((x) => registriereSicherheit(d, x, 10));
    });
  });
  await page.reload();
  await page.waitForSelector("#fl-liste .fl-zeile");
  await page.waitForTimeout(300);
  const voll = await text(page, "#fl-liste .fl-zeile:nth-child(2)");
  r.check("Mittelspiel: Trefferquote nur über Themen der Lektionen mit mindestens 5 Versuchen (fork 5 von 8, mateIn1 9 von 10 = 14 von 18)", /Themen-Rätsel: 78 Prozent richtig \(14 von 18\)\./.test(voll), voll);
  r.check("Mittelspiel: Sicherheits-Check zuletzt: 5, 8, 7 von 10", /Sicherheits-Check zuletzt: 5, 8, 7 von 10\./.test(voll) && /Schritten erledigt/.test(voll), voll);
  const endspiel = await text(page, "#fl-liste .fl-zeile:nth-child(3)");
  r.check("Endspiel: Züge bis zum Matt der letzten 5 Grundmatt-Versuche (Dame im Mittel 10,6 = 11, Turm 15) und Trefferquote der Endspiel-Rätsel (7 von 10)", /Dame 11, Turm 15\./.test(endspiel) && /Endspiel-Rätsel: 70 Prozent richtig \(7 von 10\)\./.test(endspiel), endspiel);
  await page.evaluate(() => (document.querySelector("#page-fortschritt details.optionen").open = false));
  const sum = await page.evaluate(() => [...document.querySelectorAll("#page-fortschritt details summary")].map((s) => s.textContent.trim()));
  r.check("Themenliste ist eingeklappt ('Themen anzeigen')", sum.includes("Themen anzeigen"));
  await page.evaluate(() => { for (const d of document.querySelectorAll("#page-fortschritt details")) if (d.querySelector("#fl-themen")) d.open = true; });
  const je = await page.evaluate(() => [...document.querySelectorAll("#fl-themen li")].map((li) => li.textContent));
  r.check("Themenliste: nur Themen ab 5 Versuchen, mit deutschem Namen (Mittelspiel und Endspiel)", je.length === 3 && je.some((x) => /^Gabel5 von 8 richtig/.test(x)) && je.some((x) => /^Matt in 19 von 10 richtig/.test(x)) && je.some((x) => /^Endspiel7 von 10 richtig/.test(x)), JSON.stringify(je));
  const m = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: innerWidth, klein: [...document.querySelectorAll("#page-fortschritt a, #page-fortschritt button, #page-fortschritt summary")].filter((e) => e.offsetParent).filter((e) => { const b = e.getBoundingClientRect(); return b.width < 44 || b.height < 44; }).map((e) => e.id || e.textContent.trim().slice(0, 25)) }));
  r.check("kein Überlauf, Tippflächen mindestens 44 px", m.w === m.iw && m.klein.length === 0, JSON.stringify(m));
  r.check("Keine neue Seite: der Abschnitt steht auf #/fortschritt, Reiter Fortschritt markiert", (await page.evaluate(() => location.hash)) === "#/fortschritt" && (await page.getAttribute("#tab-fortschritt", "aria-current")) === "page");
  r.check("keine Skriptfehler", errors.length === 0, errors.join(" | "));
  await browser.close();
  server.close();
  r.done();
})();
