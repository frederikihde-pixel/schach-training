// "Ab hier neu spielen" (Teil E): startet aus der Stellung vor dem markierten Zug, mit Farbe und Stufe der Partie;
// zählt als "Fortsetzung ab Fehler", nicht in die normale Statistik, wird gespeichert und kann einen Rückblick bekommen.
// Echte Engine, 390 px, Touch.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

async function seedPartie(page, id, { zuege, farbe, stufe }) {
  await page.evaluate(async ({ id, zuege, farbe, stufe }) => {
    const { store } = await import("./js/storage.js");
    const { neueAktive, ende, eintrag, stellung } = await import("./js/partie.js");
    const a = neueAktive({ modus: "partie", farbe, stufe, warnung: false });
    a.zuege = zuege;
    a.aufgegeben = true;
    const e = eintrag(a, ende(stellung(a), a), { now: new Date("2026-11-18T18:30:00Z") });
    e.id = id;
    e.einschaetzung = "uebersprungen";
    store.update((d) => {
      d.spielen.partien.push(e);
    });
  }, { id, zuege, farbe, stufe });
}
async function until(page, fn, ms = 60000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await page.evaluate(fn)) return true;
    await page.waitForTimeout(120);
  }
  throw new Error("Zeitüberschreitung: " + fn.toString().slice(0, 90));
}
const stand = (page) =>
  page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    const { auswertung } = await import("./js/fortschritt.js");
    const s = store.get().spielen;
    return { aktiv: s.aktiv, gestartet: s.gestartet, partien: s.partien.length, versuche: s.versuche.map((v) => ({ id: v.id, modus: v.modus, fortsetzung: v.fortsetzung, stufe: v.stufe, farbe: v.farbe, startFen: v.startFen })), anzahlStatistik: auswertung(s, { warnung: false }).anzahl, anzahlMitWarnung: auswertung(s, { warnung: true }).anzahl };
  });
async function detailOeffnen(page, url, id, titelTeil) {
  await page.goto(url + "index.html#/spielen/rueckblick/" + id);
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  await page.locator("#rb-liste .rb-eintrag", { hasText: titelTeil }).first().tap();
  await page.waitForSelector("#rb-detail:not([hidden])");
}

