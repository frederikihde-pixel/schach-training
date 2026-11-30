// Doppeltipp-Zoom: touch-action auf allen bedienbaren Elementen, Eingabefelder mit mindestens 16 px, Schutz auf leeren Flächen.
// Hinweis: Den echten Doppeltipp-Zoom von iOS kann der Emulator nicht nachstellen. Geprüft werden die Ursache (der berechnete Wert von
// touch-action), das Viewport-Tag und das Verhalten des kleinen Schutz-Skripts; der Zoom selbst wird auf dem Handy geprüft.
const { startServer, launch, newPage, reporter } = require("./lib.cjs");

const SEITEN = ["heute", "heute/erledigt", "lernen", "lernen/themen", "lernen/mittelspiel", "lernen/endspiel", "lernen/eroeffnung", "lernen/eroeffnung/entwicklung", "lernen/mittelspiel/sicherheit", "lernen/lektion/gabel", "taktik/statistik", "spielen", "spielen/liste", "spielen/vorteil", "lernen/endspiel/grundmatt", "fortschritt", "brett", "einstellungen", "einstellungen/daten", "einstellungen/brett", "einstellungen/info"];
const BEDIENBAR = "button, a[href], input, select, textarea, summary, label, [role='button'], [role='switch'], [tabindex]:not([tabindex='-1']), .choice, .schritt, .neben";

