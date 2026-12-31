"use client";

import { Check, Maximize2, MicVocal, Sprout, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { imageUrl, type SongWithArt } from "@/lib/artwork";
import {
  genreLabel,
  isInstrumental,
  languageLabel,
  languageWithFlag,
} from "@/lib/songs";
import { Cover } from "./cover";
import type { RowLive } from "./song-row";
import { Equalizer } from "./song-row";
import { VoteButton } from "./vote-button";

type Props = {
  song: SongWithArt | null;
  learning: boolean;
  live?: RowLive;
  onClose: () => void;
};

/**
 * One song, as a bottom sheet: its cover on a wash of its own colours, and
 * two things to do — ask for it, or blow the title up to the whole screen,
 * because in a bar holding a phone up beats shouting over the music.
 */
export function SongSheet({ song, learning, live, onClose }: Props) {
  const sheet = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDialogElement>(null);
  const [shown, setShown] = useState<SongWithArt | null>(song);

  useEffect(() => {
    const dialog = sheet.current;
    if (!dialog) return;
    if (song) {
      setShown(song);
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [song]);

  return (
    <>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: a click on the backdrop closes; Escape already does it from the keyboard */}
      <dialog
        ref={sheet}
        className="sheet"
        aria-labelledby="sheet-title"
        onClose={onClose}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        {shown && (
          <div className="relative overflow-hidden rounded-t-3xl border border-b-0 border-line bg-surface px-5 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl">
            {shown.cover && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden"
              >
                {/* biome-ignore lint/performance/noImgElement: decorative blur of a 24 px file */}
                <img
                  src={imageUrl("cover", shown.cover, 24)}
                  alt=""
                  className="size-full scale-125 object-cover opacity-60 blur-3xl"
                />
                <div className="absolute inset-0 bg-linear-to-b from-transparent via-surface/40 to-surface" />
              </div>
            )}

            <div className="relative">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-ink/20" />
              <button
                type="button"
                aria-label="Fermer"
                onClick={() => sheet.current?.close()}
                className="absolute top-1 -right-2 grid size-11 place-items-center rounded-full text-ink-muted hover:bg-surface-2/60"
              >
                <X className="size-5" />
              </button>

              <div className="flex justify-center pt-4">
                <Cover
                  kind="cover"
                  hash={shown.cover}
                  size={192}
                  label={shown.title}
                  className="rounded-xl shadow-2xl shadow-black/40"
                  eager
                />
              </div>

              {live?.playing && (
                <p className="mt-5 flex items-center justify-center gap-2 text-sm font-bold tracking-[0.15em] text-accent uppercase">
                  <Equalizer />
                  En ce moment
                </p>
              )}
              {live?.played && (
                <p className="mt-5 flex items-center justify-center gap-1.5 text-sm font-medium text-ink-muted">
                  <Check className="size-4" />
                  Déjà jouée ce soir
                </p>
              )}

              <h2
                id="sheet-title"
                className="mt-4 text-center font-display text-3xl leading-tight font-bold text-balance"
              >
                {shown.title}
              </h2>
              {shown.artist && (
                <p className="mt-1 text-center text-lg text-ink-muted">
                  {shown.artist}
                </p>
              )}

              <Tags song={shown} />

              {learning && (
                <p className="mt-5 flex gap-2.5 rounded-2xl bg-accent-soft px-4 py-3 text-sm">
                  <Sprout className="mt-0.5 size-4 shrink-0" />
                  <span>
                    Je l'apprends en ce moment. Demande-la quand même&nbsp;: ça
                    me motive, et je tenterai peut-être&nbsp;!
                  </span>
                </p>
              )}

              <div className="mt-6 flex gap-2.5">
                {live && !live.played && !live.playing && (
                  <VoteButton
                    variant="large"
                    count={live.votes}
                    voted={live.voted}
                    onVote={live.onVote}
                  />
                )}
                <button
                  type="button"
                  onClick={() => stage.current?.showModal()}
                  className="flex h-14 flex-1 items-center justify-center gap-2.5 rounded-2xl bg-accent text-lg font-semibold text-accent-ink transition-transform active:scale-[0.98]"
                >
                  <Maximize2 className="size-5" />
                  {live ? "En grand" : "Me la montrer en grand"}
                </button>
              </div>
              {!isInstrumental(shown) && (
                <Link
                  href={`/morceau/${shown.id}/`}
                  className="mt-2.5 flex h-12 items-center justify-center gap-2 rounded-2xl border border-line bg-surface/70 font-semibold"
                >
                  <MicVocal className="size-5" />
                  Les paroles, pour chanter
                </Link>
              )}
              <p className="mt-3 text-center text-sm text-ink-muted">
                {live
                  ? "Les plus demandées passent en premier."
                  : "Ou viens me la demander entre deux morceaux."}
              </p>
            </div>
          </div>
        )}
      </dialog>

      {/* biome-ignore lint/a11y/useKeyWithClickEvents: a tap anywhere closes; Escape already does it from the keyboard */}
      <dialog
        ref={stage}
        className="stage"
        aria-label={shown ? `${shown.title}, en grand` : undefined}
        onClick={(e) => e.currentTarget.close()}
      >
        {shown && (
          <div className="flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
            <p className="text-xl text-ink-muted">Tu peux jouer…</p>
            <p className="font-display text-[clamp(2.75rem,13vw,6rem)] leading-[0.95] font-extrabold text-balance break-words">
              {shown.title}
            </p>
            {shown.artist && (
              <p className="font-display text-[clamp(1.5rem,7vw,3rem)] font-semibold text-accent">
                {shown.artist}
              </p>
            )}
            <p className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] text-sm text-ink-muted">
              Touche l'écran pour fermer
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}

function Tags({ song }: { song: SongWithArt }) {
  const tags = [
    ...song.genres.map(genreLabel),
    ...song.languages.map(languageWithFlag),
    ...song.countries,
    ...song.instrumental.map((part) => `${languageLabel(part)} instrumentale`),
  ];
  if (tags.length === 0) return null;
  return (
    <ul className="mt-4 flex flex-wrap justify-center gap-1.5 text-sm">
      {tags.map((tag) => (
        <li
          key={tag}
          className="rounded-full bg-surface-2/80 px-3 py-1.5 leading-none"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}
