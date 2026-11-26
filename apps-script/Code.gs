/**
 * Setlist — live backend in front of a Google Sheet.
 *
 * The static site (GitHub Pages) cannot write anywhere; this web app writes
 * for it. It implements the same rules as src/lib/live/state.ts, which the
 * in-browser demo runs: keep the two in step.
 *
 * Setup: see apps-script/README.md. In short, bind this script to a Sheet,
 * set the script property PIN, run `setup` once, deploy as a web app
 * (execute as me, access: anyone), paste the /exec URL in src/config.ts.
 *
 * Tabs (created by `setup`):
 *   Etat         key / value: session, nowPlaying, nowPlayingSince
 *   Votes        date | soirée | morceau | votant
 *   Joués        date | soirée | morceau
 *   Suggestions  date | soirée | votant | texte
 */

const TABS = {
  state: { name: "Etat", headers: ["clé", "valeur"], text: [1, 2] },
  votes: {
    name: "Votes",
    headers: ["date", "soirée", "morceau", "votant"],
    text: [2, 3, 4],
  },
  played: {
    name: "Joués",
    headers: ["date", "soirée", "morceau"],
    text: [2, 3],
  },
  suggestions: {
    name: "Suggestions",
    headers: ["date", "soirée", "votant", "texte"],
    text: [2, 3, 4],
  },
};

const MAX_SUGGESTION_LENGTH = 200;
const MAX_ID_LENGTH = 200;
// Fifty phones polling every ten seconds read the same answer: serve it from
// the cache for a few seconds instead of reading the Sheet each time.
const CACHE_SECONDS = 4;
const CACHE_KEY = "state";

// ---------------------------------------------------------------- web app

function doGet(e) {
  const action = e?.parameter?.action || "state";
  if (action !== "state") return reply({ ok: false, error: "action" });
  return reply({ ok: true, state: cachedState() });
}

