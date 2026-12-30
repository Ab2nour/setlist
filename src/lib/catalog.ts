/**
 * The songs as the pages use them: read from data/ at build time, joined
 * with their artwork, and split into what the audience may see.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { site } from "@/config";
import artwork from "../../data/artwork.json";
import songs from "../../data/songs.json";
import { type ArtworkFile, type SongWithArt, withArtwork } from "./artwork";
import { partitionByLevel, type Song } from "./songs";

export function loadCatalog(): {
  playable: SongWithArt[];
  learning: SongWithArt[];
} {
  return partitionByLevel(
    withArtwork(songs as Song[], artwork as ArtworkFile),
    site.levels,
  );
}

/**
 * The words of a song, from data/lyrics/<id>.txt, or null while there is no
 * such file. Read at build time only.
 */
export function lyricsFor(id: string): string | null {
  const file = join(process.cwd(), "data", "lyrics", `${id}.txt`);
  return existsSync(file) ? readFileSync(file, "utf8") : null;
}
