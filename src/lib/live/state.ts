/**
 * What happens during a gig — votes, the song being played, the songs already
 * played, suggestions — as pure functions over one plain record.
 *
 * The demo backend runs these in the browser. The Google Apps Script backend
 * (apps-script/Code.gs) implements the same rules over the rows of a Sheet;
 * keep the two in step.
 */

export type Vote = { session: string; songId: string; voter: string };
export type Played = { session: string; songId: string; at: number };
export type Suggestion = {
  session: string;
  voter: string;
  text: string;
  at: number;
};

export type Db = {
  /** One gig. Starting a new one keeps the history but resets the counters. */
  session: string;
  nowPlaying: { songId: string; since: number } | null;
  votes: Vote[];
  played: Played[];
  suggestions: Suggestion[];
};

/** What every phone in the room sees. */
export type LiveState = {
  session: string;
  nowPlaying: { songId: string; since: number } | null;
  votes: Record<string, number>;
  /** Played this session, most recent first. */
  played: string[];
};

export const MAX_SUGGESTION_LENGTH = 200;

export function emptyDb(session: string): Db {
  return { session, nowPlaying: null, votes: [], played: [], suggestions: [] };
}

export function deriveState(db: Db): LiveState {
  const votes: Record<string, number> = {};
  for (const vote of db.votes) {
    if (vote.session !== db.session) continue;
    votes[vote.songId] = (votes[vote.songId] ?? 0) + 1;
  }
  const played = db.played
    .filter((p) => p.session === db.session)
    .sort((a, b) => b.at - a.at)
    .map((p) => p.songId);
  return {
    session: db.session,
    nowPlaying: db.nowPlaying,
    votes,
    played: [...new Set(played)],
  };
}

/** One vote per phone per song per gig; voting again is a no-op. */
export function setVote(
  db: Db,
  songId: string,
  voter: string,
  on: boolean,
): Db {
  const mine = (v: Vote) =>
    v.session === db.session && v.songId === songId && v.voter === voter;
  const has = db.votes.some(mine);
  if (on === has) return db;
  return {
    ...db,
    votes: on
      ? [...db.votes, { session: db.session, songId, voter }]
      : db.votes.filter((v) => !mine(v)),
  };
}

/** Starting a song finishes the one before it. */
export function play(db: Db, songId: string, now: number): Db {
  const finished = finish(db, now);
  return { ...finished, nowPlaying: { songId, since: now } };
}

export function finish(db: Db, now: number): Db {
  if (!db.nowPlaying) return db;
  return {
    ...db,
    nowPlaying: null,
    played: [
      ...db.played,
      { session: db.session, songId: db.nowPlaying.songId, at: now },
    ],
  };
}

/** Stops without counting the song as played (started by mistake). */
export function stop(db: Db): Db {
  return { ...db, nowPlaying: null };
}

export function newSession(db: Db, session: string): Db {
  return { ...db, session, nowPlaying: null };
}

export function suggest(db: Db, voter: string, text: string, now: number): Db {
  const clean = text.trim().slice(0, MAX_SUGGESTION_LENGTH);
  if (!clean) return db;
  return {
    ...db,
    suggestions: [
      ...db.suggestions,
      { session: db.session, voter, text: clean, at: now },
    ],
  };
}

export function sessionSuggestions(db: Db): { text: string; at: number }[] {
  return db.suggestions
    .filter((s) => s.session === db.session)
    .sort((a, b) => b.at - a.at)
    .map(({ text, at }) => ({ text, at }));
}

/**
 * The requests still waiting: voted for, not played yet, not playing now.
 * Most votes first; a tie keeps the order of `order` (the playlist's).
 */
export function waitingRequests(
  state: LiveState,
  order: string[],
): { songId: string; votes: number }[] {
  const done = new Set(state.played);
  if (state.nowPlaying) done.add(state.nowPlaying.songId);
  const rank = new Map(order.map((id, i) => [id, i]));
  return Object.entries(state.votes)
    .filter(([songId, votes]) => votes > 0 && !done.has(songId))
    .map(([songId, votes]) => ({ songId, votes }))
    .sort(
      (a, b) =>
        b.votes - a.votes ||
        (rank.get(a.songId) ?? Infinity) - (rank.get(b.songId) ?? Infinity),
    );
}

/** A session id that reads as a date in the Sheet: "2026-11-25 21:04". */
export function sessionId(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
}
