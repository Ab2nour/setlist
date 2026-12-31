/**
 * The song model, and everything the playlist page does to a list of songs:
 * labels, search, filters, grouping. Pure functions only, so all of it is
 * tested without a browser.
 */

/** The `Apprentissage` select of the Obsidian database, in learning order. */
export const LEVELS = ["todo", "début", "presque-entier", "soirée"] as const;
export type Level = (typeof LEVELS)[number];

export type Song = {
  /** Stable slug of the title and artist, unique across the file. */
  id: string;
  title: string;
  artist: string | null;
  /** The `Type` tags, as stored (their value, not their label). */
  genres: string[];
  languages: string[];
  countries: string[];
  /** Which instrumental parts are played (`partie_instrumentale`). */
  instrumental: string[];
  level: Level | null;
  /** Shown on the song's page in place of the lyrics, written by hand. */
  note?: { title: string; text: string };
};

/**
 * Display labels for the `Type` values. The Obsidian database shows a label
 * and stores a value, and the two differ ("metal" is shown as "metalcore"), so
 * the label the audience sees is chosen here. A value missing from this map is
 * shown capitalised as is.
 */
const GENRE_LABELS: Record<string, string> = {
  humoristique: "Humour",
  "dessin animé": "Dessins animés",
  "variété italienne": "Variété italienne",
  "rock'n'roll": "Rock'n'roll",
  "chanson française": "Chanson française",
  rock: "Rock",
  "heavy-metal": "Heavy metal",
  metal: "Metalcore",
  "power-metal": "Power metal",
  japan: "Japon",
  anime: "Anime",
  france: "France",
  gipsy: "Gipsy",
  rap: "Rap",
};

/** Played without words: its page has no lyrics to look for. */
export function isInstrumental(song: Pick<Song, "genres">): boolean {
  return song.genres.includes("instrumental");
}

export function capitalise(text: string): string {
  return text.charAt(0).toLocaleUpperCase("fr") + text.slice(1);
}

export function isKnownGenre(value: string): boolean {
  return Object.hasOwn(GENRE_LABELS, value);
}

export function genreLabel(value: string): string {
  return GENRE_LABELS[value] ?? capitalise(value.replaceAll("-", " "));
}

export function languageLabel(value: string): string {
  return capitalise(value);
}

/**
 * A flag per language, for the chips, the tags and the rows. A language is
 * not a country, so it is the flag people expect: England's for English,
 * Algeria's for Arabic, as Khaled and raï are the Arabic sung here.
 */
const LANGUAGE_FLAGS: Record<string, string> = {
  français: "🇫🇷",
  anglais: "🇬🇧",
  espagnol: "🇪🇸",
  italien: "🇮🇹",
  arabe: "🇩🇿",
  portugais: "🇧🇷",
  allemand: "🇩🇪",
  japonais: "🇯🇵",
  russe: "🇷🇺",
  roumain: "🇷🇴",
  coréen: "🇰🇷",
  kabyle: "🇩🇿",
};

export function languageFlag(value: string): string | null {
  return LANGUAGE_FLAGS[value] ?? null;
}

/** "🇫🇷 Français", or the plain name for a language without a flag here. */
export function languageWithFlag(value: string): string {
  const flag = languageFlag(value);
  return flag ? `${flag} ${languageLabel(value)}` : languageLabel(value);
}

/** Lower case, no accents, no punctuation: "Ça plane pour moi" → "ca plane pour moi". */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("fr")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim();
}

export function slugify(text: string): string {
  return fold(text).replaceAll(" ", "-");
}

/**
 * Every word typed must be found somewhere in the title, the artist, a genre
 * or a language — so "brassens copains" and "anime japonais" both work.
 */
export function matchesQuery(song: Song, query: string): boolean {
  const words = fold(query).split(" ").filter(Boolean);
  if (words.length === 0) return true;
  const haystack = fold(
    [
      song.title,
      song.artist ?? "",
      ...song.genres.map(genreLabel),
      ...song.languages,
      ...song.countries,
    ].join(" "),
  );
  return words.every((word) => haystack.includes(word));
}