function doPost(e) {
  let body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return reply({ ok: false, error: "json" });
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return reply(handle(body));
  } catch (err) {
    return reply({ ok: false, error: String(err?.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function handle(body) {
  switch (body.action) {
    case "vote":
      vote(checkId(body.songId), checkId(body.voter), body.on === true);
      return { ok: true, state: freshState() };
    case "suggest":
      suggest(checkId(body.voter), String(body.text || ""));
      return { ok: true };
    case "adminView":
    case "play":
    case "finish":
    case "stop":
    case "newSession":
      if (!pinMatches(body.pin)) return { ok: false, error: "pin" };
      admin(body);
      return { ok: true, view: adminView() };
    default:
      return { ok: false, error: "action" };
  }
}

function checkId(value) {
  const text = String(value || "");
  if (!text || text.length > MAX_ID_LENGTH) throw new Error("id");
  return text;
}

function pinMatches(pin) {
  const expected = PropertiesService.getScriptProperties().getProperty("PIN");
  if (!expected) throw new Error("PIN not set in the script properties");
  return String(pin || "") === expected;
}

// ---------------------------------------------------------------- rules

/** One vote per phone per song per gig; voting again is a no-op. */
function vote(songId, voter, on) {
  const sheet = tab(TABS.votes);
  const session = currentSession();
  const rows = values(sheet);
  let found = -1;
  for (let i = 0; i < rows.length; i++) {
    const [, s, song, who] = rows[i];
    if (
      String(s) === session &&
      String(song) === songId &&
      String(who) === voter
    ) {
      found = i;
      break;
    }
  }
  if (on && found === -1) sheet.appendRow([new Date(), session, songId, voter]);
  if (!on && found !== -1) sheet.deleteRow(found + 2);
  invalidate();
}

function suggest(voter, text) {
  const clean = text.trim().slice(0, MAX_SUGGESTION_LENGTH);
  if (!clean) return;
  tab(TABS.suggestions).appendRow([new Date(), currentSession(), voter, clean]);
}

function admin(body) {
  switch (body.action) {
    case "play":
      finishCurrent();
      setKv("nowPlaying", checkId(body.songId));
      setKv("nowPlayingSince", String(Date.now()));
      break;
    case "finish":
      finishCurrent();
      break;
    case "stop":
      clearNowPlaying();
      break;
    case "newSession":
      clearNowPlaying();
      setKv("session", newSessionId());
      break;
  }
  invalidate();
}

/** Starting a song, or "Terminé", counts the current one as played. */
function finishCurrent() {
  const songId = getKv("nowPlaying");
  if (!songId) return;
  tab(TABS.played).appendRow([new Date(), currentSession(), songId]);
  clearNowPlaying();
}

function clearNowPlaying() {
  setKv("nowPlaying", "");
  setKv("nowPlayingSince", "");
}

// ---------------------------------------------------------------- reading

function cachedState() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get(CACHE_KEY);
  if (hit) return JSON.parse(hit);
  return freshState();
}

function freshState() {
  const state = readState();
  CacheService.getScriptCache().put(
    CACHE_KEY,
    JSON.stringify(state),
    CACHE_SECONDS,
  );
  return state;
}

function invalidate() {
  CacheService.getScriptCache().remove(CACHE_KEY);
}

function readState() {
  const session = currentSession();
  const votes = {};
  for (const [, s, songId] of values(tab(TABS.votes))) {
    if (String(s) !== session) continue;
    votes[songId] = (votes[songId] || 0) + 1;
  }
  const played = values(tab(TABS.played))
    .filter(([, s]) => String(s) === session)
    .map(([date, , songId]) => ({ at: time(date), songId: String(songId) }))
    .sort((a, b) => b.at - a.at)
    .map((p) => p.songId);
  const nowId = getKv("nowPlaying");
  return {
    session,
    nowPlaying: nowId
      ? { songId: nowId, since: Number(getKv("nowPlayingSince")) || Date.now() }
      : null,
    votes,
    played: [...new Set(played)],
  };
}

function adminView() {
  const state = readState();
  const suggestions = values(tab(TABS.suggestions))
    .filter(([, s]) => String(s) === state.session)
    .map(([date, , , text]) => ({ text: String(text), at: time(date) }))
    .sort((a, b) => b.at - a.at);
  return Object.assign(state, { suggestions });
}

function time(date) {
  return date instanceof Date ? date.getTime() : Number(date) || 0;
}

// ---------------------------------------------------------------- the Sheet

function currentSession() {
  let session = getKv("session");
  if (!session) {
    session = newSessionId();
    setKv("session", session);
  }
  return session;
}

/** Reads as a date in the Sheet, yet is not one: "2026-11-25 21h04". */
function newSessionId() {
  return Utilities.formatDate(
    new Date(),
    Session.getScriptTimeZone(),
    "yyyy-MM-dd HH'h'mm",
  );
}

function getKv(key) {
  for (const [k, v] of values(tab(TABS.state))) {
    if (String(k) === key) return String(v);
  }
  return "";
}

function setKv(key, value) {
  const sheet = tab(TABS.state);
  const rows = values(sheet);
  for (let i = 0; i < rows.length; i++) {
    if (String(rows[i][0]) === key) {
      sheet.getRange(i + 2, 2).setValue(value);
      return;
    }
  }
  sheet.appendRow([key, value]);
}

/** Every row below the header. */
function values(sheet) {
  const last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet.getRange(2, 1, last - 1, sheet.getLastColumn()).getValues();
}

function tab(spec) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  return book.getSheetByName(spec.name) || createTab(book, spec);
}

/**
 * A tab with its header, and its id columns kept as plain text: otherwise
 * the Sheet turns a session "2026-11-25 21h04" or a song "1999" into a date
 * or a number, and they stop matching.
 */
function createTab(book, spec) {
  const sheet = book.insertSheet(spec.name);
  sheet.getRange(1, 1, 1, spec.headers.length).setValues([spec.headers]);
  sheet.getRange(1, 1, 1, spec.headers.length).setFontWeight("bold");
  sheet.setFrozenRows(1);
  for (const column of spec.text) {
    sheet.getRange(1, column, sheet.getMaxRows(), 1).setNumberFormat("@");
  }
  return sheet;
}

// doGet, doPost and setup are called by Google, not by this file.

/** Run once from the editor: creates the four tabs and the first session. */
function setup() {
  for (const spec of Object.values(TABS)) tab(spec);
  currentSession();
  if (!PropertiesService.getScriptProperties().getProperty("PIN")) {
    throw new Error(
      "Tabs ready. Now set the PIN: Project settings → Script properties → PIN.",
    );
  }
}
