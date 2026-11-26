/**
 * Turns one Obsidian note of the "playlists" database into a Song.
 *
 * Only the YAML frontmatter is read. The body of a note (lyrics, chords,
 * personal notes) never leaves the vault: the site is public.
 */
import { parse } from "yaml";
import { LEVELS, type Level, type Song, slugify } from "./songs";

/** The database's own files, which sit in the same folder as the songs. */
export const IGNORED_NOTES = new Set(["_database", "_template"]);

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

export function readFrontmatter(markdown: string): Record<string, unknown> {
  const match = FRONTMATTER.exec(markdown);
  if (!match) return {};
  const data: unknown = parse(match[1] ?? "");
  return data && typeof data === "object" && !Array.isArray(data)
    ? (data as Record<string, unknown>)
    : {};
}

/** "[[Georges Brassens|Brassens]]" → "Brassens", "[[Noir Désir]]" → "Noir Désir". */
export function stripWikilink(text: string): string {
  return text.replace(
    /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
    (_, target: string, alias?: string) => alias ?? target,
  );
}

/**
 * A tags field is a YAML list in the database plugin, but a hand-edited note
 * may hold a single string, or a comma-separated one.
 */
export function toList(value: unknown): string[] {
  const items = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(",")
      : value == null
        ? []
        : [value];
  return [
    ...new Set(
      items
        .filter((item) => item != null)
        .map((item) => stripWikilink(String(item)).trim())
        .filter(Boolean),
    ),
  ];
}

function toText(value: unknown): string | null {
  const [first] = toList(value);
  return first ?? null;
}

function toLevel(value: unknown): Level | null {
  const text = toText(value);
  return LEVELS.find((level) => level === text) ?? null;
}

/** Frontmatter keys are matched without regard to case or accents. */
function field(data: Record<string, unknown>, name: string): unknown {
  const wanted = slugify(name);
  const key = Object.keys(data).find((k) => slugify(k) === wanted);
  return key === undefined ? undefined : data[key];
}

export function noteToSong(fileName: string, markdown: string): Song {
  const title = fileName.replace(/\.md$/i, "").trim();
  const data = readFrontmatter(markdown);
  const artist = toText(field(data, "Auteur"));
  return {
    id: slugify(artist ? `${title} ${artist}` : title),
    title,
    artist,
    genres: toList(field(data, "Type")),
    languages: toList(field(data, "langue")),
    countries: toList(field(data, "pays")),
    instrumental: toList(field(data, "partie_instrumentale")),
    level: toLevel(field(data, "Apprentissage")),
  };
}

/** The raw `Apprentissage` value when it is not one the site knows. */
export function unknownLevel(markdown: string): string | null {
  const text = toText(field(readFrontmatter(markdown), "Apprentissage"));
  return text !== null && toLevel(text) === null ? text : null;
}
