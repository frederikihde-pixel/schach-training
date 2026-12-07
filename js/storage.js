// Zentrale Datenhaltung. Alle Daten der App liegen unter EINEM Schlüssel in localStorage
// (nur lokal im Browser, kein Server). Der Aufbau ist versioniert; ältere Stände werden
// über MIGRATIONS auf die aktuelle Version gebracht.

import { PRUEFSET_IDS, DEFAULT_PRUEFSET } from "./pruefsets.js";

export const APP_ID = "schach-training";
export const STORAGE_KEY = "schach-training";
export const SCHEMA_VERSION = 12;
export const EXPORT_REMINDER_DAYS = 14;

// Begrenzungen, damit die Daten klein bleiben (localStorage hat etwa 5 MB).
export const CAPS = { versuche: 500, verlauf: 500, sitzungen: 200, standort: 100 };
// Spielen: die letzten 30 Partien und die letzten 100 Versuche (Grundmatts, Vorteil). Eine Partie ist mit
// PGN etwa 1 bis 3 KB groß; zusammen bleibt das weit unter der Grenze von etwa 5 MB.
// Analysen: höchstens 50 fertige Rückblicke (je etwa 2 bis 5 KB); eigene Rätsel: höchstens 300 (Kurzangaben, die
// Rätsel selbst liegen als Karten im Wiederholungssystem).
export const SPIELEN_CAPS = { partien: 30, versuche: 100, analysen: 50, eigene: 300 };

// Lernen: je Thema die letzten 10 Übungsergebnisse (Anzeige "Übung: 7 von 10"), die letzten 20 Durchgänge des Sicherheits-Checks.
// Lektionen: ein kleiner Eintrag je gesehener Lektion (es gibt nur wenige Dutzend).
export const LERNEN_CAPS = { uebung: 10, sicherheit: 20 };

// Tagessitzung: die letzten 10 Schwäche-Themen (für das Wechseln) und die letzten 60 erledigten Tage.
export const TAGES_CAPS = { schwaeche: 10, erledigt: 60 };
export const TAGES_GROESSEN = ["kurz", "normal", "lang"];
export const PRUEFZEITEN = ["schnell", "normal", "genau"]; // Suchzeit der zweiten Prüfung im Rückblick (0,8 s, 1,5 s, 3 s je markierter Stellung)

const DAY_MS = 24 * 60 * 60 * 1000;

