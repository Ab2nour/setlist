/**
 * Lyrics as the song page shows them: stanzas split on blank lines, each
 * with an optional label written as its own first line in brackets —
 * "[Refrain]", "[Couplet 2]". Pure, so it is tested without files.
 */
export type Stanza = { label: string | null; lines: string[] };

export function parseLyrics(text: string): Stanza[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.split("\n").map((line) => line.trimEnd()))
    .map((lines) => lines.filter((line) => line.trim() !== ""))
    .filter((lines) => lines.length > 0)
    .map((lines) => {
      const label = /^\[(.+)\]$/.exec(lines[0]?.trim() ?? "")?.[1] ?? null;
      return { label, lines: label ? lines.slice(1) : lines };
    })
    .filter((stanza) => stanza.label || stanza.lines.length > 0);
}

/** Where to read the words while a song has none of its own here. */
export function lyricsSearchUrl(song: {
  title: string;
  artist: string | null;
}): string {
  const q = ["paroles", song.title, song.artist].filter(Boolean).join(" ");
  return `https://www.google.com/search?q=${encodeURIComponent(q)}`;
}
