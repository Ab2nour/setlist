/**
 * Finds a cover and an artist portrait on Deezer for every song that has none
 * yet, into data/artwork.json. No account or key: Deezer's public API.
 *
 *   npm run artwork               # only songs never searched
 *   npm run artwork -- --refresh  # everything again, except pinned entries
 *
 * A wrong match is fixed by hand in data/artwork.json:
 * - the right track: { "trackId": 3135556 } (the number in
 *   deezer.com/track/3135556), then run again — the rest is filled in;
 * - no image at all: { "none": true }.
 * Entries with "pinned": true are never searched again, even on --refresh.
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  type ArtworkFile,
  type DeezerTrack,
  hashFromUrl,
  pickTrack,
  type SongArtwork,
  sameArtist,
} from "../src/lib/artwork";
import type { Song } from "../src/lib/songs";

const DATA = join(import.meta.dirname, "..", "data");
const SONGS = join(DATA, "songs.json");
const ARTWORK = join(DATA, "artwork.json");
const API = "https://api.deezer.com";

// Deezer allows 50 requests per 5 seconds; stay well under.
const PAUSE_MS = 150;

function pause() {
  return new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
}

async function deezer<T>(path: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    await pause();
    const response = await fetch(`${API}${path}`);
    const body = (await response.json()) as T & {
      error?: { code: number; message: string };
    };
    // Code 4 is Deezer's "quota exceeded": wait and try again.
    if (body.error?.code === 4 && attempt < 4) {
      await new Promise((resolve) => setTimeout(resolve, 5000));
      continue;
    }
    if (body.error) throw new Error(`Deezer: ${body.error.message}`);
    return body;
  }
}

async function search(song: Song): Promise<DeezerTrack | null> {
  // The strict query finds the original; the loose one survives brackets,
  // "feat." and spellings Deezer files differently.
  const queries = song.artist
    ? [
        `artist:"${song.artist}" track:"${song.title}"`,
        `${song.artist} ${song.title}`,
      ]
    : [song.title];
  // Both are asked before choosing: a title-only hit from the first must not
  // win over the right artist from the second.
  const results: DeezerTrack[] = [];
  for (const q of queries) {
    const { data } = await deezer<{ data: DeezerTrack[] }>(
      `/search?q=${encodeURIComponent(q)}&limit=15`,
    );
    results.push(...data);
  }
  return pickTrack(results, song);
}

/** The portrait is kept only when the track is really by the song's artist. */
function describe(track: DeezerTrack, song: Song): SongArtwork {
  const theirs = song.artist && sameArtist(track.artist.name, song.artist);
  return {
    trackId: track.id,
    cover: hashFromUrl(track.album.cover_medium) ?? undefined,
    album: track.album.title,
    artistPicture: theirs
      ? (hashFromUrl(track.artist.picture_medium) ?? undefined)
      : undefined,
  };
}

async function readArtwork(): Promise<ArtworkFile> {
  try {
    return JSON.parse(await readFile(ARTWORK, "utf8")) as ArtworkFile;
  } catch {
    return { songs: {}, artists: {} };
  }
}

async function main() {
  const refresh = process.argv.includes("--refresh");
  const songs = JSON.parse(await readFile(SONGS, "utf8")) as Song[];
  const artwork = await readArtwork();
  const missed: string[] = [];
  let searched = 0;

  for (const song of songs) {
    const current = artwork.songs[song.id];
    const label = `${song.title}${song.artist ? ` — ${song.artist}` : ""}`;

    // Pinned to a track by hand, details not fetched yet.
    if (current && "trackId" in current && !current.cover) {
      const track = await deezer<DeezerTrack>(`/track/${current.trackId}`);
      artwork.songs[song.id] = { ...describe(track, song), pinned: true };
      console.log(`  📌 ${label} → ${track.title} (${track.artist.name})`);
      continue;
    }
    if (current && (current.pinned || "none" in current || !refresh)) continue;

    searched++;
    const track = await search(song);
    if (!track) {
      artwork.songs[song.id] = { none: true };
      missed.push(label);
      console.log(`  ✗ ${label}`);
      continue;
    }
    artwork.songs[song.id] = describe(track, song);
    console.log(`  ✓ ${label} → ${track.album.title}`);
  }

  // One portrait per artist, so all their songs show the same face.
  for (const song of songs) {
    const art = artwork.songs[song.id];
    if (!song.artist || !art || !("trackId" in art) || !art.artistPicture) {
      continue;
    }
    if (refresh || !artwork.artists[song.artist]) {
      artwork.artists[song.artist] ??= art.artistPicture;
    }
  }

  // Songs removed from the vault take their entries with them.
  const ids = new Set(songs.map((s) => s.id));
  for (const id of Object.keys(artwork.songs)) {
    if (!ids.has(id)) delete artwork.songs[id];
  }
  const sorted: ArtworkFile = {
    songs: Object.fromEntries(
      Object.entries(artwork.songs).sort(([a], [b]) => a.localeCompare(b)),
    ),
    artists: Object.fromEntries(
      Object.entries(artwork.artists).sort(([a], [b]) =>
        a.localeCompare(b, "fr"),
      ),
    ),
  };
  await writeFile(ARTWORK, `${JSON.stringify(sorted, null, 2)}\n`);

  console.log(
    `${searched} cherchés, ${Object.keys(sorted.artists).length} portraits d'artistes → data/artwork.json`,
  );
  if (missed.length > 0) {
    console.log(
      `Sans pochette (${missed.length}) : épingle le bon morceau à la main, voir l'en-tête du script.`,
    );
  }
}

await main();