export function defaults(now = new Date()) {
  return {
    app: APP_ID,
    version: SCHEMA_VERSION,
    erstelltAm: now.toISOString(),
    letzterExport: null,
    einstellungen: {
      brettDesign: "klassisch", // neue Nutzer: Klassisch; bisherige behalten Dunkel (Migration)
      einfuehrungGesehen: false,
      denkhilfe: true, // Hinweiszeile vor den ersten Rätseln (nur Anfänger), abschaltbar
      chesscomWertung: null, // freiwillig, nur lokal: für den Vorschlag der Startstufe
      zuruecknahme: false, // Standard für "Zug zurücknehmen erlauben" bei neuen Partien
      patzerWarnung: null, // Standard der Patzer-Warnung: null = automatisch (an für die ersten 3 Partien), sonst true/false
      pruefset: null, // Prüfset der Standortbestimmung: null = automatisch (nach Taktikstärke), sonst "einsteiger" oder "fortgeschritten"
      pruefzeit: "normal", // zweite Prüfung im Rückblick: "schnell" (0,8 s), "normal" (1,5 s) oder "genau" (3 s) je markierter Stellung
      regelhinweise: true, // ruhige Regelhinweise im Spiel (heute: en passant), abschaltbar
      tagessitzung: "normal", // Länge der Tagessitzung: "kurz" (6 Rätsel), "normal" (10) oder "lang" (15)
    },
    spielen: {
      partien: [], // abgeschlossene Partien gegen den Computer (höchstens SPIELEN_CAPS.partien)
      versuche: [], // Versuche in Grundmatts und Vorteil verwerten (höchstens SPIELEN_CAPS.versuche)
      aktiv: null, // laufende Partie oder Übung (wird nach jedem Zug gespeichert)
      gestartet: 0, // Zahl aller begonnenen Partien, Grundlage für den Vorschlag der Patzer-Warnung
      analysen: [], // fertige Rückblicke (js/analyse.js), je Partie einer
      analyseLauf: null, // laufende Analyse mit den bisherigen Ergebnissen (wird nach jeder Stellung gespeichert)
      eigene: [], // Kurzangaben zu eigenen Rätseln aus Fehlern (Herkunft, Datum); die Rätsel liegen in taktik.karten
      vorsatz: null, // offener Vorsatz für die nächste Partie: { satz, von (Id der Partie), zaehler } (wird beim Start der nächsten Partie übernommen und geleert)
    },
    lernen: {
      lektionen: {}, // je Lektions-Id: { gesehen: ISO-Datum der ersten Ansicht, zuletzt: ISO-Datum, anzahl }
      uebungen: {}, // je Thema die letzten Übungsergebnisse: [{ t: ISO-Datum, ok: true/false }]
      sicherheit: [], // Durchgänge des Sicherheits-Checks: { t, richtig, von }
    },
    tagessitzung: {
      rueckstau: false, // viele Wiederholungen liegen an (mehr als 20): bis weniger als 10 anliegen, sind bis zu 6 pro Tag erlaubt
      schwaeche: [], // gewählte Schwäche-Themen der letzten Tage: { datum, tag }
      lektionDatum: null, // Tag, an dem zuletzt eine neue Lektion vorgeschlagen wurde (höchstens eine pro Tag)
      lauf: null, // die Tagessitzung von heute: { datum, phase, lektion, check } (Rätsel stehen in taktik.aktiv)
      erledigt: [], // erledigte Tage: { datum, n, ok }
    },
    taktik: {
      staerke: null, // geschätzte Taktikstärke, null bis zur Einstufung
      eingestuft: false,
      anzahl: 0, // Zahl der gewerteten Rätsel (bestimmt den K-Wert)
      versuche: [], // letzte Einzelversuche
      themen: {}, // Zähler je Thema
      karten: {}, // Wiederholungs-Karten (Leitner) je Rätsel-Id
      gesehen: {}, // bereits gespielte Rätsel-Ids
      sitzungen: [], // abgeschlossene Sitzungen
      verlauf: [], // Verlauf der geschätzten Stärke
      standort: [], // Ergebnisse der Standortbestimmung (mit Datum und Prüfset)
      aktiv: null, // laufende Sitzung
    },
  };
}

