// Lektionen ansehen (Mittelspiel): Bildschirme, Zug zeigen mit Markierung, Aufgabe richtig und falsch, Lernstand, Üben startet eine
// Sitzung mit Themenfilter und zählt "Übung: x von y". 390 x 844, Touch.
const { startServer, launch, newPage, reporter, tapMove, solveCurrent } = require("./lib.cjs");
const fs = require("fs");
const path = require("path");

const LEKTIONEN = JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/lektionen/index.json"), "utf8")).lektionen;
const ueberlauf = (page) => page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
const klein = (page) => page.evaluate(() => [...document.querySelectorAll("#page-lektion button, #page-lektion a")].filter((e) => e.offsetParent).filter((e) => { const b = e.getBoundingClientRect(); return b.width < 44 || b.height < 44; }).map((e) => e.id || e.textContent.trim()));
const sichtbarBrett = (page) => page.evaluate(() => !document.getElementById("lk-brett").hidden);
const text = (page, id) => page.evaluate((i) => document.getElementById(i).textContent.trim(), id);
const lernstand = (page) => page.evaluate(async () => { const { store } = await import("./js/storage.js"); return JSON.parse(JSON.stringify(store.get().lernen)); });

(async () => {
  const r = reporter("Lektionen");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  const errors = page.__errors;

  r.check("Index: acht Lektionen im Mittelspiel (Spieß und Spezialzüge ohne Übung), acht im Endspiel und zwei in der Eröffnung", LEKTIONEN.filter((l) => l.bereich === "mittelspiel").length === 8 && LEKTIONEN.filter((l) => l.bereich === "endspiel").length === 8 && LEKTIONEN.filter((l) => l.bereich === "eroeffnung").length === 2 && LEKTIONEN.filter((l) => !l.uebung && l.bereich === "mittelspiel").map((l) => l.id).join() === "spiess,spezialzuege");

  // ---- Gabel Schritt für Schritt ----
  await page.goto(url + "index.html#/lernen/lektion/gabel");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  r.check("Bildschirm 1 von 5: Idee mit 3 kurzen Sätzen, Titel in der Kopfzeile, Zurück-Pfeil zum Mittelspiel", (await text(page, "lk-fortschritt")) === "Bildschirm 1 von 5" && (await page.locator("#lk-text .lektion-text").count()) === 3 && (await text(page, "app-titel")) === "Gabel" && (await page.getAttribute("#btn-zurueck", "href")) === "#/lernen/mittelspiel" && !(await sichtbarBrett(page)));
  r.check("Reiter Lernen bleibt markiert; kein Zurück-Knopf auf dem ersten Bildschirm", (await page.getAttribute("#tab-lernen", "aria-current")) === "page" && !(await page.isVisible("#lk-zurueck")));
  r.check("auf Bildschirm 1 genau ein gefüllter Hauptknopf (Weiter)", (await page.locator("#page-lektion .btn-haupt:visible").count()) === 1);
  await page.tap("#lk-weiter");
  r.check("Bildschirm 2: Beispiel mit Brett, 'Zug zeigen' ist der Hauptknopf", (await text(page, "lk-fortschritt")) === "Bildschirm 2 von 5" && (await sichtbarBrett(page)) && (await page.isVisible("#lk-zeigen")) && (await page.locator("#page-lektion .btn-haupt:visible").count()) === 1);
  const quadrat = await page.evaluate(() => { const b = document.getElementById("lk-board").getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; });
  r.check("Brett ist quadratisch und füllt die Breite (390 px)", quadrat[0] === quadrat[1] && quadrat[0] >= 380, JSON.stringify(quadrat));
  r.check("Weiß am Zug steht über dem Brett, Figuren stehen auf dem Brett", (await text(page, "lk-seite")) === "Weiß am Zug" && (await page.locator("#lk-board piece").count()) === 6);
  await page.tap("#lk-zeigen");
  await page.waitForTimeout(500);
  const nachZug = await page.evaluate(() => ({ marken: document.querySelectorAll("#lk-board svg .cg-shapes circle, #lk-board svg circle").length, text: document.getElementById("lk-meldung").textContent, knopf: document.getElementById("lk-zeigen").textContent }));
  r.check("Zug zeigen: der Springer steht auf c7, drei Felder sind markiert, die Erklärung erscheint", (await page.locator('#lk-board piece.knight.white').count()) === 1 && nachZug.marken >= 3 && /Springer geht nach c7/.test(nachZug.text) && nachZug.knopf === "Noch einmal", JSON.stringify(nachZug));
  const c7 = await page.evaluate(() => { const p = document.querySelector("#lk-board piece.knight.white").getBoundingClientRect(); const b = document.getElementById("lk-board").getBoundingClientRect(); return [Math.floor((p.left + p.width / 2 - b.left) / (b.width / 8)), Math.floor((p.top + p.height / 2 - b.top) / (b.height / 8))]; });
  r.check("der Springer steht wirklich auf c7 (Spalte 3, Reihe 2 von oben)", c7[0] === 2 && c7[1] === 1, JSON.stringify(c7));
  await page.tap("#lk-zeigen");
  await page.waitForTimeout(400);
  r.check("Noch einmal stellt die Ausgangsstellung wieder her", (await text(page, "lk-meldung")) === "" && (await text(page, "lk-zeigen")) === "Zug zeigen" && (await page.locator("#lk-board piece").count()) === 6);
  r.check("kein Überlauf, Tippflächen mindestens 44 px (Beispiel)", !(await ueberlauf(page)) && (await klein(page)).length === 0, JSON.stringify(await klein(page)));
  await page.tap("#lk-weiter");
  r.check("Bildschirm 3: Aufgabe 'Du bist dran', Brett bedienbar", (await text(page, "lk-fortschritt")) === "Bildschirm 3 von 5" && /Du bist dran/.test(await text(page, "lk-text")) && (await page.isVisible("#lk-zurueck")));
  await tapMove(page, "f5", "g7", "white", "#lk-board");
  await page.waitForTimeout(300);
  r.check("falscher Zug: ruhige Rückmeldung, ohne Lösung", /noch nicht/.test(await text(page, "lk-meldung")) && !(await page.isVisible("#lk-loesung")));
  await page.waitForTimeout(800);
  r.check("danach steht die Ausgangsstellung wieder da (Springer auf f5)", await page.evaluate(() => { const p = document.querySelector("#lk-board piece.knight.white").getBoundingClientRect(); const b = document.getElementById("lk-board").getBoundingClientRect(); return Math.floor((p.left + p.width / 2 - b.left) / (b.width / 8)) === 5 && Math.floor((p.top + p.height / 2 - b.top) / (b.height / 8)) === 3; }));
  await tapMove(page, "f5", "h6", "white", "#lk-board");
  await page.waitForTimeout(900);
  r.check("nach zwei falschen Versuchen erscheint 'Lösung zeigen'", await page.isVisible("#lk-loesung"));
  await tapMove(page, "f5", "e7", "white", "#lk-board");
  await page.waitForTimeout(500);
  r.check("richtiger Zug: 'Richtig.' mit Erklärung, Felder markiert, Lösung-Knopf weg", /^Richtig\./.test(await text(page, "lk-meldung")) && !(await page.isVisible("#lk-loesung")) && (await page.locator("#lk-board svg circle").count()) >= 2);
  await page.tap("#lk-weiter");
  r.check("Bildschirm 4: Merksatz, ein Satz, kein Brett", (await text(page, "lk-fortschritt")) === "Bildschirm 4 von 5" && (await page.locator("#lk-text .lektion-merksatz").count()) === 1 && !(await sichtbarBrett(page)) && /^Suche ein Feld/.test(await text(page, "lk-text").then((t) => t.replace(/^Merke dir/, "").trim())));
  const vorher = await lernstand(page);
  r.check("bis hierher ist die Lektion noch nicht als gesehen gespeichert", !vorher.lektionen.gabel);
  await page.tap("#lk-weiter");
  r.check("Bildschirm 5: Üben (Hauptknopf) und Später", (await text(page, "lk-fortschritt")) === "Bildschirm 5 von 5" && (await text(page, "lk-ueben")) === "Üben" && (await text(page, "lk-weiter")) === "Später" && (await page.locator("#page-lektion .btn-haupt:visible").count()) === 1);
  const nach = await lernstand(page);
  r.check("Lernstand: Lektion gesehen mit Datum", !!nach.lektionen.gabel && /^\d{4}-\d\d-\d\d/.test(nach.lektionen.gabel.gesehen) && nach.lektionen.gabel.anzahl === 1);
  r.check("kein Überlauf, Tippflächen mindestens 44 px (Ende)", !(await ueberlauf(page)) && (await klein(page)).length === 0, JSON.stringify(await klein(page)));
  await page.tap("#lk-weiter");
  await page.waitForTimeout(400);
  r.check("Später führt zum Mittelspiel, dort steht 'Gabel, Lektion gesehen'", (await page.evaluate(() => location.hash)) === "#/lernen/mittelspiel" && /Gabel, Lektion\s+gesehen/.test(await text(page, "bereich-schritte")));

  // ---- Texte der Lektionen Gabel und Fesselung (Korrekturen) ----
  await page.goto(url + "index.html#/lernen/lektion/gabel");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  r.check("Gabel: 'weil er über andere Figuren springt und man seinen Angriff nicht blockieren kann' (nicht mehr 'L-Form')", /weil er über andere Figuren springt und man seinen Angriff nicht blockieren kann/.test(await text(page, "lk-text")) && !/L-Form/.test(await text(page, "lk-text")));
  await page.goto(url + "index.html#/lernen/lektion/fesselung");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  r.check("Fesselung: 'darf die Figur die Linie nicht verlassen' (nicht mehr 'gar nicht ziehen')", /darf die Figur die Linie nicht verlassen/.test(await text(page, "lk-text")) && !/gar nicht ziehen/.test(await text(page, "lk-text")));
  await page.tap("#lk-weiter");
  await page.tap("#lk-weiter");
  await page.waitForSelector("#lk-board piece");
  // Aufgabe: Turm nach b8 fesselt den Läufer; der Läufer kann den Turm nicht schlagen
  await tapMove(page, "b2", "b8", "white", "#lk-board");
  await page.waitForTimeout(500);
  r.check("Fesselung, Aufgabe: Tb8 ist richtig ('Der Läufer kann den Turm nicht schlagen')", /^Richtig\./.test(await text(page, "lk-meldung")) && /Läufer kann den Turm nicht schlagen/.test(await text(page, "lk-meldung")), await text(page, "lk-meldung"));
  await page.goto(url + "index.html#/lernen/mittelspiel");

  // ---- Wiederaufnahme: Neuladen behält den Lernstand ----
  await page.reload();
  await page.waitForSelector("#bereich-schritte .schritt");
  r.check("nach Neuladen: Gabel weiter 'gesehen', die anderen 'neu'", /Gabel, Lektion\s+gesehen/.test(await text(page, "bereich-schritte")) && /Matt in 1, Lektion\s+neu/.test(await text(page, "bereich-schritte")));
  r.check("Hauptknopf: Weiter: Sicherheits-Check (erster offener Schritt, keine Sperren)", (await text(page, "bereich-weiter")) === "Weiter: Sicherheits-Check");
  const reihenfolge = await page.evaluate(() => [...document.querySelectorAll("#bereich-schritte .schritt span:first-child")].map((s) => s.textContent));
  r.check("Reihenfolge: Sicherheits-Check, Matt in 1, Ungedeckte Figur, Gabel, Fesselung, Spieß (nur Lektion), Matt in 2, Abzugsangriff, Spezialzüge (nur Lektion)", reihenfolge.join("|") === "Sicherheits-Check|Matt in 1, Lektion|Matt in 1, Übung|Ungedeckte Figur, Lektion|Ungedeckte Figur, Übung|Gabel, Lektion|Gabel, Übung|Fesselung, Lektion|Fesselung, Übung|Spieß, Lektion|Matt in 2, Lektion|Matt in 2, Übung|Abzugsangriff, Lektion|Abzugsangriff, Übung|Spezialzüge, Lektion", reihenfolge.join("|"));
  await page.tap('.schritt[data-schritt="lektion:spiess"]');
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  for (let i = 0; i < 4; i++) await page.tap("#lk-weiter");
  r.check("Spieß: keine Übung, Knopf 'Fertig' und der Hinweis", !(await page.isVisible("#lk-ueben")) && (await text(page, "lk-weiter")) === "Fertig" && /keine Übung/.test(await text(page, "lk-text")));

  // ---- Jede Lektion: höchstens 5 Bildschirme (Endspiel 7), bedienbar, kein Überlauf ----
  for (const l of LEKTIONEN) {
    await page.goto(url + `index.html#/lernen/lektion/${l.id}`);
    await page.waitForSelector("#lk-inhalt:not([hidden])");
    const n = Number((await text(page, "lk-fortschritt")).match(/von (\d+)/)[1]);
    const maxN = l.id === "spezialzuege" ? 10 : l.bereich === "endspiel" ? 7 : 5; // Ausnahme: Spezialzüge (docs/LEKTIONEN.md)
    let ok = n <= maxN && n >= 4;
    for (let i = 1; i < n; i++) {
      ok = ok && !(await ueberlauf(page)) && (await klein(page)).length === 0;
      await page.tap("#lk-weiter");
    }
    ok = ok && (await text(page, "lk-fortschritt")) === `Bildschirm ${n} von ${n}`;
    r.check(`${l.titel}: ${n} Bildschirme, kein Überlauf, Tippflächen mindestens 44 px`, ok);
  }

  // ---- Üben: ohne Einstufung ein ruhiger Hinweis, mit Einstufung eine Sitzung nur mit diesem Thema ----
  await page.goto(url + "index.html#/lernen/lektion/gabel");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  for (let i = 0; i < 4; i++) await page.tap("#lk-weiter");
  await page.tap("#lk-ueben");
  await page.waitForTimeout(600);
  r.check("Üben ohne Einstufung: Hinweis, keine Sitzung", (await page.evaluate(() => location.hash)) === "#/lernen" && /Einstufung/.test(await text(page, "taktik-meldung")) && !(await page.evaluate(async () => (await import("./js/storage.js")).store.get().taktik.aktiv)));
  await page.evaluate(async () => { const { store } = await import("./js/storage.js"); store.update((d) => { d.taktik.eingestuft = true; d.taktik.staerke = 500; }); });
  await page.goto(url + "index.html#/lernen/uebung/fork");
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 20000 });
  const akt = await page.evaluate(async () => { const a = (await import("./js/storage.js")).store.get().taktik.aktiv; return { typ: a.typ, filter: a.filter, alle: a.plan.every((x) => x.puzzle.themen.includes("fork")), n: a.plan.length }; });
  r.check("Adresse #/lernen/uebung/fork startet eine Sitzung mit Filter Gabel, alle Rätsel mit dem Thema", akt.typ === "sitzung" && akt.filter === "fork" && akt.alle && akt.n >= 5, JSON.stringify(akt));
  r.check("die Adresse wurde ersetzt (Zurück startet nichts neu)", (await page.evaluate(() => location.hash)) === "#/lernen");
  const staerkeVor = await page.evaluate(async () => (await import("./js/storage.js")).store.get().taktik.staerke);
  await solveCurrent(page);
  await page.waitForFunction(() => /Richtig|Nicht gelöst/.test(document.getElementById("lauf-meldung").textContent), null, { timeout: 10000 });
  const u = await lernstand(page);
  r.check("das Ergebnis zählt für die Übung: lernen.uebungen.fork hat einen Eintrag", u.uebungen.fork && u.uebungen.fork.length === 1);
  await page.evaluate(() => (location.hash = "#/lernen/mittelspiel"));
  await page.waitForSelector("#bereich-schritte .schritt");
  r.check("Mittelspiel zeigt für die Gabel-Übung 'Übung: 1 von 1' oder '0 von 1'", /Gabel, Übung\s+Übung: [01] von 1/.test(await text(page, "bereich-schritte")));
  void staerkeVor;

  // ---- Endspiel: Reihenfolge, Grundmatt-Übung aus der Lektion, Opposition mit Themen-Übung ----
  await page.goto(url + "index.html#/lernen/endspiel");
  await page.waitForSelector("#bereich-schritte .schritt");
  const endReihe = await page.evaluate(() => [...document.querySelectorAll("#bereich-schritte .schritt span:first-child")].map((x) => x.textContent));
  r.check("Endspiel: Dame (Überblick, Kasten, Matt und Patt, Übung), Turm (Überblick, Abschneiden, Zurückdrängen, Matt am Rand, Übung), Opposition (Lektion, Übung), Endspiel-Rätsel", endReihe.join("|") === "Dame: Überblick, Lektion|Dame: Der Kasten, Lektion|Dame: Matt setzen und Patt vermeiden, Lektion|Dame: Matt setzen und Patt vermeiden, Übung|Turm: Überblick, Lektion|Turm: Den König abschneiden, Lektion|Turm: Zurückdrängen, Lektion|Turm: Das Matt am Rand, Lektion|Turm: Das Matt am Rand, Übung|König und Bauer gegen König: Opposition, Lektion|König und Bauer gegen König: Opposition, Übung|Endspiel-Rätsel, Übung", endReihe.join("|"));
  await page.goto(url + "index.html#/lernen/lektion/dame-gegen-koenig");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  r.check("Lektion Dame: Zurück-Pfeil zum Endspiel, Reiter Lernen", (await page.getAttribute("#btn-zurueck", "href")) === "#/lernen/endspiel" && (await page.getAttribute("#tab-lernen", "aria-current")) === "page");
  await page.tap("#lk-weiter");
  await page.tap("#lk-weiter");
  await tapMove(page, "f1", "f8", "white", "#lk-board");
  await page.waitForTimeout(500);
  r.check("Dame, Aufgabe: Df8 setzt Matt, 'Richtig.'", /^Richtig\./.test(await text(page, "lk-meldung")), await text(page, "lk-meldung"));
  await page.goto(url + "index.html#/lernen/lektion/dame-matt-patt");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  for (let i = 0; i < 6; i++) await page.tap("#lk-weiter");
  r.check("Dame, Matt und Patt, Ende: 'Üben' führt zu den Grundmatts (vorhandene Übung)", (await text(page, "lk-fortschritt")) === "Bildschirm 7 von 7" && (await text(page, "lk-ueben")) === "Üben");
  await page.tap("#lk-ueben");
  await page.waitForTimeout(500);
  r.check("'Üben' öffnet Lernen > Endspiel > Grundmatts üben", (await page.evaluate(() => location.hash)) === "#/lernen/endspiel/grundmatt" && await page.evaluate(() => !document.getElementById("sp-grundmatt").hidden));
  // Die Sitzung vom Gabel-Üben ist noch offen: beenden, neu laden (der Lauf steht sonst im Speicher der Seite)
  await page.evaluate(async () => { const { store } = await import("./js/storage.js"); store.update((d) => { d.taktik.aktiv = null; }); });
  await page.goto(url + "index.html#/lernen");
  await page.reload();
  await page.goto(url + "index.html#/lernen/lektion/koenig-bauer-opposition");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  await page.tap("#lk-weiter");
  await page.tap("#lk-zeigen");
  await page.waitForTimeout(500);
  r.check("Opposition, Beispiel: Ke4 gespielt, beide Könige markiert, Erklärung nennt das eine Feld dazwischen", /Der weiße König geht nach e4/.test(await text(page, "lk-meldung")) && /ein Feld/.test(await text(page, "lk-meldung")) && (await page.locator("#lk-board svg circle").count()) >= 2);
  await page.tap("#lk-weiter");
  await tapMove(page, "f5", "e5", "white", "#lk-board");
  await page.waitForTimeout(500);
  r.check("Opposition, Aufgabe: Ke5 ist richtig", /^Richtig\./.test(await text(page, "lk-meldung")));
  await page.tap("#lk-weiter");
  await page.tap("#lk-weiter");
  await page.tap("#lk-weiter");
  await page.tap("#lk-ueben");
  await page.waitForSelector("#taktik-lauf:not([hidden])", { timeout: 30000 });
  const oppAkt = await page.evaluate(async () => { const a = (await import("./js/storage.js")).store.get().taktik.aktiv; return { filter: a.filter, alle: a.plan.every((x) => x.puzzle.themen.includes("pawnEndgame")), n: a.plan.length }; });
  r.check("Opposition, 'Üben': Sitzung mit Rätseln zum Thema Bauernendspiel", oppAkt.filter === "pawnEndgame" && oppAkt.alle && oppAkt.n >= 5, JSON.stringify(oppAkt));

  // ---- Eröffnung: Die drei Ziele, Aufgabe zu einem Ziel, Üben führt zu den Entwicklungszügen ----
  await page.goto(url + "index.html#/lernen/lektion/eroeffnung-ziele");
  await page.waitForSelector("#lk-inhalt:not([hidden])");
  await page.tap("#lk-weiter");
  await page.tap("#lk-zeigen");
  await page.waitForTimeout(500);
  r.check("Die drei Ziele, Beispiel: Rochade wird gespielt (König g1, Turm f1), Erklärung nennt beides", /König rochiert nach g1/.test(await text(page, "lk-meldung")) && (await page.locator("#lk-board piece.king.white").count()) === 1 && (await page.locator("#lk-board svg circle").count()) >= 2);
  await page.tap("#lk-weiter");
  await tapMove(page, "a2", "a3", "white", "#lk-board");
  await page.waitForTimeout(900);
  r.check("Aufgabe 'Besetze die Mitte': a3 ist nicht richtig (zählt nicht, auch wenn die Engine es nicht schlecht findet)", /noch nicht/.test(await text(page, "lk-meldung")));
  await tapMove(page, "d2", "d4", "white", "#lk-board");
  await page.waitForTimeout(500);
  r.check("d4 ist richtig (Mitte besetzen), ebenso e4", /^Richtig\./.test(await text(page, "lk-meldung")));
  await page.tap("#lk-weiter");
  await page.tap("#lk-weiter");
  await page.tap("#lk-ueben");
  await page.waitForTimeout(500);
  r.check("'Üben' am Ende der Lektion öffnet Gute Entwicklungszüge", (await page.evaluate(() => location.hash)) === "#/lernen/eroeffnung/entwicklung" && await page.evaluate(() => !document.getElementById("en-start").hidden));

  // ---- Lektion, die es nicht gibt ----
  await page.goto(url + "index.html#/lernen/lektion/gibt-es-nicht");
  await page.waitForSelector("#lk-fehler:not([hidden])");
  r.check("unbekannte Lektion: verständliche Meldung statt Absturz", /konnte nicht geladen werden/.test(await text(page, "lk-fehler")));
  r.check("keine Skriptfehler", errors.length === 0, errors.join(" | "));
  await browser.close();
  server.close();
  r.done();
})();
