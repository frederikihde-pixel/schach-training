// Schutz gegen den Doppeltipp-Zoom auf leeren Flächen (iPhone). touch-action: manipulation in css/app.css deckt alle Elemente ab;
// dieses Stück fängt nur zwei schnelle Tipps auf Flächen ab, auf denen nichts bedienbar ist. Knöpfe, Links, Eingaben, Brett und alles
// Bedienbare bleiben unberührt, damit ein schnelles zweites Tippen (zum Beispiel auf "Weiter") nie verschluckt wird.
// Ziehen und Scrollen sind nicht betroffen: Nur ein touchend ohne Bewegung zählt als Tipp.
const FENSTER_MS = 300;
const BEDIENBAR = "button, a, input, select, textarea, summary, label, [role='button'], [role='switch'], [tabindex], .board, cg-board, .cg-wrap";

export function unterdrueckeDoppeltippZoom(root = document) {
  let letzter = 0;
  let startX = 0;
  let startY = 0;
  let bewegt = false;
  root.addEventListener(
    "touchstart",
    (e) => {
      const t = e.touches[0];
      if (!t) return;
      startX = t.clientX;
      startY = t.clientY;
      bewegt = false;
    },
    { passive: true },
  );
  root.addEventListener(
    "touchmove",
    (e) => {
      const t = e.touches[0];
      if (t && Math.hypot(t.clientX - startX, t.clientY - startY) > 10) bewegt = true;
    },
    { passive: true },
  );
  root.addEventListener(
    "touchend",
    (e) => {
      if (bewegt || e.touches.length > 0 || e.changedTouches.length !== 1) return;
      const jetzt = Date.now();
      const doppelt = jetzt - letzter < FENSTER_MS;
      letzter = jetzt;
      if (doppelt && e.cancelable && !(e.target.closest && e.target.closest(BEDIENBAR))) e.preventDefault();
    },
    { passive: false },
  );
}