// Von Version n auf n+1. Version 0 = Objekt ohne Versionsfeld: fehlende Felder werden ergänzt.
export const MIGRATIONS = {
  0(data, now) {
    const base = defaults(now);
    return {
      ...base,
      ...data,
      app: APP_ID,
      version: 1,
      einstellungen: { ...base.einstellungen, ...(data.einstellungen || {}) },
      taktik: { ...base.taktik, ...(data.taktik || {}) },
    };
  },
  // Version 2: Zähler für den K-Wert und Ergebnisse der Standortbestimmung.
  1(data) {
    const t = data.taktik || {};
    return {
      ...data,
      version: 2,
      taktik: { ...t, anzahl: t.anzahl ?? (Array.isArray(t.versuche) ? t.versuche.length : 0), standort: t.standort ?? [] },
    };
  },
  // Version 3: Brett-Design und Einführung. Wer schon einen Stand hat, behält das dunkle Design und
  // bekommt die Einführung nicht automatisch (sie bleibt unter "Mehr" erreichbar).
  2(data) {
    const e = data.einstellungen || {};
    return {
      ...data,
      version: 3,
      einstellungen: { ...e, brettDesign: e.brettDesign ?? "dunkel", einfuehrungGesehen: e.einfuehrungGesehen ?? true },
    };
  },
  // Version 4: Es gibt zwei Prüfsets. Bisherige Ergebnisse gehören zum Satz "fortgeschritten".
  // Neu: Einstellung für die Denkhilfe.
  3(data) {
    const e = data.einstellungen || {};
    const t = data.taktik || {};
    return {
      ...data,
      version: 4,
      einstellungen: { ...e, denkhilfe: e.denkhilfe ?? true },
      taktik: { ...t, standort: (Array.isArray(t.standort) ? t.standort : []).map((x) => ({ ...x, pruefset: x.pruefset ?? DEFAULT_PRUEFSET })) },
    };
  },
  // Version 5: Partien gegen den Computer (Bereich "spielen") und die freiwillige Chess.com-Wertung.
  4(data) {
    const e = data.einstellungen || {};
    const sp = data.spielen || {};
    return {
      ...data,
      version: 5,
      einstellungen: { ...e, chesscomWertung: e.chesscomWertung ?? null },
      spielen: {
        partien: Array.isArray(sp.partien) ? sp.partien : [],
        versuche: Array.isArray(sp.versuche) ? sp.versuche : [],
        aktiv: sp.aktiv ?? null,
        gestartet: typeof sp.gestartet === "number" ? sp.gestartet : 0,
      },
    };
  },
  // Version 6: Analysen (Rückblick) und eigene Rätsel aus Fehlern.
  5(data) {
    const sp = data.spielen || {};
    return {
      ...data,
      version: 6,
      spielen: {
        ...sp,
        analysen: Array.isArray(sp.analysen) ? sp.analysen : [],
        analyseLauf: sp.analyseLauf ?? null,
        eigene: Array.isArray(sp.eigene) ? sp.eigene : [],
      },
    };
  },
  // Version 7: Standardwerte aus den Einstellungen (nur zusätzliche Felder; das bisherige Verhalten bleibt: Warnung und Prüfset
  // "automatisch", Zug zurücknehmen aus).
  6(data) {
    const e = data.einstellungen || {};
    return {
      ...data,
      version: 7,
      einstellungen: { ...e, zuruecknahme: e.zuruecknahme ?? false, patzerWarnung: e.patzerWarnung ?? null, pruefset: e.pruefset ?? null },
    };
  },
  // Version 8: Lernpfad (Lektionen gesehen, Übungsergebnisse je Thema, Sicherheits-Check). Nur ein zusätzlicher Bereich.
  7(data) {
    const l = data.lernen || {};
    return {
      ...data,
      version: 8,
      lernen: {
        lektionen: l.lektionen && typeof l.lektionen === "object" && !Array.isArray(l.lektionen) ? l.lektionen : {},
        uebungen: l.uebungen && typeof l.uebungen === "object" && !Array.isArray(l.uebungen) ? l.uebungen : {},
        sicherheit: Array.isArray(l.sicherheit) ? l.sicherheit : [],
      },
    };
  },
  // Version 9: Tagessitzung (Einstellung "Länge", Bereich mit Rückstau, Schwäche-Themen, Lauf von heute, erledigte Tage).
  8(data) {
    const e = data.einstellungen || {};
    const ts = data.tagessitzung || {};
    return {
      ...data,
      version: 9,
      einstellungen: { ...e, tagessitzung: TAGES_GROESSEN.includes(e.tagessitzung) ? e.tagessitzung : "normal" },
      tagessitzung: {
        rueckstau: ts.rueckstau === true,
        schwaeche: Array.isArray(ts.schwaeche) ? ts.schwaeche : [],
        lektionDatum: typeof ts.lektionDatum === "string" ? ts.lektionDatum : null,
        lauf: ts.lauf && typeof ts.lauf === "object" && !Array.isArray(ts.lauf) ? ts.lauf : null,
        erledigt: Array.isArray(ts.erledigt) ? ts.erledigt : [],
      },
    };
  },
  // Version 10: Fokus-Rückblick. Einschätzung ("Woran lag es für dich?") und Vorsatz je Partie und Übung, offener Vorsatz im Bereich "spielen".
  9(data) {
    const sp = data.spielen || {};
    const ergaenze = (liste) =>
      (Array.isArray(liste) ? liste : []).map((e) => (e && typeof e === "object" ? { ...e, einschaetzung: e.einschaetzung ?? null, vorsatz: e.vorsatz ?? null, vorsatzAus: e.vorsatzAus ?? null } : e));
    return {
      ...data,
      version: 10,
      spielen: { ...sp, partien: ergaenze(sp.partien), versuche: ergaenze(sp.versuche), vorsatz: sp.vorsatz ?? null },
    };
  },
  // Version 11: Einstellung "Prüfzeit" der zweiten, genaueren Prüfung im Rückblick (Analyseversion 2).
  10(data) {
    const e = data.einstellungen || {};
    return { ...data, version: 11, einstellungen: { ...e, pruefzeit: PRUEFZEITEN.includes(e.pruefzeit) ? e.pruefzeit : "normal" } };
  },
  // Version 12: Einstellung "Regelhinweise anzeigen" (Standard an).
  11(data) {
    const e = data.einstellungen || {};
    return { ...data, version: 12, einstellungen: { ...e, regelhinweise: typeof e.regelhinweise === "boolean" ? e.regelhinweise : true } };
  },
};

