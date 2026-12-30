import type { SongWithArt } from "@/lib/artwork";
import { Cover } from "./cover";

const COLUMNS = 6;
const ROWS = 4;
const SIZE = 104;

/**
 * The repertoire's album covers as a tilted wall behind the header, fading
 * into the page: what is on the menu tonight, before a word is read.
 */
export function CoverWall({ songs }: { songs: SongWithArt[] }) {
  const covers = songs.filter((song) => song.cover);
  if (covers.length < 6) return null;
  const tiles = Array.from({ length: COLUMNS * ROWS }, (_, i) =>
    covers.at((i * 7) % covers.length),
  ).filter((song) => song !== undefined);
  return (
    <div
      aria-hidden="true"
      className="cover-wall pointer-events-none absolute top-0 left-1/2 -z-10 h-[420px] w-screen -translate-x-1/2 overflow-hidden"
    >
      <div
        className="absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 -rotate-[8deg] gap-2.5"
        style={{ gridTemplateColumns: `repeat(${COLUMNS}, ${SIZE}px)` }}
      >
        {tiles.map((song, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: the same cover repeats; the place is the identity
            key={i}
            className={i % 2 ? "translate-y-6" : ""}
          >
            <Cover
              kind="cover"
              hash={song.cover}
              size={SIZE}
              label={song.title}
              eager
              className="rounded-xl shadow-xl shadow-black/30"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
