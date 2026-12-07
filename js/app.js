import { addRoute, addRedirect, startRouter } from "./router.js";
import { onShowBrett } from "./pages/brett.js";
import { initInfo } from "./pages/mehr.js";
import { initDaten, onShowDaten } from "./pages/daten.js";
import { initTaktik, onShowTaktik, startThemenUebung } from "./pages/taktik.js";
import { initStatistik } from "./pages/statistik.js";
import { initFortschrittSeite, onShowFortschrittSeite } from "./pages/fortschritt-seite.js";
import { onShowThemen } from "./pages/themen.js";
import { initLernen, onShowLernenKarten, onShowBereich } from "./pages/lernen.js";
import { initLektion, onShowLektion } from "./pages/lektion.js";
import { initSicherheit, onShowSicherheit } from "./pages/sicherheit.js";
import { initEntwicklung, onShowEntwicklung } from "./pages/entwicklung.js";
import { onShowEinstellungen, initEinstellungen } from "./pages/einstellungen.js";
import { initSpielen, onShowSpielen } from "./pages/spielen.js";
import { initHeute, onShowHeute } from "./pages/heute.js";
import { initTagessitzung, onShowTagesende } from "./pages/tagessitzung.js";
import { initRueckblick } from "./pages/rueckblick.js";
import { initFortschritt } from "./pages/fortschritt.js";
import { initAuswertung, onShowAuswertung } from "./pages/auswertung.js";
import { rueckblick } from "./rueckblick.js";
import { initDesign } from "./design.js";
import { unterdrueckeDoppeltippZoom } from "./ui/doppeltipp.js";
import { initSitzungFrage } from "./ui/sitzung-frage.js";
import { initEinfuehrung } from "./pages/einfuehrung.js";
import { store, requestPersistence } from "./storage.js";

// Hauptorte (untere Leiste): Heute, Lernen, Spielen, Fortschritt. Einstellungen über das Zahnrad.
addRoute("heute", { page: "page-heute", tab: "heute", title: "Heute", onShow: onShowHeute });
addRoute("heute/erledigt", { page: "page-tagesende", tab: "heute", title: "Für heute erledigt", onShow: onShowTagesende, parent: "heute" });
addRoute("lernen", { page: "page-taktik", tab: "lernen", title: "Lernen", onShow: (p) => (onShowTaktik(p), onShowLernenKarten()) });
addRoute("lernen/themen", { page: "page-themen", tab: "lernen", title: "Themen", onShow: onShowThemen, parent: "lernen" });
addRoute("lernen/eroeffnung", { page: "page-bereich", tab: "lernen", title: "Eröffnung", onShow: onShowBereich, parent: "lernen" });
addRoute("lernen/mittelspiel", { page: "page-bereich", tab: "lernen", title: "Mittelspiel", onShow: onShowBereich, parent: "lernen" });
addRoute("lernen/lektion", { page: "page-lektion", tab: "lernen", title: "Lektion", onShow: onShowLektion, prefix: true, parent: "lernen", fokus: true });
addRoute("lernen/uebung", { page: "page-taktik", tab: "lernen", title: "Lernen", onShow: (p) => startThemenUebung(p.split("/")[2]), prefix: true, parent: "lernen" });
addRoute("lernen/mittelspiel/sicherheit", { page: "page-sicherheit", tab: "lernen", title: "Sicherheits-Check", onShow: onShowSicherheit, parent: "lernen/mittelspiel", fokus: true });
addRoute("lernen/eroeffnung/entwicklung", { page: "page-entwicklung", tab: "lernen", title: "Gute Entwicklungszüge", onShow: onShowEntwicklung, parent: "lernen/eroeffnung", fokus: true });
addRoute("lernen/endspiel", { page: "page-bereich", tab: "lernen", title: "Endspiel", onShow: onShowBereich, parent: "lernen" });
addRoute("spielen", { page: "page-spielen", tab: "spielen", title: "Spielen", onShow: onShowSpielen });
addRoute("spielen/vorteil", { page: "page-spielen", tab: "spielen", title: "Vorteil verwerten", onShow: onShowSpielen, parent: "spielen" });
addRoute("spielen/lauf", { page: "page-spielen", tab: "spielen", title: "Partie", onShow: onShowSpielen, parent: "spielen" });
addRoute("spielen/ende", { page: "page-spielen", tab: "spielen", title: "Ergebnis", onShow: onShowSpielen, parent: "spielen" });
addRoute("spielen/rueckblick", { page: "page-spielen", tab: "fortschritt", title: "Rückblick", onShow: onShowSpielen, prefix: true, parent: "fortschritt" });
addRoute("lernen/endspiel/grundmatt", { page: "page-spielen", tab: "lernen", title: "Grundmatts üben", onShow: onShowSpielen, parent: "lernen/endspiel" });
addRoute("fortschritt/arbeiten", { page: "page-auswertung", tab: "fortschritt", title: "Woran du arbeiten solltest", onShow: onShowAuswertung, parent: "fortschritt" });
addRoute("fortschritt", { page: "page-fortschritt", tab: "fortschritt", title: "Fortschritt", onShow: onShowFortschrittSeite });
// Einstellungen (Zahnrad) mit Unterseiten
addRoute("einstellungen", { page: "page-einstellungen", title: "Einstellungen", onShow: onShowEinstellungen });
addRoute("einstellungen/daten", { page: "page-daten", title: "Daten", onShow: onShowDaten, parent: "einstellungen" });
addRoute("einstellungen/brett", { page: "page-brett", title: "Freies Brett", onShow: onShowBrett, parent: "einstellungen" });
addRoute("einstellungen/info", { page: "page-info", title: "Info und Lizenzen", parent: "einstellungen" });

// Alte Adressen führen auf die neuen Orte
addRedirect("brett", "einstellungen/brett");
addRedirect("taktik", "lernen");
addRedirect("taktik/themen", "lernen/themen");
addRedirect("spielen/grundmatt", "lernen/endspiel/grundmatt");
addRedirect("spielen/partie", "spielen");
addRedirect("taktik/statistik", "fortschritt");
addRedirect("spielen/fortschritt", "fortschritt");
addRedirect("spielen/liste", "fortschritt");
addRedirect("mehr", "einstellungen");
addRedirect("mehr/einstellungen", "einstellungen");
addRedirect("mehr/darstellung", "einstellungen");
addRedirect("mehr/daten", "einstellungen/daten");
addRedirect("mehr/info", "einstellungen/info");

store.get();
initDesign();
unterdrueckeDoppeltippZoom();
initSitzungFrage();
// Bei jedem Start anfragen, ob der Browser die Daten dauerhaft behalten soll.
requestPersistence().then((result) => {
  store.status.persistence = result;
  document.dispatchEvent(new CustomEvent("persistence-checked"));
});

initInfo();
initDaten();
initTaktik();
initLernen();
initLektion();
initSicherheit();
initEntwicklung();
initSpielen();
initHeute();
initTagessitzung();
initRueckblick();
initFortschritt();
initAuswertung();
initFortschrittSeite();
initStatistik();
initEinstellungen();
startRouter();
rueckblick.fortsetzen(); // eine unterbrochene Analyse (Neuladen, App-Wechsel) geht weiter
initEinfuehrung();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => document.dispatchEvent(new CustomEvent("sw-ready")))
      .catch(() => {
        /* ohne Service Worker läuft die App weiter, nur nicht offline */
      });
  });
}