export class DataError extends Error {}

export function migrate(data, { now = new Date(), migrations = MIGRATIONS, target = SCHEMA_VERSION } = {}) {
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    throw new DataError("Die Daten haben ein unerwartetes Format.");
  }
  let version = data.version === undefined ? 0 : data.version;
  if (!Number.isInteger(version) || version < 0) throw new DataError("Die Versionsnummer der Daten ist ungültig.");
  if (version > target) throw new DataError("Die Daten stammen aus einer neueren Version der App.");
  let current = data;
  while (version < target) {
    const step = migrations[version];
    if (!step) throw new DataError(`Für Version ${version} gibt es keine Umstellung.`);
    current = step(current, now);
    version += 1;
    current.version = version;
  }
  return current;
}

// Prüft den Aufbau eines (bereits umgestellten) Standes. Wirft DataError.
export function validate(data) {
  const fail = (msg) => {
    throw new DataError(msg);
  };
  if (data.app !== APP_ID) fail("Das ist keine Sicherungsdatei von Schach-Training.");
  if (typeof data.erstelltAm !== "string") fail("In der Datei fehlt das Erstellungsdatum.");
  if (data.letzterExport !== null && typeof data.letzterExport !== "string") fail("Das Exportdatum ist ungültig.");
  const t = data.taktik;
  if (!t || typeof t !== "object") fail("In der Datei fehlen die Taktik-Daten.");
  if (t.staerke !== null && typeof t.staerke !== "number") fail("Die Taktikstärke ist ungültig.");
  if (typeof t.anzahl !== "number") fail('Taktik-Daten: "anzahl" ist ungültig.');
  for (const key of ["versuche", "sitzungen", "verlauf", "standort"]) {
    if (!Array.isArray(t[key])) fail(`Taktik-Daten: "${key}" ist ungültig.`);
  }
  for (const key of ["themen", "karten", "gesehen"]) {
    if (t[key] === null || typeof t[key] !== "object" || Array.isArray(t[key])) fail(`Taktik-Daten: "${key}" ist ungültig.`);
  }
  if (data.einstellungen === null || typeof data.einstellungen !== "object") fail("Die Einstellungen sind ungültig.");
  if (typeof data.einstellungen.brettDesign !== "string") fail("Das Brett-Design ist ungültig.");
  if (typeof data.einstellungen.einfuehrungGesehen !== "boolean") fail('Die Angabe zur Einführung ist ungültig.');
  if (typeof data.einstellungen.denkhilfe !== "boolean") fail('Die Einstellung "Denkhilfe" ist ungültig.');
  const ein = data.einstellungen;
  if (typeof ein.zuruecknahme !== "boolean") fail('Die Einstellung "Zug zurücknehmen" ist ungültig.');
  if (ein.patzerWarnung !== null && typeof ein.patzerWarnung !== "boolean") fail('Die Einstellung "Patzer-Warnung" ist ungültig.');
  if (ein.pruefset !== null && !PRUEFSET_IDS.includes(ein.pruefset)) fail('Die Einstellung "Prüfset" ist ungültig.');
  if (typeof ein.regelhinweise !== "boolean") fail('Die Einstellung "Regelhinweise" ist ungültig.');
  if (!PRUEFZEITEN.includes(ein.pruefzeit)) fail('Die Einstellung "Prüfzeit" ist ungültig.');
  if (!TAGES_GROESSEN.includes(ein.tagessitzung)) fail('Die Einstellung "Tagessitzung" ist ungültig.');
  const ts = data.tagessitzung;
  if (!ts || typeof ts !== "object") fail('In der Datei fehlen die Daten der Tagessitzung ("tagessitzung").');
  for (const key of ["schwaeche", "erledigt"]) {
    if (!Array.isArray(ts[key])) fail(`Tagessitzung: "${key}" ist ungültig.`);
  }
  if (typeof ts.rueckstau !== "boolean") fail('Tagessitzung: "rueckstau" ist ungültig.');
  if (ts.lektionDatum !== null && typeof ts.lektionDatum !== "string") fail('Tagessitzung: "lektionDatum" ist ungültig.');
  if (ts.lauf !== null && (typeof ts.lauf !== "object" || Array.isArray(ts.lauf) || typeof ts.lauf.datum !== "string")) fail("Die Tagessitzung von heute ist ungültig.");
  const w = data.einstellungen.chesscomWertung;
  if (w !== null && !(typeof w === "number" && Number.isFinite(w))) fail("Die Chess.com-Wertung ist ungültig.");
  const sp = data.spielen;
  if (!sp || typeof sp !== "object") fail('In der Datei fehlen die Daten zu den Partien ("spielen").');
  for (const key of ["partien", "versuche", "analysen", "eigene"]) {
    if (!Array.isArray(sp[key])) fail(`Partien-Daten: "${key}" ist ungültig.`);
  }
  if (sp.analyseLauf !== null && (typeof sp.analyseLauf !== "object" || Array.isArray(sp.analyseLauf) || !Array.isArray(sp.analyseLauf.ergebnisse))) fail("Die laufende Analyse ist ungültig.");
  if (sp.vorsatz !== null && (typeof sp.vorsatz !== "object" || Array.isArray(sp.vorsatz) || typeof sp.vorsatz.satz !== "string")) fail("Der offene Vorsatz ist ungültig.");
  for (const e of [...sp.partien, ...sp.versuche]) {
    if (e === null || typeof e !== "object") fail("Eine Partie in den Daten ist ungültig.");
    if (e.einschaetzung != null && typeof e.einschaetzung !== "string") fail("Die Einschätzung einer Partie ist ungültig.");
    for (const k of ["vorsatz", "vorsatzAus"]) {
      if (e[k] != null && (typeof e[k] !== "object" || Array.isArray(e[k]) || typeof e[k].satz !== "string")) fail("Der Vorsatz einer Partie ist ungültig.");
    }
  }
  if (typeof sp.gestartet !== "number") fail('Partien-Daten: "gestartet" ist ungültig.');
  if (sp.aktiv !== null && (typeof sp.aktiv !== "object" || Array.isArray(sp.aktiv) || !Array.isArray(sp.aktiv.zuege))) fail("Die laufende Partie ist ungültig.");
  const le = data.lernen;
  if (!le || typeof le !== "object") fail('In der Datei fehlen die Lern-Daten ("lernen").');
  for (const key of ["lektionen", "uebungen"]) {
    if (le[key] === null || typeof le[key] !== "object" || Array.isArray(le[key])) fail(`Lern-Daten: "${key}" ist ungültig.`);
  }
  if (!Array.isArray(le.sicherheit)) fail('Lern-Daten: "sicherheit" ist ungültig.');
  for (const [id, x] of Object.entries(le.lektionen)) {
    if (x === null || typeof x !== "object" || typeof x.gesehen !== "string") fail(`Lern-Daten: Lektion "${id}" ist ungültig.`);
  }
  for (const [thema, liste] of Object.entries(le.uebungen)) {
    if (!Array.isArray(liste)) fail(`Lern-Daten: Übung "${thema}" ist ungültig.`);
  }
  for (const e of t.standort) {
    if (e === null || typeof e !== "object" || !PRUEFSET_IDS.includes(e.pruefset)) fail("Ein Ergebnis der Standortbestimmung hat kein gültiges Prüfset.");
  }
  return data;
}

