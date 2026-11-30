// Seite "Themen": jedes Thema mit einem erklärenden Satz; die ganze Zeile ist tippbar und startet die Übung.
// Die Einsteiger-Themen stehen oben.

import { BEGINNER_THEMES, orderedThemes, themeInfo } from "../themes.js";
import { themaZeile } from "../ui/thema-zeile.js";

const $ = (id) => document.getElementById(id);

function row(tag) {
  const li = document.createElement("li");
  li.append(themaZeile(tag, { zusatz: themeInfo(tag) }));
  return li;
}

export function onShowThemen() {
  if ($("themen-einstieg").children.length) return;
  for (const tag of orderedThemes()) {
    $(BEGINNER_THEMES.includes(tag) ? "themen-einstieg" : "themen-weitere").append(row(tag));
  }
}
