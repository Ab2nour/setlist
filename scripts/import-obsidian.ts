/**
 * Rebuilds data/songs.json from the Obsidian folder that holds the songs
 * database (the folder with `_database.md` in it).
 *
 *   npm run import:obsidian -- "<vault>/musique 🎵/guitare-chant 🎤🎸/playlists"
 *   npm run import:obsidian -- "<folder>" --dry-run
 *
 * Only frontmatter is read; the body of a note is never copied.
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join, relative } from "node:path";
import { IGNORED_NOTES, noteToSong, unknownLevel } from "../src/lib/obsidian";
import { isKnownGenre, type Song, sortSongs } from "../src/lib/songs";

const OUTPUT = join(import.meta.dirname, "..", "data", "songs.json");

async function listNotes(folder: string): Promise<string[]> {
  const entries = await readdir(folder, {
    recursive: true,
    withFileTypes: true,
  });
  return entries
    .filter((e) => e.isFile() && e.name.toLowerCase().endsWith(".md"))
    .map((e) => join(e.parentPath, e.name))
    .filter((path) => !IGNORED_NOTES.has(basename(path, ".md")))
    .filter((path) => !path.split("/").some((part) => part.startsWith(".")));
}

/** Two notes with the same title and artist keep both, with distinct ids. */
function uniqueIds(songs: Song[]): Song[] {
  const seen = new Map<string, number>();
  return songs.map((song) => {
    const n = (seen.get(song.id) ?? 0) + 1;
    seen.set(song.id, n);
    return n === 1 ? song : { ...song, id: `${song.id}-${n}` };
  });
}

function tally(values: (string | null)[]): string {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v ?? "—", (counts.get(v ?? "—") ?? 0) + 1);
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([v, n]) => `${v} ${n}`)
    .join(", ");
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const folder = args.find((a) => !a.startsWith("--"));
  if (!folder) {
    console.error(
      'usage: npm run import:obsidian -- "<folder with _database.md>" [--dry-run]',
    );
    process.exit(1);
  }

  const paths = await listNotes(folder);
  const songs: Song[] = [];
  for (const path of paths) {
    const markdown = await readFile(path, "utf8");
    const odd = unknownLevel(markdown);
    if (odd) {
      console.warn(
        `  ! ${relative(folder, path)}: Apprentissage "${odd}" inconnu, traité comme vide`,
      );
    }
    songs.push(noteToSong(basename(path), markdown));
  }
  const sorted = uniqueIds(sortSongs(songs, "title"));

  const unlabelled = [...new Set(sorted.flatMap((s) => s.genres))].filter(
    (g) => !isKnownGenre(g),
  );
  console.log(`${sorted.length} morceaux lus dans ${folder}`);
  console.log(`  Apprentissage : ${tally(sorted.map((s) => s.level))}`);
  console.log(`  sans auteur   : ${sorted.filter((s) => !s.artist).length}`);
  if (unlabelled.length > 0) {
    console.log(
      `  Type sans libellé dans src/lib/songs.ts : ${unlabelled.join(", ")}`,
    );
  }

  if (dryRun) {
    console.log("--dry-run : data/songs.json n'est pas modifié");
    return;
  }
  await writeFile(OUTPUT, `${JSON.stringify(sorted, null, 2)}\n`);
  console.log(`→ ${relative(process.cwd(), OUTPUT)}`);
}

await main();