// Liest den Text einer Sicherungsdatei, ohne etwas zu verändern. Wirft DataError.
export function parseImport(text, { now = new Date(), migrations = MIGRATIONS } = {}) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new DataError("Die Datei ist keine gültige JSON-Datei.");
  }
  return validate(migrate(parsed, { now, migrations }));
}

export function trim(state) {
  const t = state.taktik;
  for (const key of Object.keys(CAPS)) {
    if (t[key].length > CAPS[key]) t[key] = t[key].slice(-CAPS[key]);
  }
  const sp = state.spielen;
  if (sp) {
    for (const key of Object.keys(SPIELEN_CAPS)) {
      if (sp[key].length > SPIELEN_CAPS[key]) sp[key] = sp[key].slice(-SPIELEN_CAPS[key]);
    }
  }
  const le = state.lernen;
  if (le) {
    for (const thema of Object.keys(le.uebungen)) {
      if (le.uebungen[thema].length > LERNEN_CAPS.uebung) le.uebungen[thema] = le.uebungen[thema].slice(-LERNEN_CAPS.uebung);
    }
    if (le.sicherheit.length > LERNEN_CAPS.sicherheit) le.sicherheit = le.sicherheit.slice(-LERNEN_CAPS.sicherheit);
  }
  const ts = state.tagessitzung;
  if (ts) {
    for (const key of Object.keys(TAGES_CAPS)) {
      if (ts[key].length > TAGES_CAPS[key]) ts[key] = ts[key].slice(-TAGES_CAPS[key]);
    }
  }
  return state;
}

