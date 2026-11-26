"use client";

import { Check, Send } from "lucide-react";
import { useState } from "react";
import { MAX_SUGGESTION_LENGTH } from "@/lib/live/state";

/** For the song that is not in the list: it lands in the musician's Sheet. */
export function SuggestBox({
  onSuggest,
}: {
  onSuggest: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">(
    "idle",
  );

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim() || status === "sending") return;
    setStatus("sending");
    try {
      await onSuggest(text);
      setText("");
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section className="mt-10 rounded-3xl border border-line bg-surface px-4 py-5">
      <h2 className="font-display text-lg font-bold">
        Pas dans la liste&nbsp;?
      </h2>
      <p className="mt-1 text-sm text-ink-muted">
        Propose un morceau&nbsp;: je le vois pendant le concert, et je
        l'apprendrai peut-être pour la prochaine fois.
      </p>
      {status === "sent" ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-medium">
            <Check className="size-5 text-accent" />
            Bien reçu, merci&nbsp;!
          </p>
          <button
            type="button"
            onClick={() => setStatus("idle")}
            className="h-10 rounded-full px-3 text-sm font-medium text-ink-muted"
          >
            Une autre
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-4 flex gap-2">
          <label className="flex-1">
            <span className="sr-only">Titre et artiste</span>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MAX_SUGGESTION_LENGTH}
              placeholder="Titre, artiste"
              enterKeyHint="send"
              className="h-12 w-full rounded-2xl border border-line bg-bg px-4 text-base outline-none placeholder:text-ink-muted/80 focus:border-accent focus:ring-2 focus:ring-accent/30"
            />
          </label>
          <button
            type="submit"
            disabled={!text.trim() || status === "sending"}
            aria-label="Envoyer"
            className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-accent-ink disabled:opacity-40"
          >
            <Send className="size-5" />
          </button>
        </form>
      )}
      {status === "error" && (
        <p className="mt-2 text-sm text-ink-muted">
          Pas réussi à l'envoyer. Réessaie, ou viens me la dire&nbsp;!
        </p>
      )}
    </section>
  );
}
