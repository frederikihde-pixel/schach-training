// Kleine Rückfrage mit zwei Knöpfen, gemeinsam für alle Stellen, die etwas Neues üben wollen, während schon eine Sitzung läuft
// (Themen, eigenes Rätsel aus dem Rückblick, Standortbestimmung). Der Text nennt keine Seiten.
import { store } from "../storage.js";
import { fortsetzenSitzung } from "../pages/taktik.js";
import { fortsetzen as fortsetzenTagessitzung } from "../pages/tagessitzung.js";

const $ = (id) => document.getElementById(id);
let zuletztFokus = null;

export function schliesseFrage() {
  $("sitzung-frage").hidden = true;
  if (zuletztFokus && zuletztFokus.focus && document.contains(zuletztFokus)) zuletztFokus.focus();
  zuletztFokus = null;
}

// Zeigt die Rückfrage. haupt und zweit: { text, tun }. Der erste Knopf ist der Hauptknopf.
export function zeigeFrage({ text, haupt, zweit }) {
  zuletztFokus = document.activeElement;
  $("sf-text").textContent = text;
  const a = $("sf-haupt");
  const b = $("sf-zweit");
  a.textContent = haupt.text;
  b.textContent = zweit.text;
  a.onclick = () => {
    schliesseFrage();
    haupt.tun();
  };
  b.onclick = () => {
    schliesseFrage();
    zweit.tun();
  };
  $("sitzung-frage").hidden = false;
  a.focus();
}

// Führt `start` aus, wenn keine Sitzung läuft. Sonst die Rückfrage: "Sitzung fortsetzen" oder "Verwerfen und <weiter>".
// weiter: zum Beispiel "Thema üben". Verwerfen löscht nur die laufende Sitzung (die Tagessitzung von heute gilt dann als nicht angefangen).
export function mitSitzungsFrage(weiter, start) {
  const aktiv = store.get().taktik.aktiv;
  if (!aktiv) return start();
  zeigeFrage({
    text: "Es läuft gerade eine Sitzung.",
    haupt: { text: "Sitzung fortsetzen", tun: () => (aktiv.tag ? fortsetzenTagessitzung() : fortsetzenSitzung()) },
    zweit: {
      text: `Verwerfen und ${weiter}`,
      tun: () => {
        store.update((d) => {
          if (d.taktik.aktiv && d.taktik.aktiv.tag) d.tagessitzung.lauf = null;
          d.taktik.aktiv = null;
        });
        document.dispatchEvent(new CustomEvent("daten-geaendert"));
        start();
      },
    },
  });
}

export function initSitzungFrage() {
  $("sitzung-frage").addEventListener("click", (e) => {
    if (e.target === $("sitzung-frage")) schliesseFrage();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("sitzung-frage").hidden) schliesseFrage();
  });
}