export function exportReminderDue(state, now = new Date()) {
  const t = state.taktik;
  const hatDaten = t.versuche.length > 0 || t.sitzungen.length > 0 || t.staerke !== null;
  if (!hatDaten) return false;
  const reference = Date.parse(state.letzterExport || state.erstelltAm);
  return now.getTime() - reference >= EXPORT_REMINDER_DAYS * DAY_MS;
}

export const STANDORT_REMINDER_DAYS = 28;

// Ruhige Erinnerung an die Standortbestimmung: vier Wochen nach dem letzten Ergebnis. Gibt das
// Prüfset dieses letzten Ergebnisses zurück (die Erinnerung nennt es), sonst null.
// Wer noch keine gemacht hat, wird nicht erinnert.
export function standortReminder(state, now = new Date()) {
  const list = state.taktik.standort;
  if (!list.length) return null;
  const last = list[list.length - 1];
  if (now.getTime() - Date.parse(last.datum) < STANDORT_REMINDER_DAYS * DAY_MS) return null;
  return { pruefset: last.pruefset };
}

export function standortReminderDue(state, now = new Date()) {
  return standortReminder(state, now) !== null;
}

function memoryBackend() {
  const map = new Map();
  return {
    persistent: false,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
  };
}

export function browserBackend() {
  try {
    const ls = globalThis.localStorage;
    const probe = `${STORAGE_KEY}.probe`;
    ls.setItem(probe, "1");
    ls.removeItem(probe);
    return {
      persistent: true,
      getItem: (k) => ls.getItem(k),
      setItem: (k, v) => ls.setItem(k, v),
      removeItem: (k) => ls.removeItem(k),
    };
  } catch (err) {
    return memoryBackend();
  }
}

export function createStore({ backend = browserBackend(), now = () => new Date(), migrations = MIGRATIONS } = {}) {
  let state = null;
  const status = { persistent: backend.persistent !== false, error: null, recovered: false };

  function write() {
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify(trim(state)));
      status.error = null;
    } catch (err) {
      status.error = "Die Daten konnten nicht gespeichert werden (Speicher voll oder gesperrt).";
    }
  }

  function load() {
    const raw = backend.getItem(STORAGE_KEY);
    if (raw === null) {
      state = defaults(now());
      return state;
    }
    try {
      state = validate(migrate(JSON.parse(raw), { now: now(), migrations }));
    } catch (err) {
      // Nichts still überschreiben: den unlesbaren Stand als Kopie aufheben.
      try {
        backend.setItem(`${STORAGE_KEY}.defekt`, raw);
      } catch (e) {
        /* Kopie nicht möglich */
      }
      status.recovered = true;
      state = defaults(now());
    }
    return state;
  }

  return {
    status,
    now,
    get() {
      return state || load();
    },
    save() {
      this.get();
      write();
    },
    update(fn) {
      fn(this.get());
      write();
      return state;
    },
    exportJson() {
      this.get();
      state.letzterExport = now().toISOString();
      write();
      return JSON.stringify(state, null, 1);
    },
    previewImport(text) {
      return parseImport(text, { now: now(), migrations });
    },
    importJson(text) {
      state = parseImport(text, { now: now(), migrations });
      write();
      return state;
    },
    reset() {
      backend.removeItem(STORAGE_KEY);
      state = defaults(now());
      return state;
    },
    reminderDue() {
      return exportReminderDue(this.get(), now());
    },
    standortReminderDue() {
      return standortReminderDue(this.get(), now());
    },
    standortReminder() {
      return standortReminder(this.get(), now());
    },
  };
}

// Fragt beim Browser an, den Speicher dieser Seite nicht ohne Rückfrage zu löschen.
export async function requestPersistence() {
  const storage = globalThis.navigator && globalThis.navigator.storage;
  if (!storage || !storage.persist) return { supported: false, persisted: false };
  try {
    const persisted = (await storage.persisted()) || (await storage.persist());
    return { supported: true, persisted: !!persisted };
  } catch (err) {
    return { supported: true, persisted: false };
  }
}

export const store = createStore();
