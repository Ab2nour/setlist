import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { liveMode } from "./mode";
import {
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
  waitingRequests,
} from "./state";

describe("votes", () => {
  it("counts one vote per phone, and a second one is a no-op", () => {
    let db = emptyDb("s1");
    db = setVote(db, "song", "alice", true);
    db = setVote(db, "song", "alice", true);
    db = setVote(db, "song", "bob", true);
    assert.equal(deriveState(db).votes.song, 2);
  });

  it("can be withdrawn", () => {
    let db = setVote(emptyDb("s1"), "song", "alice", true);
    db = setVote(db, "song", "alice", false);
    assert.equal(deriveState(db).votes.song, undefined);
  });

  it("starts from zero at a new gig, keeping the history", () => {
    let db = setVote(emptyDb("s1"), "song", "alice", true);
    db = newSession(db, "s2");
    assert.deepEqual(deriveState(db).votes, {});
    assert.equal(db.votes.length, 1);
    db = setVote(db, "song", "alice", true);
    assert.equal(deriveState(db).votes.song, 1);
  });
});

describe("playing", () => {
  it("finishes the previous song when the next one starts", () => {
    let db = play(emptyDb("s1"), "a", 1);
    db = play(db, "b", 2);
    const state = deriveState(db);
    assert.equal(state.nowPlaying?.songId, "b");
    assert.deepEqual(state.played, ["a"]);
  });

  it("lists the most recent first, once each", () => {
    let db = play(emptyDb("s1"), "a", 1);
    db = play(db, "b", 2);
    db = play(db, "a", 3);
    db = finish(db, 4);
    assert.deepEqual(deriveState(db).played, ["a", "b"]);
    assert.equal(deriveState(db).nowPlaying, null);
  });

  it("does not count a song stopped by mistake", () => {
    const db = stop(play(emptyDb("s1"), "a", 1));
    assert.deepEqual(deriveState(db).played, []);
  });
});

describe("waitingRequests", () => {
  it("leaves out what is playing or played, most votes first", () => {
    let db = emptyDb("s1");
    for (const [song, voter] of [
      ["a", "1"],
      ["b", "1"],
      ["b", "2"],
      ["c", "1"],
      ["d", "1"],
    ] as const) {
      db = setVote(db, song, voter, true);
    }
    db = play(db, "c", 1);
    db = play(db, "d", 2);
    assert.deepEqual(waitingRequests(deriveState(db), ["a", "b", "c", "d"]), [
      { songId: "b", votes: 2 },
      { songId: "a", votes: 1 },
    ]);
  });

  it("breaks a tie with the playlist order", () => {
    let db = setVote(emptyDb("s1"), "z", "1", true);
    db = setVote(db, "y", "1", true);
    assert.deepEqual(
      waitingRequests(deriveState(db), ["y", "z"]).map((r) => r.songId),
      ["y", "z"],
    );
  });
});

describe("suggestions", () => {
  it("trims, caps the length and ignores blanks", () => {
    let db = suggest(emptyDb("s1"), "v", "  Hallelujah  ", 1);
    db = suggest(db, "v", "   ", 2);
    db = suggest(db, "v", "x".repeat(500), 3);
    const list = sessionSuggestions(db);
    assert.equal(list.length, 2);
    assert.equal(list[1]?.text, "Hallelujah");
    assert.equal(list[0]?.text.length, 200);
  });
});

describe("sessionId", () => {
  it("reads as a local date and time", () => {
    assert.equal(sessionId(new Date(2026, 10, 25, 21, 4)), "2026-11-25 21:04");
  });
});

describe("liveMode", () => {
  const at = (hostname: string, search = "") => ({ hostname, search });

  it("uses the Sheet once its URL is set", () => {
    assert.equal(
      liveMode("https://x", at("me.github.io"), false),
      "apps-script",
    );
  });
  it("shows strangers nothing fake before that", () => {
    assert.equal(liveMode("", at("me.github.io"), false), "off");
  });
  it("runs the demo at home and on the local network", () => {
    assert.equal(liveMode("", at("localhost"), false), "demo");
    assert.equal(liveMode("", at("192.168.1.20"), false), "demo");
  });
  it("lets ?demo force it either way", () => {
    assert.equal(
      liveMode("https://x", at("me.github.io", "?demo"), false),
      "demo",
    );
    assert.equal(liveMode("", at("localhost", "?demo=0"), false), "off");
    assert.equal(liveMode("https://x", at("me.github.io"), true), "demo");
  });
});
