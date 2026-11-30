// Gemeinsame Themenzeile: Überall, wo ein Thema genannt wird (schwächstes Thema, Themenliste, Zusammenfassung), ist die ganze Zeile
// ein Knopf und startet eine Übung mit diesem Thema. Ein kleines "›" am Ende zeigt, dass sie tippbar ist; die Fläche ist mindestens 44 px hoch.
import { store } from "../storage.js";
import { themeLabel } from "../themes.js";
import { practiceTheme, startFromStatistik } from "../pages/taktik.js";
import { mitSitzungsFrage, zeigeFrage } from "./sitzung-frage.js";

// Startet die Übung mit diesem Thema (die Logik von practiceTheme). Läuft eine Sitzung, kommt die Rückfrage; fehlt die Einstufung, ein Hinweis.
export function uebeThema(tag) {
  if (!store.get().taktik.eingestuft) {
    zeigeFrage({
      text: "Zum Üben braucht die App deine Taktikstärke. Mache zuerst die Einstufung.",
      haupt: { text: "Einstufung starten", tun: () => startFromStatistik("einstufung") },
      zweit: { text: "Später", tun: () => {} },
    });
    return;
  }
  mitSitzungsFrage("Thema üben", () => practiceTheme(tag));
}

// Baut den Inhalt einer Listenzeile (<li>): ein Knopf über die ganze Zeile. zusatz: kleine Zeile unter dem Namen (Zahlen oder Erklärung).
export function themaZeile(tag, { zusatz = "", name = themeLabel(tag) } = {}) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "thema-zeile";
  b.dataset.thema = tag;
  b.setAttribute("aria-label", `Thema ${name} üben${zusatz ? `. ${zusatz}` : ""}`);
  const text = document.createElement("span");
  text.className = "tz-text";
  const n = document.createElement("strong");
  n.textContent = name;
  text.append(n);
  if (zusatz) {
    const z = document.createElement("span");
    z.className = "muted";
    z.textContent = zusatz;
    text.append(z);
  }
  const pfeil = document.createElement("span");
  pfeil.className = "tz-pfeil";
  pfeil.setAttribute("aria-hidden", "true");
  pfeil.textContent = "›";
  b.append(text, pfeil);
  b.addEventListener("click", () => uebeThema(tag));
  return b;
}
