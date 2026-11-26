/**
 * The songs as the pages use them: read from data/ at build time, joined
 * with their artwork, and split into what the audience may see.
 */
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
