/**
 * A stand-in for the Google Sheet, kept in this browser's localStorage.
 *
 * Every tab of the same browser shares it, so the musician's page (/scene)
 * in one tab and the audience's page in another show each other's changes,
 * with the same delay a phone would see. It also fakes a crowd, so votes
 * move without fifty phones.
 */
import type { AdminAction, AdminView, LiveBackend } from "./backend";
import { WrongPinError } from "./backend";
import {
  type Db,
  deriveState,
  emptyDb,
  finish,
  newSession,
  play,
  sessionId,
  sessionSuggestions,
  setVote,
  stop,
  suggest,
} from "./state";

export const DEMO_PIN = "1234";
const KEY = "setlist-demo-db";
const CHANNEL = "setlist-demo";

/** Long enough to feel like the network, short enough not to annoy. */
function latency(): Promise<void> {
  return new Promise((resolve) =>
    setTimeout(resolve, 250 + Math.random() * 500),
  );
}

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Db;
  } catch {
    // Private browsing or a corrupt value: start over.
  }
  return emptyDb(sessionId(new Date()));
}

function save(db: Db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Storage refused: the demo still works for this tab.
  }
  try {
    new BroadcastChannel(CHANNEL).postMessage("changed");
  } catch {
    // No BroadcastChannel: other tabs catch up at their next poll.
  }
}

export class DemoBackend implements LiveBackend {
  readonly kind = "demo";

  async state() {
    await latency();
    return deriveState(load());
  }

  async vote(songId: string, voter: string, on: boolean) {
    await latency();
    const db = setVote(load(), songId, voter, on);
    save(db);
    return deriveState(db);
  }

  async suggest(text: string, voter: string) {
    await latency();
    save(suggest(load(), voter, text, Date.now()));
  }

  async admin(pin: string, action?: AdminAction): Promise<AdminView> {
    await latency();
    if (pin !== DEMO_PIN) throw new WrongPinError();
    let db = load();
    if (action) {
      db = applyAdmin(db, action);
      save(db);
    }
    return { ...deriveState(db), suggestions: sessionSuggestions(db) };
  }

  subscribe(listener: () => void) {
    try {
      const channel = new BroadcastChannel(CHANNEL);
      channel.onmessage = listener;
      return () => channel.close();
    } catch {
      return () => {};
    }
  }
}

function applyAdmin(db: Db, action: AdminAction): Db {
  const now = Date.now();
  switch (action.action) {
    case "play":
      return play(db, action.songId, now);
    case "finish":
      return finish(db, now);
    case "stop":
      return stop(db);
    case "newSession":
      return newSession(db, sessionId(new Date(now)));
  }
}

const FAKE_REQUESTS = [
  "Tu connais Bohemian Rhapsody ?",
  "Un Goldman !!",
  "La Javanaise svp",
  "Quelque chose de Daft Punk",
  "Hotel California 🙏",
];

/**
 * One tick of an imaginary audience: a vote from a stranger, now and then a
 * suggestion. Favours a few songs, as a real room does.
 */
export function simulateCrowd(songIds: string[]) {
  if (songIds.length === 0) return;
  let db = load();
  const favourites = songIds.slice(
    0,
    Math.max(3, Math.ceil(songIds.length / 5)),
  );
  const pool = Math.random() < 0.6 ? favourites : songIds;
  const songId = pool[Math.floor(Math.random() * pool.length)];
  const voter = `fake-${Math.floor(Math.random() * 40)}`;
  if (songId) db = setVote(db, songId, voter, true);
  if (Math.random() < 0.08) {
    const text =
      FAKE_REQUESTS[Math.floor(Math.random() * FAKE_REQUESTS.length)];
    if (text) db = suggest(db, voter, text, Date.now());
  }
  save(db);
}

export function resetDemo() {
  save(emptyDb(sessionId(new Date())));
}