(async () => {
  const r = reporter("Ab hier neu spielen");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html#/spielen");
  await page.waitForTimeout(400);

  // --- Weiß, Stufe 2: Dame wird in Zug 3 eingestellt ---
  await seedPartie(page, "p-dame", { zuege: ["e2e4", "e7e5", "d1h5", "b8c6", "h5e5", "c6e5", "g1f3", "e5f3", "g2f3"], farbe: "w", stufe: 2 });
  await detailOeffnen(page, url, "p-dame", "Dxe5+");
  r.check("Der Knopf 'Ab hier neu spielen' steht bei dem Patzer, mindestens 44 px hoch", (await page.locator("#rb-btn-neu").textContent()) === "Ab hier neu spielen" && (await page.locator("#rb-btn-neu").boundingBox()).height >= 44);
  r.check("Seite läuft bei 390 px nicht über", await page.evaluate(() => document.documentElement.scrollWidth <= 390));
  const vor = await stand(page);
  await page.tap("#rb-btn-neu");
  await page.waitForSelector("#sp-lauf:not([hidden])");
  let st = await stand(page);
  const sf = "r1bqkbnr/pppp1ppp/2n5/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3";
  r.check("Start aus der Stellung vor dem Zug (Dame auf h5, Weiß am Zug)", st.aktiv && st.aktiv.startFen === sf && st.aktiv.zuege.length === 0, st.aktiv && st.aktiv.startFen);
  r.check("Farbe und Stufe wie in der Partie (Weiß, Stufe 2)", st.aktiv.farbe === "w" && st.aktiv.stufe === 2);
  r.check("Sie zählt als 'Fortsetzung ab Fehler' (Zug 3), nicht als normale Partie", st.aktiv.modus === "fortsetzung" && st.aktiv.fortsetzung.nr === 3 && st.aktiv.fortsetzung.von === "p-dame" && /^Fortsetzung ab Fehler: Zug 3$/.test(await page.textContent("#sp-lauf-titel")), await page.textContent("#sp-lauf-titel"));
  r.check("Die Zahl der begonnenen Partien (Patzer-Warnung) bleibt gleich", st.gestartet === vor.gestartet);
  await page.waitForTimeout(500);
  r.check("Das Brett zeigt die Stellung (weiße Dame auf h5, Weiß unten)", await page.evaluate(() => { const q = [...document.querySelectorAll("#sp-board piece.queen.white")]; return q.length === 1 && q[0].cgKey === "h5"; }));
  await page.click("#sp-btn-aufgeben");
  await page.click("#sp-btn-aufgeben-ja");
  await page.waitForSelector("#sp-ende:not([hidden])");
  st = await stand(page);
  r.check("Beendet: gespeichert bei den Übungen als Fortsetzung, nicht bei den Partien", st.versuche.length === 1 && st.versuche[0].modus === "fortsetzung" && st.partien === vor.partien, JSON.stringify(st.versuche));
  r.check("Sie fließt nicht in die normale Stufenstatistik ein (weder ohne noch mit Warnung)", st.anzahlStatistik === vor.anzahlStatistik && st.anzahlMitWarnung === vor.anzahlMitWarnung, `${vor.anzahlStatistik} -> ${st.anzahlStatistik}`);
  r.check("Das Ende nennt den Weg zur nächsten Partie", (await page.textContent("#sp-ende-neu")) === "Neue Partie");
  const fortId = st.versuche[0].id;

  // Sie kann selbst einen Rückblick bekommen (Start aus einer Stellung)
  await page.goto(url + "index.html#/spielen/rueckblick/" + fortId);
  await page.waitForSelector("#rb-frage:not([hidden])");
  await page.tap('#rb-antworten button:has-text("Überspringen")');
  await until(page, () => !document.getElementById("rb-ergebnis").hidden);
  r.check("Die Fortsetzung hat einen eigenen Rückblick", /Ergebnis: verloren/.test(await page.textContent("#rb-ausgang")));
  r.check("Unter 'Meine Partien' heißt sie 'Fortsetzung ab Fehler'", await page.evaluate(async () => (await import("./js/pages/partien-liste.js")).titelText((await import("./js/storage.js")).store.get().spielen.versuche[0]).startsWith("Fortsetzung ab Fehler")));

  // --- Schwarz, Stufe 4: Schwarz erlaubt Matt in Zug 3 ---
  await seedPartie(page, "p-schwarz", { zuege: ["e2e4", "f7f6", "d2d4", "g7g5", "d1h5"], farbe: "b", stufe: 4 });
  await detailOeffnen(page, url, "p-schwarz", "g5");
  await page.tap("#rb-btn-neu");
  await page.waitForSelector("#sp-lauf:not([hidden])");
  st = await stand(page);
  r.check("Schwarz: Farbe b, Stufe 4, Stellung vor g5 mit Schwarz am Zug", st.aktiv.farbe === "b" && st.aktiv.stufe === 4 && / b KQkq/.test(st.aktiv.startFen) && st.aktiv.startFen.startsWith("rnbqkbnr/ppppp1pp/5p2/8/3PP3/8/PPP2PPP/RNBQKBNR"), st.aktiv.startFen);
  await page.waitForTimeout(500);
  r.check("Das Brett ist aus Sicht von Schwarz (Orientierung schwarz)", await page.evaluate(() => document.querySelector("#sp-board").classList.contains("orientation-black")));

  // --- Es läuft schon eine Partie: Rückfrage ---
  await detailOeffnen(page, url, "p-dame", "Dxe5+");
  await page.tap("#rb-btn-neu");
  r.check("Läuft schon eine Partie, kommt eine Rückfrage statt still zu ersetzen", await page.locator("#rb-neu-frage").isVisible() && (await page.evaluate(() => location.hash)) !== "#/spielen/lauf");
  r.check("Die Rückfrage-Knöpfe sind mindestens 44 px hoch", await page.evaluate(() => [...document.querySelectorAll("#rb-neu-frage button")].every((b) => b.getBoundingClientRect().height >= 44)));
  await page.tap("#rb-neu-nein");
  r.check("Abbrechen schließt die Rückfrage, die laufende Partie bleibt", (await page.locator("#rb-neu-frage").isHidden()) && (await stand(page)).aktiv.farbe === "b");
  await page.tap("#rb-btn-neu");
  await page.tap("#rb-neu-ja");
  await page.waitForSelector("#sp-lauf:not([hidden])");
  st = await stand(page);
  r.check("Verwerfen und neu spielen ersetzt die laufende Partie", st.aktiv.fortsetzung.von === "p-dame" && st.aktiv.farbe === "w");
  r.check("Keine Skriptfehler", page.__errors.length === 0, page.__errors.join("; "));

  await browser.close();
  server.close();
  r.done();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
