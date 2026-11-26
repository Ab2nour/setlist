"use client";

import {
  ArrowLeft,
  CircleCheck,
  Heart,
  Lock,
  MessageSquareText,
  Play,
  RotateCcw,
  Search,
  Square,
  Users,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Cover } from "@/components/cover";
import { Equalizer } from "@/components/song-row";
import type { SongWithArt } from "@/lib/artwork";
import {
  type AdminAction,
  type AdminView,
  WrongPinError,
} from "@/lib/live/backend";
import { DEMO_PIN, resetDemo, simulateCrowd } from "@/lib/live/demo";
import { waitingRequests } from "@/lib/live/state";
import { useBackend, usePolling } from "@/lib/live/use-live";
import { filterSongs, sortSongs } from "@/lib/songs";

const PIN_KEY = "setlist-scene-pin";
const POLL_SECONDS = 5;

function storedPin(): string {
  try {
    return localStorage.getItem(PIN_KEY) ?? "";
  } catch {
    return "";
  }
}

function timeAgo(at: number, now: number): string {
  const minutes = Math.round((now - at) / 60_000);
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  return `il y a ${Math.floor(minutes / 60)} h ${minutes % 60}`;
}

export function Scene({ songs }: { songs: SongWithArt[] }) {
  const { mode, backend } = useBackend();
  const [pin, setPin] = useState("");
  const [view, setView] = useState<AdminView | null>(null);
  const [error, setError] = useState<string | null>(null);

  const byId = useMemo(() => new Map(songs.map((s) => [s.id, s])), [songs]);

  const unlocked = view !== null;
  const fetchView = useCallback(
    () => (backend ? backend.admin(pin) : Promise.reject(new Error("off"))),
    [backend, pin],
  );
  const { offline, bump } = usePolling(
    unlocked ? backend : null,
    fetchView,
    setView,
    POLL_SECONDS,
  );

  async function unlock(candidate: string) {
    if (!backend) return;
    setError(null);
    try {
      const next = await backend.admin(candidate);
      try {
        localStorage.setItem(PIN_KEY, candidate);
      } catch {}
      setPin(candidate);
      setView(next);
    } catch (e) {
      setError(e instanceof WrongPinError ? "Code incorrect" : "Pas de réseau");
    }
  }

  // Try the remembered PIN once, as soon as the backend is known.
  // biome-ignore lint/correctness/useExhaustiveDependencies: once per backend; the PIN is read from storage, not from state that may lag
  useEffect(() => {
    const remembered = storedPin();
    if (backend && remembered) unlock(remembered);
  }, [backend]);

  async function act(action: AdminAction) {
    if (!backend) return;
    bump();
    try {
      setView(await backend.admin(pin, action));
      bump();
    } catch {
      setError("L'action n'est pas passée, réessaie");
    }
  }

  if (mode === "off") {
    return (
      <Shell>
        <p className="mt-10 text-ink-muted">
          Le direct n'est pas encore branché&nbsp;: colle l'URL du Google Apps
          Script dans <code>src/config.ts</code>, ou ouvre cette page avec{" "}
          <code>?demo</code> pour essayer.
        </p>
      </Shell>
    );
  }

  if (!unlocked) {
    return (
      <Shell>
        <PinForm onSubmit={unlock} error={error} demo={mode === "demo"} />
      </Shell>
    );
  }

  const nowPlaying = view.nowPlaying ? byId.get(view.nowPlaying.songId) : null;
  const requests = waitingRequests(
    view,
    songs.map((s) => s.id),
  );
  const waiting = requests.reduce((sum, r) => sum + r.votes, 0);

  return (
    <Shell
      status={
        <span className="flex items-center gap-2 text-xs text-ink-muted">
          {offline && <WifiOff className="size-4 text-accent" />}
          {mode === "demo" ? "démo" : "Google Sheet"} · {view.session}
        </span>
      }
    >
      {error && (
        <p className="mt-4 rounded-xl bg-accent-soft px-4 py-2 text-sm">
          {error}
        </p>
      )}

      <section className="mt-6">
        <h2 className="text-xs font-bold tracking-[0.2em] text-ink-muted uppercase">
          En ce moment
        </h2>
        {nowPlaying ? (
          <div className="mt-3 flex items-center gap-4 rounded-3xl bg-surface p-3">
            <Cover
              kind="cover"
              hash={nowPlaying.cover}
              size={72}
              label={nowPlaying.title}
              eager
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 font-display text-xl font-bold text-accent">
                <Equalizer className="shrink-0" />
                <span className="truncate">{nowPlaying.title}</span>
              </p>
              <p className="truncate text-ink-muted">{nowPlaying.artist}</p>
            </div>
          </div>
        ) : (
          <p className="mt-3 rounded-3xl border border-dashed border-line px-4 py-5 text-center text-ink-muted">
            Rien — choisis un morceau ci-dessous
          </p>
        )}
        {nowPlaying && (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => act({ action: "finish" })}
              className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-accent text-lg font-semibold text-accent-ink"
            >
              <CircleCheck className="size-5" />
              Terminé
            </button>
            <button
              type="button"
              onClick={() => act({ action: "stop" })}
              className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-line px-4 font-medium"
            >
              <Square className="size-4" />
              Annuler
            </button>
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="flex items-baseline justify-between text-xs font-bold tracking-[0.2em] text-ink-muted uppercase">
          Demandes
          <span className="tracking-normal normal-case">
            {waiting} vote{waiting > 1 ? "s" : ""} en attente
          </span>
        </h2>
        {requests.length === 0 ? (
          <p className="mt-3 text-ink-muted">Pas encore de demande.</p>
        ) : (
          <ol className="mt-2">
            {requests.map(({ songId, votes }) => {
              const song = byId.get(songId);
              if (!song) return null;
              return (
                <li key={songId}>
                  <PlayRow
                    song={song}
                    onPlay={() => act({ action: "play", songId })}
                    badge={
                      <span className="flex items-center gap-1 font-semibold text-accent tabular-nums">
                        <Heart className="size-4 fill-current" />
                        {votes}
                      </span>
                    }
                  />
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <Suggestions items={view.suggestions} />

      <Repertoire
        songs={songs}
        playing={view.nowPlaying?.songId ?? null}
        played={new Set(view.played)}
        onPlay={(songId) => act({ action: "play", songId })}
      />

      {view.played.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xs font-bold tracking-[0.2em] text-ink-muted uppercase">
            Déjà joués ({view.played.length})
          </h2>
          <ol className="mt-2 text-sm text-ink-muted">
            {view.played.map((id) => (
              <li key={id} className="py-1">
                {byId.get(id)?.title ?? id}
              </li>
            ))}
          </ol>
        </section>
      )}

      {mode === "demo" && <DemoControls songs={songs} onReset={() => bump()} />}

      <section className="mt-12 border-t border-line pt-6">
        <button
          type="button"
          onClick={() => {
            if (
              window.confirm(
                "Nouvelle soirée ? Les votes repartent de zéro (l'historique reste dans le Sheet).",
              )
            ) {
              act({ action: "newSession" });
            }
          }}
          className="flex h-12 items-center gap-2 rounded-full border border-line px-5 font-medium"
        >
          <RotateCcw className="size-4" />
          Nouvelle soirée
        </button>
      </section>
    </Shell>
  );
}

function Shell({
  children,
  status,
}: {
  children: React.ReactNode;
  status?: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-16">
      <nav className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="-ml-2 inline-flex h-11 items-center gap-2 rounded-full px-3 font-medium text-ink-muted"
        >
          <ArrowLeft className="size-5" />
          Répertoire
        </Link>
        {status}
      </nav>
      <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight">
        Scène
      </h1>
      {children}
    </div>
  );
}

function PinForm({
  onSubmit,
  error,
  demo,
}: {
  onSubmit: (pin: string) => void;
  error: string | null;
  demo: boolean;
}) {
  const [value, setValue] = useState("");
  return (
    <form
      className="mt-8 flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
    >
      <label className="flex flex-col gap-2">
        <span className="flex items-center gap-2 font-medium">
          <Lock className="size-4" />
          Code de la scène
        </span>
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          inputMode="numeric"
          autoComplete="current-password"
          type="password"
          className="h-14 rounded-2xl border border-line bg-surface px-4 text-center text-2xl tracking-[0.5em] outline-none focus:border-accent"
        />
      </label>
      {error && <p className="text-sm text-accent">{error}</p>}
      <button
        type="submit"
        className="h-14 rounded-2xl bg-accent text-lg font-semibold text-accent-ink"
      >
        Entrer
      </button>
      {demo && (
        <p className="text-sm text-ink-muted">
          Mode démo&nbsp;: le code est {DEMO_PIN}.
        </p>
      )}
    </form>
  );
}

function PlayRow({
  song,
  onPlay,
  badge,
  muted,
}: {
  song: SongWithArt;
  onPlay: () => void;
  badge?: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 py-2">
      <Cover kind="cover" hash={song.cover} size={44} label={song.title} />
      <div className={`min-w-0 flex-1 ${muted ? "text-ink-muted" : ""}`}>
        <p className="truncate font-semibold">{song.title}</p>
        <p className="truncate text-sm text-ink-muted">{song.artist}</p>
      </div>
      {badge}
      <button
        type="button"
        onClick={onPlay}
        aria-label={`Jouer ${song.title}`}
        className="grid size-12 shrink-0 place-items-center rounded-full bg-ink text-bg active:scale-95"
      >
        <Play className="size-5 fill-current" />
      </button>
    </div>
  );
}

function Suggestions({ items }: { items: AdminView["suggestions"] }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <section className="mt-8">
      <h2 className="flex items-center gap-2 text-xs font-bold tracking-[0.2em] text-ink-muted uppercase">
        <MessageSquareText className="size-4" />
        Suggestions ({items.length})
      </h2>
      {items.length === 0 ? (
        <p className="mt-3 text-ink-muted">Aucune pour l'instant.</p>
      ) : (
        <ul className="mt-2 divide-y divide-line/70">
          {items.map((item) => (
            <li
              key={`${item.at}-${item.text}`}
              className="flex justify-between gap-3 py-2.5"
            >
              <span className="min-w-0 break-words">{item.text}</span>
              <span className="shrink-0 text-xs text-ink-muted">
                {timeAgo(item.at, now)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Repertoire({
  songs,
  playing,
  played,
  onPlay,
}: {
  songs: SongWithArt[];
  playing: string | null;
  played: Set<string>;
  onPlay: (songId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const shown = sortSongs(
    filterSongs(songs, { query, genre: null, language: null }),
    "title",
  ).filter((s) => s.id !== playing);
  return (
    <section className="mt-8">
      <h2 className="text-xs font-bold tracking-[0.2em] text-ink-muted uppercase">
        Jouer autre chose
      </h2>
      <label className="relative mt-3 block">
        <span className="sr-only">Chercher</span>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-ink-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Chercher…"
          className="h-12 w-full rounded-2xl border border-line bg-surface pl-11 text-base outline-none focus:border-accent"
        />
      </label>
      <ul className="mt-1 max-h-[26rem] overflow-y-auto">
        {shown.map((song) => (
          <li key={song.id}>
            <PlayRow
              song={song}
              muted={played.has(song.id)}
              onPlay={() => onPlay(song.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Only in the demo: an imaginary audience, and a way to start over. */
function DemoControls({
  songs,
  onReset,
}: {
  songs: SongWithArt[];
  onReset: () => void;
}) {
  const [crowd, setCrowd] = useState(false);
  useEffect(() => {
    if (!crowd) return;
    const ids = songs.map((s) => s.id);
    const timer = setInterval(() => simulateCrowd(ids), 1500);
    return () => clearInterval(timer);
  }, [crowd, songs]);

  return (
    <section className="mt-10 rounded-3xl border border-dashed border-accent/60 p-4">
      <h2 className="text-xs font-bold tracking-[0.2em] text-accent uppercase">
        Démo
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Ce qui tient lieu de Google Sheet vit dans ce navigateur&nbsp;: ouvre le
        répertoire dans un autre onglet pour voir le public de l'intérieur.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          aria-pressed={crowd}
          onClick={() => setCrowd(!crowd)}
          className="flex h-11 items-center gap-2 rounded-full border border-line px-4 font-medium aria-pressed:border-accent aria-pressed:bg-accent-soft"
        >
          <Users className="size-4" />
          {crowd ? "Le public vote…" : "Simuler le public"}
        </button>
        <button
          type="button"
          onClick={() => {
            resetDemo();
            onReset();
          }}
          className="flex h-11 items-center gap-2 rounded-full border border-line px-4 font-medium"
        >
          <RotateCcw className="size-4" />
          Tout effacer
        </button>
      </div>
    </section>
  );
}
