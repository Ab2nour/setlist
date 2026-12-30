"use client";

import { AArrowDown, AArrowUp } from "lucide-react";
import { useEffect, useState } from "react";
import type { Stanza } from "@/lib/lyrics";

const SIZES = [17, 20, 24, 29];
const KEY = "lyrics-size";

/**
 * The words, big enough to sing from a phone held at arm's length. The size
 * is the reader's to choose, and kept for the next song.
 */
export function LyricsView({ stanzas }: { stanzas: Stanza[] }) {
  const [size, setSize] = useState(1);

  useEffect(() => {
    const saved = Number(localStorage.getItem(KEY));
    if (saved >= 0 && saved < SIZES.length) setSize(saved);
  }, []);

  function change(by: number) {
    const next = Math.min(SIZES.length - 1, Math.max(0, size + by));
    setSize(next);
    localStorage.setItem(KEY, String(next));
  }

  const button =
    "grid size-11 place-items-center rounded-full border border-line bg-surface text-ink disabled:opacity-40";

  return (
    <section aria-labelledby="lyrics-title">
      <div className="flex items-center justify-between gap-3">
        <h2
          id="lyrics-title"
          className="font-display text-[22px] font-bold tracking-tight"
        >
          Paroles
        </h2>
        {/* biome-ignore lint/a11y/useSemanticElements: two buttons, not a form fieldset */}
        <div role="group" aria-label="Taille du texte" className="flex gap-2">
          <button
            type="button"
            aria-label="Texte plus petit"
            disabled={size === 0}
            onClick={() => change(-1)}
            className={button}
          >
            <AArrowDown className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Texte plus grand"
            disabled={size === SIZES.length - 1}
            onClick={() => change(1)}
            className={button}
          >
            <AArrowUp className="size-5" />
          </button>
        </div>
      </div>

      <div
        className="mt-5 space-y-7 leading-[1.45]"
        style={{ fontSize: SIZES[size] }}
      >
        {stanzas.map((stanza, i) => {
          const chorus = /refrain|chorus/i.test(stanza.label ?? "");
          return (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: stanzas never move; the order is the identity
              key={i}
              className={
                chorus ? "border-l-4 border-accent pl-4 font-semibold" : ""
              }
            >
              {stanza.label && (
                <p className="mb-1.5 text-xs font-bold tracking-[0.18em] text-accent uppercase">
                  {stanza.label}
                </p>
              )}
              {stanza.lines.map((line, j) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a line can repeat; its place is the identity
                <p key={j} className="text-pretty">
                  {line}
                </p>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}
