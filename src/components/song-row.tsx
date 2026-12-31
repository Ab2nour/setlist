"use client";

import { Check } from "lucide-react";
import type { SongWithArt } from "@/lib/artwork";
import { genreLabel, languageFlag, type SortKey } from "@/lib/songs";
import { Cover } from "./cover";
import { VoteButton } from "./vote-button";

export type RowLive = {
  votes: number;
  voted: boolean;
  playing: boolean;
  played: boolean;
  onVote: () => void;
};

type Props = {
  song: SongWithArt;
  sort: SortKey;
  onOpen: (song: SongWithArt) => void;
  /** Absent when nothing live is shown: no vote button at all. */
  live?: RowLive;
};

export function Equalizer({ className = "" }: { className?: string }) {
  return (
    <span className={`eq ${className}`} aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}

export function SongRow({ song, sort, onOpen, live }: Props) {
  const [primary, secondary] =
    sort === "artist" && song.artist
      ? [song.artist, song.title]
      : [song.title, song.artist];
  // Under a genre heading, the genre on every line would only repeat it.
  const genre = sort === "genre" ? undefined : song.genres[0];
  const flags = song.languages.map(languageFlag).filter(Boolean).join(" ");
  const detail = [secondary, genre ? genreLabel(genre) : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => onOpen(song)}
        className="flex min-h-16 min-w-0 flex-1 items-center gap-3 rounded-lg py-2 text-left active:bg-surface-2/60"
      >
        <Cover kind="cover" hash={song.cover} size={48} label={song.title} />
        <span className="min-w-0 flex-1">
          <span
            className={`flex items-center gap-2 text-[16px] leading-snug font-semibold ${
              live?.playing ? "text-accent" : ""
            } ${live?.played ? "text-ink-muted" : ""}`}
          >
            {live?.playing && <Equalizer className="shrink-0" />}
            <span className="truncate">{primary}</span>
          </span>
          <span className="flex items-center gap-1.5 text-sm leading-snug text-ink-muted">
            {live?.played && (
              <span className="flex shrink-0 items-center gap-0.5 font-medium">
                <Check className="size-3.5" />
                Jouée
              </span>
            )}
            <span className="truncate">{detail}</span>
            {flags && (
              <span className="shrink-0" aria-hidden="true">
                {flags}
              </span>
            )}
          </span>
        </span>
      </button>
      {live && !live.played && !live.playing && (
        <VoteButton
          count={live.votes}
          voted={live.voted}
          onVote={live.onVote}
        />
      )}
    </div>
  );
}
