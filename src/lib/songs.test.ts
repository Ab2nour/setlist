import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  countValues,
  filterSongs,
  fold,
  genreLabel,
  groupByInitial,
  groupSongs,
  LEVELS,
  languageWithFlag,
  matchesQuery,
  partitionByLevel,
  type Song,
  sortSongs,
} from "./songs";

function song(title: string, extra: Partial<Song> = {}): Song {
  return {
    id: title,
    title,
    artist: null,
    genres: [],
    languages: [],
    countries: [],
    instrumental: [],
    level: "soirée",
    ...extra,
  };
}

describe("fold", () => {
  it("drops accents, case and punctuation", () => {
    assert.equal(fold("Ça plane pour moi !"), "ca plane pour moi");
    assert.equal(fold("Les copains d'abord"), "les copains d abord");
  });
});

describe("genreLabel", () => {
  it("shows the database label, not the stored value", () => {
    assert.equal(genreLabel("metal"), "Metalcore");
    assert.equal(genreLabel("chanson française"), "Chanson française");
  });
  it("capitalises a value it does not know", () => {
    assert.equal(genreLabel("bossa-nova"), "Bossa nova");
  });
});

describe("matchesQuery", () => {
  const brassens = song("Les copains d'abord", {
    artist: "Georges Brassens",
    genres: ["chanson française"],
    languages: ["français"],
  });

  it("needs every word, anywhere, without accents", () => {
    assert.ok(matchesQuery(brassens, "brassens copains"));
    assert.ok(matchesQuery(brassens, "CHANSON FRANCAISE"));
    assert.ok(!matchesQuery(brassens, "brassens rock"));
  });
  it("searches the genre label too", () => {
    const metal = song("Can You Feel My Heart", { genres: ["metal"] });
    assert.ok(matchesQuery(metal, "metalcore"));
  });
  it("matches everything on an empty query", () => {
    assert.ok(matchesQuery(brassens, "  "));
  });
});

describe("filterSongs", () => {
  const songs = [
    song("A", { genres: ["rock"], languages: ["anglais"] }),
    song("B", { genres: ["rock"], languages: ["français"] }),
    song("C", { genres: ["rap"], languages: ["français"] }),
  ];

  it("combines genre, language and query", () => {
    const titles = (genre: string | null, language: string | null) =>
      filterSongs(songs, { query: "", genre, language }).map((s) => s.title);
    assert.deepEqual(titles("rock", null), ["A", "B"]);
    assert.deepEqual(titles(null, "français"), ["B", "C"]);
    assert.deepEqual(titles("rock", "français"), ["B"]);
    assert.deepEqual(titles(null, null), ["A", "B", "C"]);
  });

  it("narrows to one artist", () => {
    const withArtists = [
      song("A", { artist: "Oasis" }),
      song("B", { artist: "Renaud" }),
    ];
    const filters = { query: "", genre: null, language: null };
    assert.deepEqual(
      filterSongs(withArtists, { ...filters, artist: "Renaud" }).map(
        (s) => s.title,
      ),
      ["B"],
    );
  });
});

describe("countValues", () => {
  it("orders by frequency, then alphabetically", () => {
    const songs = [
      song("A", { genres: ["rock", "france"] }),
      song("B", { genres: ["rock"] }),
      song("C", { genres: ["anime"] }),
    ];
    assert.deepEqual(
      countValues(songs, (s) => s.genres),
      [
        { value: "rock", count: 2 },
        { value: "anime", count: 1 },
        { value: "france", count: 1 },
      ],
    );
  });
});

describe("sorting and grouping", () => {
  const songs = [
    song("Wonderwall", { artist: "Oasis" }),
    song("The Bard's Song", { artist: "Blind Guardian" }),
    song("Ça plane pour moi", { artist: "Plastic Bertrand" }),
    song("Les copains d'abord", { artist: "Georges Brassens" }),
    song("99 Luftballons", { artist: "Nena" }),
  ];

  it("files by title as it reads, skipping only a leading The", () => {
    assert.deepEqual(
      sortSongs(songs, "title").map((s) => s.title),
      [
        "99 Luftballons",
        "The Bard's Song",
        "Ça plane pour moi",
        "Les copains d'abord",
        "Wonderwall",
      ],
    );
  });

  it("puts digits under # at the end", () => {
    assert.deepEqual(
      groupByInitial(songs, "title").map((g) => g.initial),
      ["B", "C", "L", "W", "#"],
    );
  });

  it("files a song under each of its genres, biggest first, untagged last", () => {
    const tagged = [
      song("a", { genres: ["rock"] }),
      song("b", { genres: ["rap", "rock"] }),
      song("c", { genres: ["rock"] }),
      song("d"),
    ];
    assert.deepEqual(
      groupSongs(tagged, "genre").map((g) => [g.initial, g.songs.length]),
      [
        ["Rock", 3],
        ["Rap", 1],
        ["Autres", 1],
      ],
    );
  });

  it("groups by artist when asked", () => {
    assert.deepEqual(
      groupByInitial(songs, "artist").map((g) => g.initial),
      ["B", "G", "N", "O", "P"],
    );
  });
});

describe("languageWithFlag", () => {
  it("puts the flag before the name, and nothing for an unknown language", () => {
    assert.equal(languageWithFlag("français"), "🇫🇷 Français");
    assert.equal(languageWithFlag("latin"), "Latin");
  });
});

describe("partitionByLevel", () => {
  it("keeps the wish list private and takes a missing level as playable", () => {
    const songs = [
      song("ready", { level: "soirée" }),
      song("almost", { level: "presque-entier" }),
      song("started", { level: "début" }),
      song("wish", { level: "todo" }),
      song("unset", { level: null }),
    ];
    const { playable, learning } = partitionByLevel(songs, {
      playable: ["soirée", "presque-entier"],
      learning: ["début"],
    });
    assert.deepEqual(
      playable.map((s) => s.title),
      ["ready", "almost", "unset"],
    );
    assert.deepEqual(
      learning.map((s) => s.title),
      ["started"],
    );
  });
});

describe("data/songs.json", () => {
  const songs: Song[] = JSON.parse(
    readFileSync(join(import.meta.dirname, "../../data/songs.json"), "utf8"),
  );

  it("has unique ids and known levels", () => {
    assert.equal(new Set(songs.map((s) => s.id)).size, songs.length);
    for (const s of songs) {
      assert.ok(s.level === null || LEVELS.includes(s.level), s.title);
      assert.ok(s.title.trim(), s.id);
    }
  });
});
