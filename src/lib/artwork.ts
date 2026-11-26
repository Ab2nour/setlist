/**
 * Album covers and artist pictures, from Deezer.
 *
 * The import stores only the image's hash; the URL is built here at the size
 * it is drawn at. Deezer's CDN resizes on request, so a 48 px thumbnail costs
 * a 2 KB file, not the 1000 px original.
 */
import { fold, type Song } from "./songs";

export type ImageKind = "cover" | "artist";

/** What `data/artwork.json` holds, and what the import script maintains. */
export type ArtworkFile = {
  /** By song id. `none` means "searched, nothing right": not searched again. */
  songs: Record<string, SongArtwork>;
  /** By artist name, exactly as written in the songs. */
  artists: Record<string, string>;
};

export type SongArtwork = (
  | { trackId: number; cover?: string; album?: string; artistPicture?: string }
  | { none: true }
) & {
  /** Set by hand: never searched again, even on --refresh. */
  pinned?: boolean;
};

/** Deezer's hash for "no image", served as a grey placeholder. */
const EMPTY_HASH = "d41d8cd98f00b204e9800998ecf8427e";

export function imageUrl(kind: ImageKind, hash: string, px: number): string {
  const size = Math.round(px);
  return `https://cdn-images.dzcdn.net/images/${kind}/${hash}/${size}x${size}-000000-80-0-0.jpg`;
}

/** `src` and `srcSet` for an image drawn `px` CSS pixels wide. */
export function imageSources(kind: ImageKind, hash: string, px: number) {
  return {
    src: imageUrl(kind, hash, px * 2),
    srcSet: [1, 2, 3]
      .map((density) => `${imageUrl(kind, hash, px * density)} ${density}x`)
      .join(", "),
  };
}

/** The hash inside a Deezer image URL, or null for a missing or blank image. */
export function hashFromUrl(url: string | null | undefined): string | null {
  const match = /\/images\/(?:cover|artist)\/([0-9a-f]{32})\//.exec(url ?? "");
  const hash = match?.[1] ?? null;
  return hash === EMPTY_HASH ? null : hash;
}

/** The part of a Deezer search result the import reads. */
export type DeezerTrack = {
  id: number;
  title: string;
  album: { title: string; cover_medium?: string | null };
  artist: { name: string; picture_medium?: string | null };
};

const NOT_THE_ORIGINAL =
  /karaoke|instrumental|tribute|cover|made famous|in the style of/;

export function sameArtist(a: string, b: string): boolean {
  const [x, y] = [fold(a), fold(b)];
  return x === y || x.includes(y) || y.includes(x);
}

/**
 * The search result that is this song: the right artist matters most, then
 * the title. Karaoke and tribute versions lose unless the song is one. Null
 * when nothing matches either, rather than a stranger's cover.
 */
export function pickTrack(
  results: DeezerTrack[],
  song: Pick<Song, "title" | "artist">,
): DeezerTrack | null {
  const title = fold(song.title);
  let best: DeezerTrack | null = null;
  let bestScore = 0;
  for (const track of results) {
    const found = fold(track.title);
    let score = 0;
    if (song.artist && sameArtist(track.artist.name, song.artist)) score += 3;
    if (found === title) score += 2;
    else if (found.startsWith(title) || title.startsWith(found)) score += 1;
    const label = fold(
      `${track.title} ${track.album.title} ${track.artist.name}`,
    );
    if (NOT_THE_ORIGINAL.test(label) && !NOT_THE_ORIGINAL.test(title)) {
      score -= 2;
    }
    if (score > bestScore) {
      best = track;
      bestScore = score;
    }
  }
  return best;
}

export type SongWithArt = Song & {
  cover: string | null;
  artistPicture: string | null;
};

export function withArtwork(
  songs: Song[],
  artwork: ArtworkFile,
): SongWithArt[] {
  return songs.map((song) => {
    const art = artwork.songs[song.id];
    const found = art && "trackId" in art ? art : null;
    return {
      ...song,
      cover: found?.cover ?? null,
      artistPicture:
        (song.artist ? artwork.artists[song.artist] : undefined) ??
        found?.artistPicture ??
        null,
    };
  });
}

/** Artists by number of songs, for the strip of portraits. */
export function artistsOf(
  songs: SongWithArt[],
): { name: string; picture: string | null; count: number }[] {
  const byName = new Map<string, { picture: string | null; count: number }>();
  for (const song of songs) {
    if (!song.artist) continue;
    const entry = byName.get(song.artist) ?? { picture: null, count: 0 };
    entry.count += 1;
    entry.picture ??= song.artistPicture;
    byName.set(song.artist, entry);
  }
  return [...byName]
    .map(([name, entry]) => ({ name, ...entry }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "fr"));
}
