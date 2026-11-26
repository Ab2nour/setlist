"use client";

import { Heart } from "lucide-react";
import type { SongWithArt } from "@/lib/artwork";
import { Cover } from "./cover";

function Strip({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-[22px] font-bold tracking-tight">
          {title}
        </h2>
        {hint && <p className="text-sm text-ink-muted">{hint}</p>}
      </div>
      <ul className="no-scrollbar -mx-4 mt-3 flex snap-x gap-4 overflow-x-auto scroll-px-4 px-4 pb-1">
        {children}
      </ul>
    </section>
  );
}

/** The requests still waiting, as album cards: what the room wants next. */
export function TopRequests({
  requests,
  onOpen,
}: {
  requests: { song: SongWithArt; votes: number }[];
  onOpen: (song: SongWithArt) => void;
}) {
  if (requests.length === 0) return null;
  return (
    <Strip title="Les plus demandées" hint="ce soir">
      {requests.map(({ song, votes }, i) => (
        <li key={song.id} className="w-36 shrink-0 snap-start">
          <button
            type="button"
            onClick={() => onOpen(song)}
            className="w-full text-left"
          >
            <span className="relative block">
              <Cover
                kind="cover"
                hash={song.cover}
                size={144}
                label={song.title}
                className="shadow-lg shadow-black/20"
                eager={i < 3}
              />
              <span className="absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-xs font-semibold text-white backdrop-blur">
                <Heart className="size-3.5 fill-current" />
                {votes}
              </span>
            </span>
            <span className="mt-2 block truncate font-semibold">
              {song.title}
            </span>
            <span className="block truncate text-sm text-ink-muted">
              {song.artist}
            </span>
          </button>
        </li>
      ))}
    </Strip>
  );
}

/** Round portraits; tapping one narrows the list to that artist. */
export function ArtistStrip({
  artists,
  selected,
  onSelect,
}: {
  artists: { name: string; picture: string | null; count: number }[];
  selected: string | null;
  onSelect: (name: string | null) => void;
}) {
  if (artists.length < 3) return null;
  return (
    <Strip title="Artistes">
      {artists.map((artist, i) => {
        const on = selected === artist.name;
        return (
          <li key={artist.name} className="w-[88px] shrink-0 snap-start">
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onSelect(on ? null : artist.name)}
              className="group flex w-full flex-col items-center text-center"
            >
              <Cover
                kind="artist"
                hash={artist.picture}
                size={80}
                label={artist.name}
                eager={i < 4}
                className={`ring-offset-2 ring-offset-bg transition-shadow ${
                  on ? "ring-[3px] ring-accent" : ""
                }`}
              />
              <span
                className={`mt-2 line-clamp-2 text-[13px] leading-tight font-medium ${
                  on ? "text-accent" : ""
                }`}
              >
                {artist.name}
              </span>
            </button>
          </li>
        );
      })}
    </Strip>
  );
}
