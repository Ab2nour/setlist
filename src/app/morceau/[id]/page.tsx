import { ArrowLeft, ExternalLink, Guitar, Music2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cover } from "@/components/cover";
import { LyricsView } from "@/components/lyrics-view";
import { imageUrl } from "@/lib/artwork";
import { loadCatalog, lyricsFor } from "@/lib/catalog";
import { lyricsSearchUrl, parseLyrics } from "@/lib/lyrics";
import { genreLabel, isInstrumental, languageWithFlag } from "@/lib/songs";

const { playable, learning } = loadCatalog();
const songs = [...playable, ...learning];

// A static export: every song's page is written at build time, no other.
export const dynamicParams = false;

export function generateStaticParams() {
  return songs.map((song) => ({ id: song.id }));
}

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const song = songs.find((s) => s.id === id);
  if (!song) return {};
  return {
    title: song.artist ? `${song.title} — ${song.artist}` : song.title,
    description: `Les paroles de ${song.title}, pour chanter avec moi.`,
  };
}

/**
 * One song, to sing along: its cover on a wash of its colours, and the words
 * underneath in a size the reader picks.
 */
export default async function SongPage({ params }: Props) {
  const { id } = await params;
  const song = songs.find((s) => s.id === id);
  if (!song) notFound();
  const text = lyricsFor(song.id);
  const stanzas = text ? parseLyrics(text) : [];
  const tags = [
    ...song.genres.map(genreLabel),
    ...song.languages.map(languageWithFlag),
  ];

  return (
    <div className="relative isolate mx-auto w-full max-w-xl px-4 pb-24">
      {song.cover && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -z-10 h-96 w-screen -translate-x-1/2 overflow-hidden"
        >
          {/* biome-ignore lint/performance/noImgElement: decorative blur of a 24 px file */}
          <img
            src={imageUrl("cover", song.cover, 24)}
            alt=""
            className="size-full scale-125 object-cover opacity-60 blur-3xl"
          />
          <div className="absolute inset-0 bg-linear-to-b from-transparent via-bg/50 to-bg" />
        </div>
      )}

      <nav className="pt-[max(1rem,env(safe-area-inset-top))]">
        <Link
          href="/"
          className="-ml-2 inline-flex h-11 items-center gap-2 rounded-full px-3 font-medium text-ink-muted"
        >
          <ArrowLeft className="size-5" />
          Répertoire
        </Link>
      </nav>

      <header className="mt-4 flex flex-col items-center text-center">
        <Cover
          kind="cover"
          hash={song.cover}
          size={176}
          label={song.title}
          eager
          className="rounded-xl shadow-2xl shadow-black/40"
        />
        <h1 className="mt-6 font-display text-[34px] leading-tight font-extrabold tracking-tight text-balance">
          {song.title}
        </h1>
        {song.artist && (
          <p className="mt-1 text-lg text-ink-muted">{song.artist}</p>
        )}
        {tags.length > 0 && (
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
        )}
      </header>

      <div className="mt-10">
        {stanzas.length > 0 ? (
          <LyricsView stanzas={stanzas} />
        ) : isInstrumental(song) ? (
          <section className="rounded-3xl bg-surface-2/70 px-6 py-9 text-center">
            <Guitar className="mx-auto size-8 text-accent" />
            <p className="mt-3 font-display text-xl font-semibold text-balance">
              {song.note?.title ?? "Pas de paroles, que de la guitare"}
            </p>
            <p className="mt-2 text-pretty text-ink-muted">
              {song.note?.text ??
                "Celui-là s'écoute : installe-toi et laisse-toi porter."}
            </p>
          </section>
        ) : (
          <section className="rounded-3xl border border-dashed border-line px-6 py-9 text-center">
            <Music2 className="mx-auto size-8 text-accent" />
            <p className="mt-3 font-display text-xl font-semibold">
              Les paroles arrivent bientôt
            </p>
            <p className="mt-2 text-ink-muted">
              En attendant, tu les trouveras ici pour chanter avec moi.
            </p>
            <a
              href={lyricsSearchUrl(song)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex h-12 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-accent-ink"
            >
              Voir les paroles
              <ExternalLink className="size-4" />
            </a>
          </section>
        )}
      </div>
    </div>
  );
}