(async () => {
  const r = reporter("touch-action und Doppeltipp-Zoom");
  const { server, url } = await startServer();
  const browser = await launch();
  const { page } = await newPage(browser);
  await page.goto(url + "index.html#/heute");
  await page.evaluate(async () => {
    const { store } = await import("./js/storage.js");
    store.update((d) => {
      d.taktik.eingestuft = true;
      d.taktik.staerke = 640;
      d.taktik.anzahl = 40;
      d.taktik.themen = { fork: { n: 8, ok: 4, ms: 80000 }, pin: { n: 6, ok: 2, ms: 60000 } };
    });
  });

  const viewport = await page.getAttribute('meta[name="viewport"]', "content");
  r.check("Viewport erlaubt das Zoomen mit zwei Fingern (kein user-scalable=no, kein maximum-scale)", !/user-scalable\s*=\s*(no|0)/i.test(viewport) && !/maximum-scale/i.test(viewport), viewport);

  let gesamt = 0;
  for (const s of SEITEN) {
    await page.goto(url + "index.html#/" + s);
    await page.waitForTimeout(350);
    const m = await page.evaluate((sel) => {
      const falsch = [];
      let n = 0;
      for (const e of document.querySelectorAll(sel)) {
        if (!e.offsetParent && getComputedStyle(e).position !== "fixed") continue;
        const b = e.getBoundingClientRect();
        if (b.width === 0 || b.height === 0) continue;
        n += 1;
        const ta = getComputedStyle(e).touchAction;
        if (ta !== "manipulation" && ta !== "none") falsch.push(`${e.tagName.toLowerCase()}#${e.id || e.className}: ${ta}`);
      }
      return { n, falsch: falsch.slice(0, 5) };
    }, BEDIENBAR);
    gesamt += m.n;
    r.check(`#/${s}: ${m.n} bedienbare Elemente haben touch-action manipulation oder none`, m.falsch.length === 0 && m.n > 0, m.falsch.join(" | "));
  }
  r.check("Insgesamt wurden viele Elemente geprüft", gesamt > 100, String(gesamt));
  r.check("html und body haben touch-action manipulation", await page.evaluate(() => getComputedStyle(document.documentElement).touchAction === "manipulation" && getComputedStyle(document.body).touchAction === "manipulation"));

  // Eingabefelder: mindestens 16 px (sonst zoomt iOS beim Fokussieren)
  for (const s of ["brett", "einstellungen", "lernen", "spielen"]) {
    await page.goto(url + "index.html#/" + s);
    await page.waitForTimeout(250);
    const kleine = await page.evaluate(() => [...document.querySelectorAll("input:not([type=hidden]):not([type=file]), select, textarea")].map((e) => ({ id: e.id, px: parseFloat(getComputedStyle(e).fontSize) })).filter((x) => x.px < 16));
    r.check(`#/${s}: Eingabe- und Auswahlfelder mindestens 16 px`, kleine.length === 0, JSON.stringify(kleine));
  }

  // Schutz-Skript
  await page.goto(url + "index.html#/lernen");
  await page.waitForTimeout(300);
  const probe = await page.evaluate(() => {
    const mk = (el, x, y) => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    const tipp = (el, x, y) => {
      const t = mk(el, x, y);
      el.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true, touches: [t], targetTouches: [t], changedTouches: [t] }));
      const e = new TouchEvent("touchend", { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [t] });
      el.dispatchEvent(e);
      return e.defaultPrevented;
    };
    const leer = document.createElement("div");
    leer.style.cssText = "position:fixed;left:0;top:0;width:100px;height:100px;";
    document.body.append(leer);
    const knopf = document.createElement("button");
    knopf.style.cssText = "position:fixed;left:200px;top:0;width:60px;height:60px;";
    document.body.append(knopf);
    const wait = (ms) => new Promise((res) => setTimeout(res, ms));
    return (async () => {
      const out = {};
      out.einzel = tipp(leer, 10, 10);
      out.zweiter = tipp(leer, 10, 10);
      await wait(400);
      out.langsam = tipp(leer, 10, 10);
      await wait(400);
      tipp(knopf, 210, 10);
      out.knopf = tipp(knopf, 210, 10);
      await wait(400);
      // Ziehen (Bewegung über 10 px) zählt nicht als Tipp
      tipp(leer, 10, 10);
      await wait(350);
      const t0 = mk(leer, 10, 10);
      leer.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, cancelable: true, touches: [t0], targetTouches: [t0], changedTouches: [t0] }));
      const t1 = mk(leer, 10, 60);
      leer.dispatchEvent(new TouchEvent("touchmove", { bubbles: true, cancelable: true, touches: [t1], targetTouches: [t1], changedTouches: [t1] }));
      const e = new TouchEvent("touchend", { bubbles: true, cancelable: true, touches: [], targetTouches: [], changedTouches: [t1] });
      leer.dispatchEvent(e);
      out.ziehen = e.defaultPrevented;
      leer.remove();
      knopf.remove();
      return out;
    })();
  });
  r.check("Schutz: ein einzelner Tipp wird nicht unterdrückt", probe.einzel === false);
  r.check("Schutz: der zweite schnelle Tipp auf einer leeren Fläche wird unterdrückt (kein Zoom)", probe.zweiter === true);
  r.check("Schutz: ein Tipp nach mehr als 300 ms wird nicht unterdrückt", probe.langsam === false);
  r.check("Schutz: zwei schnelle Tipps auf einem Knopf werden nie unterdrückt", probe.knopf === false);
  r.check("Schutz: Ziehen und Scrollen werden nicht unterdrückt", probe.ziehen === false);

  // Tippen funktioniert weiter: zwei schnelle Tipps auf einen Knopf lösen zwei Klicks aus
  await page.evaluate(() => {
    const b = document.createElement("button");
    b.id = "probe-knopf";
    b.textContent = "Probe";
    b.style.cssText = "position:fixed;left:100px;top:100px;width:100px;height:60px;z-index:99999;";
    window.__klicks = 0;
    b.addEventListener("click", () => window.__klicks++);
    document.body.append(b);
  });
  await page.tap("#probe-knopf");
  await page.tap("#probe-knopf");
  r.check("Zwei schnelle Tipps auf einen Knopf: zwei Klicks kommen an", (await page.evaluate(() => window.__klicks)) === 2);

  // Scrollen funktioniert weiter (lange Seite)
  await page.goto(url + "index.html#/einstellungen");
  await page.waitForTimeout(300);
  const scroll = await page.evaluate(() => {
    const el = document.scrollingElement;
    const vorher = el.scrollTop;
    el.scrollTop = 200;
    return { hoch: el.scrollHeight > window.innerHeight, nachher: el.scrollTop > vorher };
  });
  r.check("Die Seite lässt sich scrollen", scroll.hoch && scroll.nachher, JSON.stringify(scroll));
  r.check("keine Skriptfehler", page.__errors.length === 0, page.__errors.join("; "));
  await browser.close();
  server.close();
  r.done();
})();
