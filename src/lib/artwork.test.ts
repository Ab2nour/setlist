import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  artistsOf,
  type DeezerTrack,
  hashFromUrl,
  imageSources,
  imageUrl,
  pickTrack,
  withArtwork,
} from "./artwork";
import type { Song } from "./songs";

const HASH = "4f2093c9d25852c8f1937ae5a47b99a6";

function track(id: number, title: string, artist: string, album = "X") {
  return {
    id,
    title,
    album: { title: album },
    artist: { name: artist },
  } satisfies DeezerTrack;
}

function song(title: string, artist: string | null, id = title): Song {
  return {
    id,
    title,
    artist,
    genres: [],
    languages: [],
    countries: [],
    instrumental: [],
    level: "soirée",
  };
}

describe("imageUrl", () => {
  it("asks the CDN for the size drawn, times the screen density", () => {
    assert.equal(
      imageUrl("cover", HASH, 96),
      `https://cdn-images.dzcdn.net/images/cover/${HASH}/96x96-000000-80-0-0.jpg`,
    );
    const { src, srcSet } = imageSources("artist", HASH, 48);
    assert.ok(src.includes("/96x96-"));
    assert.ok(srcSet.includes("/144x144-") && srcSet.endsWith(" 3x"));
  });
});

describe("hashFromUrl", () => {
  it("reads the hash, and refuses Deezer's blank image", () => {
    assert.equal(
      hashFromUrl(
        `https://cdn-images.dzcdn.net/images/cover/${HASH}/250x250-000000-80-0-0.jpg`,
      ),
      HASH,
    );
    assert.equal(
      hashFromUrl(
        "https://cdn-images.dzcdn.net/images/artist/d41d8cd98f00b204e9800998ecf8427e/250x250-000000-80-0-0.jpg",
      ),
      null,
    );
    assert.equal(hashFromUrl(null), null);
  });
});

describe("pickTrack", () => {
  it("prefers the right artist over the exact title", () => {
    const results = [
      track(1, "Wonderwall", "Ryan Adams"),
      track(2, "Wonderwall (Remastered)", "Oasis"),
    ];
    assert.equal(pickTrack(results, song("Wonderwall", "Oasis"))?.id, 2);
  });

  it("sets karaoke and tribute versions aside", () => {
    const results = [
      track(1, "Bamboléo", "Karaoke Hits Band", "Karaoke Classics"),
      track(2, "Bamboléo", "Gipsy Kings"),
    ];
    assert.equal(pickTrack(results, song("Bamboléo", "Gipsy Kings"))?.id, 2);
  });

  it("takes a matching title when the artist is unknown to Deezer", () => {
    const results = [track(1, "Bella Ciao", "Some Choir")];
    assert.equal(pickTrack(results, song("Bella ciao", "Traditionnel"))?.id, 1);
  });

  it("returns nothing rather than a stranger's song", () => {
    const results = [track(1, "Something Else", "Someone")];
    assert.equal(pickTrack(results, song("Bella ciao", "Traditionnel")), null);
  });
});

describe("withArtwork", () => {
  it("joins covers by song and portraits by artist", () => {
    const songs = [
      song("A", "Gipsy Kings", "a"),
      song("B", "Gipsy Kings", "b"),
      song("C", null, "c"),
    ];
    const merged = withArtwork(songs, {
      songs: { a: { trackId: 1, cover: "c1" }, b: { none: true } },
      artists: { "Gipsy Kings": "p1" },
    });
    assert.deepEqual(
      merged.map((s) => [s.cover, s.artistPicture]),
      [
        ["c1", "p1"],
        [null, "p1"],
        [null, null],
      ],
    );
    assert.deepEqual(artistsOf(merged), [
      { name: "Gipsy Kings", picture: "p1", count: 2 },
    ]);
  });
});