export type Filters = {
  query: string;
  genre: string | null;
  language: string | null;
  artist?: string | null;
};

export function filterSongs<T extends Song>(songs: T[], filters: Filters): T[] {
  return songs.filter(
    (song) =>
      (filters.artist == null || song.artist === filters.artist) &&
      (filters.genre === null || song.genres.includes(filters.genre)) &&
      (filters.language === null ||
        song.languages.includes(filters.language)) &&
      matchesQuery(song, filters.query),
  );
}

/** The values present in the list, most frequent first, for the filter chips. */
export function countValues(
  songs: Song[],
  pick: (song: Song) => string[],
): { value: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const song of songs) {
    for (const value of new Set(pick(song))) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value, "fr"));
}

export type SortKey = "genre" | "title" | "artist";

/**
 * Songs are filed as their title reads, so the audience finds "Les copains
 * d'abord" under L. Only a leading "The" is skipped, as every music app
 * does: "The Bard's Song" sits under B.
 */
export function sortableText(text: string): string {
  return fold(text).replace(/^the (?=\S)/, "");
}

function sortKeyOf(song: Song, key: SortKey): string {
  if (key === "artist" && song.artist) return sortableText(song.artist);
  return sortableText(song.title);
}

export function sortSongs<T extends Song>(songs: T[], key: SortKey): T[] {
  return [...songs].sort(
    (a, b) =>
      sortKeyOf(a, key).localeCompare(sortKeyOf(b, key), "fr") ||
      sortableText(a.title).localeCompare(sortableText(b.title), "fr"),
  );
}

/** Songs under a letter heading; digits and symbols share "#". */
export function groupByInitial<T extends Song>(
  songs: T[],
  key: SortKey,
): { initial: string; songs: T[] }[] {
  const groups: { initial: string; songs: T[] }[] = [];
  for (const song of sortSongs(songs, key)) {
    const first = sortKeyOf(song, key).charAt(0).toUpperCase();
    const initial = /[A-Z]/.test(first) ? first : "#";
    const last = groups.at(-1);
    if (last?.initial === initial) last.songs.push(song);
    else groups.push({ initial, songs: [song] });
  }
  // "#" goes last: people look for letters first.
  return [
    ...groups.filter((g) => g.initial !== "#"),
    ...groups.filter((g) => g.initial === "#"),
  ];
}

/**
 * Under every genre a song has, so Scooby-Doo is found with the cartoons and
 * with the rock; biggest genre first, songs without one at the end.
 */
export function groupByGenre<T extends Song>(
  songs: T[],
): { initial: string; songs: T[] }[] {
  const byGenre = new Map<string, T[]>();
  for (const song of sortSongs(songs, "title")) {
    const genres = song.genres.length > 0 ? new Set(song.genres) : [""];
    for (const genre of genres) {
      byGenre.set(genre, [...(byGenre.get(genre) ?? []), song]);
    }
  }
  return [...byGenre]
    .sort(
      ([a, x], [b, y]) =>
        Number(a === "") - Number(b === "") ||
        y.length - x.length ||
        genreLabel(a).localeCompare(genreLabel(b), "fr"),
    )
    .map(([genre, list]) => ({
      initial: genre ? genreLabel(genre) : "Autres",
      songs: list,
    }));
}

/** The headings and their songs, for whichever order is chosen. */
export function groupSongs<T extends Song>(
  songs: T[],
  key: SortKey,
): { initial: string; songs: T[] }[] {
  return key === "genre" ? groupByGenre(songs) : groupByInitial(songs, key);
}

/**
 * Splits the repertoire into what is shown as playable tonight and what is
 * shown as being learnt. Anything else (the "todo" wish list, by default)
 * stays private. A song without a level is taken as playable: the field was
 * added to the database after its first songs.
 */
export function partitionByLevel<T extends Song>(
  songs: T[],
  levels: { playable: readonly Level[]; learning: readonly Level[] },
): { playable: T[]; learning: T[] } {
  return {
    playable: songs.filter(
      (s) => s.level === null || levels.playable.includes(s.level),
    ),
    learning: songs.filter(
      (s) => s.level !== null && levels.learning.includes(s.level),
    ),
  };
}
