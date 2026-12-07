// Seite "Woran du arbeiten solltest": ein Fall je Arbeitsfeld, Knöpfe führen zur richtigen Übung, wenig Daten, leerer Fall,
// aufklappbare Abschnitte, Tippflächen und kein Seitenüberlauf. 390 px, Touch.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const SCHWARZ = ["e7e5", "b8c6", "g8f6", "f8c5", "d7d6", "a7a6", "h7h6", "b7b6", "a6a5", "c8e6"];
const WEISS = {
  rochade: ["e2e4", "g1f3", "f1c4", "e1g1", "d2d3", "a2a3", "h2h3", "b2b3", "a3a4", "c2c3"],
  dame: ["e2e4", "d1h5", "g1f3", "f1c4", "d2d3", "a2a3", "h2h3", "b2b3", "a3a4", "c2c3"],
};

// Seed: n Partien mit den Angaben o; Rückblick mit den gewünschten Einträgen.
async function seed(page, n, o = {}, mitRueckblick = true) {
  await page.evaluate(async ({ n, o, mitRueckblick, SCHWARZ, WEISS }) => {
    const { store } = await import("./js/storage.js");
    const { STUFENVERSION } = await import("./js/stufen.js");
    const { ANALYSE_VERSION } = await import("./js/analyse.js");
    const partien = [];
    const analysen = [];
    for (let i = 0; i < n; i++) {
      const id = "a" + i;
      const ausgang = typeof o.ausgang === "function" ? o.ausgang(i) : o.ausgang || "verloren";
      partien.push({ id, datum: new Date(Date.UTC(2026, 10, 1, 10, i)).toISOString(), modus: "partie", farbe: "w", stufe: 2 + (i % 2), stufenversion: STUFENVERSION, ausgang, grund: "Matt", zuege: 30, halbzuege: 60, pgn: "1. e4 e5", warnung: false, warnungen: 0, trotzdem: 0 });
      if (!mitRueckblick) continue;
      const w = WEISS[o.eroeff || "rochade"];
      const e = [];
      const mk = (art, ursache, k, extra = {}) => e.push({ art, ursache, phase: "mittelspiel", nr: 12 + k, ply: 24 + k * 2, mattVerpasst: null, ...extra });
      for (let k = 0; k < (o.figur || 0); k++) mk("patzer", "figur", k);
      for (let k = 0; k < (o.drohung || 0); k++) mk("fehler", "drohung", k);
      for (let k = 0; k < (o.chance || 0); k++) mk("chance", "chance", k);
      const endPatzer = o.endPatzer || 0;
      const zuege = [{ ply: 0, nr: 1, phase: "eroeffnung", art: null, vor: 0, nach: 0, verlust: 0 }, { ply: 20, nr: 11, phase: "mittelspiel", art: null, vor: 0, nach: o.vorteil ? 400 : 0, verlust: 0 }];
      for (let k = 0; k < (o.endspiel || 0); k++) zuege.push({ ply: 100 + k, nr: 50 + k, phase: "endspiel", art: k < endPatzer ? "patzer" : null, vor: 0, nach: 0, verlust: 0 });
      for (let k = 0; k < 20; k++) zuege.push({ ply: 40 + k, nr: 20 + k, phase: "mittelspiel", art: k < 1 ? "patzer" : null, vor: 0, nach: 0, verlust: 0 });
      analysen.push({ id, version: ANALYSE_VERSION, farbe: "w", startFen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", zuegeUci: w.flatMap((x, i) => [x, SCHWARZ[i]]), zuege, eintraege: e, summe: { zuege: zuege.length, patzer: e.filter((x) => x.art === "patzer").length, fehler: 0, chancen: 0, verlustSumme: 0 } });
    }
    store.update((d) => {
      d.spielen.partien = partien;
      d.spielen.analysen = analysen;
      d.taktik.eingestuft = true;
      d.taktik.aktiv = null;
      d.taktik.staerke = 500;
    });
  }, { n, o, mitRueckblick, SCHWARZ, WEISS });
  await page.reload();
  await page.waitForSelector("#page-auswertung:not([hidden])");
}

(async () => {
  const r = reporter("Auswertung");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  const text = (sel) => page.innerText(sel);
  const felder = async () => page.$$eval("#aw-felder [data-feld]", (xs) => xs.map((x) => ({ id: x.dataset.feld, knoepfe: [...x.querySelectorAll("a")].map((a) => [a.textContent, a.getAttribute("href")], ), satz: x.querySelector("p").textContent })));
  const gehe = async () => {
    await page.goto(url + "index.html#/fortschritt/arbeiten");
    await page.waitForSelector("#page-auswertung:not([hidden])");
  };

  // --- Weg von Fortschritt ---
  await page.goto(url + "index.html#/fortschritt");
  await page.waitForSelector("#page-fortschritt:not([hidden])");
  r.check("Fortschritt > Partien hat den Link 'Woran du arbeiten solltest'", (await page.locator("#fs-arbeiten").count()) === 1);
  const fsText = await text("#page-fortschritt");
  r.check("Die Zahlen nach Stufe, Phase und Art stehen nicht mehr doppelt auf Fortschritt", !(await page.locator("#fs-stufen, #fs-phasen, #fs-arten").count()) && !/Rochade bis Zug 10/.test(fsText));
  await page.tap("#fs-arbeiten");
  await page.waitForSelector("#page-auswertung:not([hidden])");
  r.check("Der Link führt zur Auswertung, Reiter Fortschritt bleibt markiert", (await page.getAttribute("#tab-fortschritt", "aria-current")) === "page");

  // --- leer ---
  await gehe();
  let t = await text("#aw-felder");
  r.check("Ohne Partien: 'Noch zu wenig Daten. Spiele noch 5 Partien und schau dir den Rückblick an.'", /Noch zu wenig Daten\. Spiele noch 5 Partien und schau dir den Rückblick an\./.test(t), t);

  // --- unter 5, 5 bis 9, ab 10 ---
  await seed(page, 3, { figur: 2 });
  t = await text("#aw-felder");
  r.check("3 Rückblicke: noch 2 Partien, keine Arbeitsfelder", /Spiele noch 2 Partien/.test(t) && (await felder()).length === 0, t);
  await seed(page, 7, { figur: 2 });
  r.check("7 Rückblicke: Zahlen mit dem Hinweis 'noch nicht sicher'", /Noch nicht sicher/.test(await text("#aw-felder")) && (await felder()).length === 1);
  await seed(page, 10, { figur: 2 });
  r.check("10 Rückblicke: ohne den Hinweis", !/Noch nicht sicher/.test(await text("#aw-felder")));

  // --- ein Fall je Arbeitsfeld ---
  const faelle = [
    ["figur", { figur: 2 }, [["Ungedeckte Figur üben", "#/lernen/uebung/hangingPiece"], ["Sicherheits-Check", "#/lernen/mittelspiel/sicherheit"]], /In 10 von 10 Partien hast du mindestens eine Figur eingestellt/],
    ["drohung", { drohung: 2 }, [["Sicherheits-Check", "#/lernen/mittelspiel/sicherheit"]], /In 10 von 10 Partien hast du mindestens eine Drohung übersehen/],
    ["chance", { chance: 1 }, [["Matt in 1 üben", "#/lernen/uebung/mateIn1"], ["Matt in 2 üben", "#/lernen/uebung/mateIn2"]], /In 10 von 10 Partien hast du ein Matt oder einen Angriff verpasst/],
    ["vorteil", { vorteil: true, ausgang: "verloren" }, [["Vorteil verwerten", "#/spielen/vorteil"]], /In 10 von 10 Partien mit klarem Vorteil hast du nicht gewonnen/],
    ["eroeffnung", { eroeff: "dame", ausgang: "gewonnen" }, [["Lernen > Eröffnung", "#/lernen/eroeffnung"]], /In 10 von 10 Partien hast du die Dame vor Zug 8 gezogen/],
    ["endspiel", { endspiel: 4, ausgang: "verloren" }, [["Lernen > Endspiel", "#/lernen/endspiel"]], /10 von 10 Partien mit Endspiel hast du nicht gewonnen/],
  ];
  for (const [id, o, knoepfe, satz] of faelle) {
    await seed(page, 10, { ausgang: "gewonnen", ...o });
    const f = (await felder()).find((x) => x.id === id);
    r.check(`Feld ${id}: Satz mit Zahl und passende Knöpfe`, !!f && satz.test(f.satz) && JSON.stringify(f.knoepfe) === JSON.stringify(knoepfe), JSON.stringify(f));
    const erster = page.locator(`#aw-felder [data-feld="${id}"] a`).first();
    await erster.tap();
    const ziel = knoepfe[0][1];
    if (ziel.includes("/uebung/")) {
      await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
      const filter = await page.evaluate(async () => (await import("./js/storage.js")).store.get().taktik.aktiv.filter);
      r.check(`Feld ${id}: Der erste Knopf startet die Übung mit dem Thema ${ziel.split("/").pop()}`, filter === ziel.split("/").pop(), String(filter));
    } else {
      await page.waitForTimeout(300);
      r.check(`Feld ${id}: Der erste Knopf führt zu ${ziel}`, (await page.evaluate(() => location.hash)).startsWith(ziel), await page.evaluate(() => location.hash));
    }
    await gehe();
  }

  // --- höchstens 3, sortiert ---
  await seed(page, 10, { ausgang: "gewonnen", figur: 3, drohung: 2, chance: 1, eroeff: "dame" });
  const drei = await felder();
  r.check("Vier Felder über der Schwelle: nur 3 werden gezeigt", drei.length === 3, JSON.stringify(drei.map((x) => x.id)));

  // --- kein Feld ---
  await seed(page, 10, { ausgang: "gewonnen" });
  r.check("Keine Schwäche: 'Keine klare Schwäche gefunden. Spiele weiter und schau den Rückblick an.'", /Keine klare Schwäche gefunden\. Spiele weiter und schau den Rückblick an\./.test(await text("#aw-felder")), await text("#aw-felder"));

  // --- Abschnitte ---
  await seed(page, 12, { ausgang: "gewonnen", figur: 1 });
  const summaries = await page.locator("#page-auswertung details > summary").count();
  r.check("Fünf Zahlenabschnitte und der Hinweis sind aufklappbar (6 Zusammenfassungen)", summaries === 6, String(summaries));
  r.check("Zugeklappt: keine Zahlen sichtbar", await page.isHidden("#aw-orte"));
  for (const s of await page.locator("#page-auswertung details > summary").all()) await s.tap();
  const orte = (await text("#aw-orte")).replace(/\s+/g, " ");
  r.check("Wo die Fehler passieren: drei Phasen und erster Patzer", /Eröffnung \(Zug 1 bis 10\)/.test(orte) && /Mittelspiel/.test(orte) && /Endspiel/.test(orte) && /Dein erster Patzer kommt im Mittel in Zug \d+/.test(await text("#aw-erster")), orte);
  const urs = (await text("#aw-ursachen")).replace(/\s+/g, " ");
  r.check("Warum Fehler passieren: fünf Ursachen mit Zahl neben dem Balken", /Figur eingestellt 1,0 je Partie \(12\)/.test(urs) && /Drohung übersehen/.test(urs) && /Matt verpasst/.test(urs) && /Chance verpasst/.test(urs) && /Sonstiges/.test(urs) && (await page.locator(".aw-balken-fuell").count()) === 5, urs);
  const erg = (await text("#aw-ergebnisse")).replace(/\s+/g, " ");
  r.check("Ergebnisse nach Farbe und Stufe", /Weiß \(12 Partien\) 12 gewonnen/.test(erg) && /Schwarz \(0 Partien\)/.test(erg) && /Stufe 2/.test(erg) && /Stufe 3/.test(erg), erg);
  r.check("Entwicklung ab 10 Partien, sachlich", /^Zuletzt 1,0, davor 1,0 Patzer je Partie\. Das kann Zufall sein\.$/.test(await text("#aw-entwicklung")), await text("#aw-entwicklung"));
  const ero = (await text("#aw-eroeffnung")).replace(/\s+/g, " ");
  r.check("Eröffnung: vier Quoten", /in 12 von 12 Partien \(100 %\)/.test(ero) && (await page.locator("#aw-eroeffnung > div").count()) === 4, ero);
  r.check("Ehrlicher Hinweis: Computer, wenige Partien, kurze Analyse, kein Chess.com", (await page.locator("#aw-hinweis-liste li").count()) === 4 && /Chess\.com/.test(await text("#aw-hinweis-liste")));
  await seed(page, 7, { ausgang: "gewonnen" });
  for (const s of await page.locator("#page-auswertung details > summary").all()) if (await s.isVisible()) await s.tap();
  r.check("Unter 10 Partien: Entwicklung nennt, wann sie erscheint", /ab 10 Partien/.test(await text("#aw-entwicklung")));

  // --- Patzer-Warnung getrennt ---
  await page.selectOption("#aw-gruppe", "mit");
  r.check("Gruppe mit Patzer-Warnung: eigene Zählung (hier keine Partien)", /Mit Rückblick: 0/.test(await text("#aw-basis")) && /Noch zu wenig Daten/.test(await text("#aw-felder")));
  await page.selectOption("#aw-gruppe", "ohne");

  // --- Tippflächen und Überlauf ---
  await seed(page, 10, { ausgang: "gewonnen", figur: 2, chance: 1 });
  const klein = await page.evaluate(() => [...document.querySelectorAll("#page-auswertung a, #page-auswertung summary, #page-auswertung select")].filter((e) => e.offsetParent !== null).map((e) => [e.textContent.trim().slice(0, 30), Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]).filter(([, w, h]) => w < 44 || h < 44));
  r.check("Alle Tippflächen sind mindestens 44 x 44 px", klein.length === 0, JSON.stringify(klein));
  r.check("Seite läuft bei 390 px nicht über", await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  r.check("Keine Punkte, Abzeichen, Serien im Text", !/Punkte|Abzeichen|Serie|Streak|Bestenliste|Konfetti|Level/i.test(await text("#page-auswertung")));
  r.check("Keine Skriptfehler", page.__errors.length === 0, page.__errors.join("; "));

  await browser.close();
  server.close();
  r.done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
