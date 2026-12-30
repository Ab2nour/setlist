"use client";

import { Search, Shuffle, Sprout, X } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { artistsOf, type SongWithArt } from "@/lib/artwork";
import { waitingRequests } from "@/lib/live/state";
import { useLive } from "@/lib/live/use-live";
import {
  countValues,
  filterSongs,
  genreLabel,
  groupSongs,
  languageLabel,
  type SortKey,
} from "@/lib/songs";
import { DemoBanner } from "./demo-banner";
import { NowPlayingBar } from "./now-playing-bar";
import { type RowLive, SongRow } from "./song-row";
import { SongSheet } from "./song-sheet";
import { ArtistStrip, TopRequests } from "./strips";
import { SuggestBox } from "./suggest-box";

type Props = {
  playable: SongWithArt[];
  learning: SongWithArt[];
};

export function Playlist({ playable, learning }: Props) {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState<string | null>(null);
  const [language, setLanguage] = useState<string | null>(null);
  const [artist, setArtist] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("genre");
  const [open, setOpen] = useState<SongWithArt | null>(null);
  const deferredQuery = useDeferredValue(query);
  const live = useLive();

  const all = useMemo(() => [...playable, ...learning], [playable, learning]);
  const byId = useMemo(() => new Map(all.map((s) => [s.id, s])), [all]);
  const genres = useMemo(
    () => countValues(playable, (s) => s.genres),
    [playable],
  );
  const languages = useMemo(
    () => countValues(playable, (s) => s.languages),
    [playable],
  );
  const artists = useMemo(() => artistsOf(playable), [playable]);

  const filters = { query: deferredQuery, genre, language, artist };
  const shown = filterSongs(playable, filters);
  const groups = groupSongs(shown, sort);
  const learningShown = filterSongs(learning, filters);
  const filtered =
    query.trim() !== "" ||
    genre !== null ||
    language !== null ||
    artist !== null;
  const learningIds = new Set(learning.map((s) => s.id));

  const { state } = live;
  const playedIds = new Set(state?.played ?? []);
  const nowPlaying = state?.nowPlaying
    ? (byId.get(state.nowPlaying.songId) ?? null)
    : null;
  const requests = state
    ? waitingRequests(
        state,
        playable.map((s) => s.id),
      )
        .slice(0, 10)
        .flatMap(({ songId, votes }) => {
          const song = byId.get(songId);
          return song ? [{ song, votes }] : [];
        })
    : [];

  function rowLive(song: SongWithArt): RowLive | undefined {
    if (!state) return undefined;
    return {
      votes: state.votes[song.id] ?? 0,
      voted: live.myVotes.has(song.id),
      playing: state.nowPlaying?.songId === song.id,
      played: playedIds.has(song.id),
      onVote: () => live.vote(song.id),
    };
  }

  function reset() {
    setQuery("");
    setGenre(null);
    setLanguage(null);
    setArtist(null);
  }

  function shuffle() {
    const pool = shown.length > 0 ? shown : playable;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) setOpen(pick);
  }

  return (
    <>
      {live.mode === "demo" && <DemoBanner />}

      <TopRequests requests={requests} onOpen={setOpen} />
      <ArtistStrip artists={artists} selected={artist} onSelect={setArtist} />

      <div className="sticky top-0 z-30 -mx-4 mt-8 border-b border-line/70 bg-bg/85 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Chercher un morceau</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Chercher…"
              enterKeyHint="search"
              autoComplete="off"
              className="h-12 w-full rounded-2xl border border-line bg-surface pr-11 pl-11 text-base outline-none placeholder:text-ink-muted/80 focus:border-accent focus:ring-2 focus:ring-accent/30 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                aria-label="Effacer la recherche"
                onClick={() => setQuery("")}
                className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center rounded-xl text-ink-muted"
              >
                <X className="size-5" />
              </button>
            )}
          </label>
          <SortToggle value={sort} onChange={setSort} />
        </div>
        {(genre || language || artist) && (
          <div className="mt-2 flex flex-wrap gap-1.5 text-sm">
            {artist && (
              <ActivePill label={artist} onClear={() => setArtist(null)} />
            )}
            {genre && (
              <ActivePill
                label={genreLabel(genre)}
                onClear={() => setGenre(null)}
              />
            )}
            {language && (
              <ActivePill
                label={languageLabel(language)}
                onClear={() => setLanguage(null)}
              />
            )}
          </div>
        )}
      </div>

      <ChipRow
        label="Genre"
        all="Tous les genres"
        options={genres}
        value={genre}
        onChange={setGenre}
        format={genreLabel}
      />
      <ChipRow
        label="Langue"
        all="Toutes les langues"
        options={languages}
        value={language}
        onChange={setLanguage}
        format={languageLabel}
      />

      <div className="mt-6 flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[22px] font-bold tracking-tight">
            Le répertoire
          </h2>
          <p className="text-sm text-ink-muted" aria-live="polite">
            {filtered
              ? `${shown.length} sur ${playable.length} morceaux`
              : `${playable.length} morceaux`}
            {state ? " · ♥ pour demander" : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={shuffle}
          aria-label="Un morceau au hasard"
          title="Au hasard"
          className="grid size-14 shrink-0 place-items-center rounded-full bg-accent text-accent-ink shadow-lg shadow-black/20 transition-transform active:scale-95"
        >
          <Shuffle className="size-6" />
        </button>
      </div>

      {shown.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-line px-6 py-10 text-center">
          <p className="font-display text-xl font-semibold">
            Pas dans la liste…
          </p>
          <p className="mt-2 text-ink-muted">
            {state
              ? "Propose-la juste en dessous : je la connais peut-être !"
              : "Demande quand même : je la connais peut-être, ou je l'apprendrai pour la prochaine fois !"}
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 h-11 rounded-full bg-surface-2 px-5 font-medium"
          >
            Revoir toute la liste
          </button>
        </div>
      ) : (
        <div className="mt-1">
          {groups.map((group) => (
            <section key={group.initial} aria-label={group.initial}>
              <h3
                className={
                  sort === "genre"
                    ? "mt-7 mb-1 flex items-baseline gap-2 font-display text-lg font-bold tracking-tight"
                    : "mt-4 mb-0.5 font-display text-sm font-bold tracking-widest text-accent"
                }
              >
                {group.initial}
                {sort === "genre" && (
                  <span className="text-sm font-medium text-ink-muted">
                    {group.songs.length}
                  </span>
                )}
              </h3>
              <ul>
                {group.songs.map((song) => (
                  <li key={song.id}>
                    <SongRow
                      song={song}
                      sort={sort}
                      onOpen={setOpen}
                      live={rowLive(song)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {learningShown.length > 0 && (
        <section className="mt-12 rounded-3xl bg-surface-2/70 px-4 pt-5 pb-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <Sprout className="size-5 text-accent" />
            En cours d'apprentissage
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Pas encore prêts, mais ça vient. Tu peux m'encourager&nbsp;!
          </p>
          <ul className="mt-2">
            {learningShown.map((song) => (
              <li key={song.id}>
                <SongRow
                  song={song}
                  sort="title"
                  onOpen={setOpen}
                  live={rowLive(song)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {state && <SuggestBox onSuggest={live.suggest} />}

      {/* Room for the mini player, so it never hides the last line. */}
      {nowPlaying && <div className="h-20" />}
      <NowPlayingBar song={nowPlaying} onOpen={setOpen} />

      <SongSheet
        song={open}
        learning={open !== null && learningIds.has(open.id)}
        live={open ? rowLive(open) : undefined}
        onClose={() => setOpen(null)}
      />
    </>
  );
}

function SortToggle({
  value,
  onChange,
}: {
  value: SortKey;
  onChange: (key: SortKey) => void;
}) {
  const options: [SortKey, string][] = [
    ["genre", "Genre"],
    ["title", "Titre"],
    ["artist", "Artiste"],
  ];
  return (
    // biome-ignore lint/a11y/useSemanticElements: a two-button segmented control, not a form fieldset
    <div
      role="group"
      aria-label="Trier par"
      className="flex h-12 shrink-0 rounded-2xl border border-line bg-surface p-1 text-sm"
    >
      {options.map(([key, label]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className="rounded-xl px-2.5 font-medium text-ink-muted aria-pressed:bg-ink aria-pressed:text-bg"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function ChipRow({
  label,
  all,
  options,
  value,
  onChange,
  format,
}: {
  label: string;
  all: string;
  options: { value: string; count: number }[];
  value: string | null;
  onChange: (value: string | null) => void;
  format: (value: string) => string;
}) {
  if (options.length < 2) return null;
  const chip =
    "flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium transition-colors";
  const on = "border-ink bg-ink text-bg";
  const off = "border-line bg-surface text-ink";
  return (
    // biome-ignore lint/a11y/useSemanticElements: a row of toggle chips, not a form fieldset
    <div
      role="group"
      aria-label={label}
      className="no-scrollbar -mx-4 mt-3 flex gap-2 overflow-x-auto px-4"
    >
      <button
        type="button"
        aria-pressed={value === null}
        onClick={() => onChange(null)}
        className={`${chip} ${value === null ? on : off}`}
      >
        {all}
      </button>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(value === option.value ? null : option.value)}
          className={`${chip} ${value === option.value ? on : off}`}
        >
          {format(option.value)}
          <span className="text-xs opacity-60">{option.count}</span>
        </button>
      ))}
    </div>
  );
}

function ActivePill({
  label,
  onClear,
}: {
  label: string;
  onClear: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClear}
      aria-label={`Retirer le filtre ${label}`}
      className="flex h-8 items-center gap-1 rounded-full bg-accent-soft pr-2 pl-3 font-medium"
    >
      {label}
      <X className="size-4" />
    </button>
  );
}
