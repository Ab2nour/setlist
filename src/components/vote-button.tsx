"use client";

import { Heart } from "lucide-react";

type Props = {
  count: number;
  voted: boolean;
  onVote: () => void;
  /** "row" sits at the end of a list line; "large" is the sheet's button. */
  variant?: "row" | "large";
};

/** "I want to hear this one", with how many people already said so. */
export function VoteButton({ count, voted, onVote, variant = "row" }: Props) {
  const label = voted ? "Retirer ma demande" : "Je veux l'entendre";

  if (variant === "large") {
    return (
      <button
        type="button"
        aria-pressed={voted}
        onClick={onVote}
        className="flex h-14 flex-1 items-center justify-center gap-2.5 rounded-2xl border border-line bg-surface-2 text-lg font-semibold transition-colors aria-pressed:border-accent aria-pressed:bg-accent-soft"
      >
        <Heart
          key={String(voted)}
          className={`size-5 ${voted ? "pop fill-accent text-accent" : ""}`}
        />
        {voted ? "Demandée" : "Je la veux"}
        {count > 0 && (
          <span className="text-base font-medium text-ink-muted">{count}</span>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={voted}
      aria-label={`${label} (${count} demande${count > 1 ? "s" : ""})`}
      onClick={(e) => {
        e.stopPropagation();
        onVote();
      }}
      className="flex h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl text-ink-muted active:bg-surface-2"
    >
      <Heart
        key={String(voted)}
        className={`size-[22px] ${voted ? "pop fill-accent text-accent" : ""}`}
      />
      <span
        className={`mt-0.5 text-[11px] leading-none font-semibold tabular-nums ${
          voted ? "text-accent" : ""
        } ${count === 0 ? "invisible" : ""}`}
      >
        {count}
      </span>
    </button>
  );
}
