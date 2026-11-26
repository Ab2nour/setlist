"use client";

import { imageUrl, type SongWithArt } from "@/lib/artwork";
import { Cover } from "./cover";
import { Equalizer } from "./song-row";

/**
 * The mini player along the bottom of the screen: what is being played right
 * now, whoever opened the page and wherever they scrolled.
 */
export function NowPlayingBar({
  song,
  onOpen,
}: {
  song: SongWithArt | null;
  onOpen: (song: SongWithArt) => void;
}) {
  if (!song) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <button
        type="button"
        onClick={() => onOpen(song)}
        aria-label={`En ce moment : ${song.title}${song.artist ? `, ${song.artist}` : ""}`}
        className="relative mx-auto flex w-full max-w-xl items-center gap-3 overflow-hidden rounded-2xl border border-line bg-surface/95 p-2 pr-4 text-left shadow-2xl shadow-black/40 backdrop-blur-md"
      >
        {song.cover && (
          // A wash of the cover's colours behind the bar, as Spotify does.
          // biome-ignore lint/performance/noImgElement: decorative blur of a 24 px file
          <img
            src={imageUrl("cover", song.cover, 24)}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full scale-150 object-cover opacity-30 blur-2xl"
          />
        )}
        <Cover
          kind="cover"
          hash={song.cover}
          size={44}
          label={song.title}
          className="relative"
          eager
        />
        <span className="relative min-w-0 flex-1">
          <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.15em] text-accent uppercase">
            <Equalizer className="h-2.5" />
            En ce moment
          </span>
          <span className="block truncate font-semibold">{song.title}</span>
          {song.artist && (
            <span className="block truncate text-sm text-ink-muted">
              {song.artist}
            </span>
          )}
        </span>
      </button>
    </div>
  );
}
