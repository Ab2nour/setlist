"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";

/** The phone's own share sheet, or a copied link where there is none. */
export function ShareButton({ title, url }: { title: string; url: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
      } catch {
        // Closing the share sheet rejects; there is nothing to report.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copie ce lien :", url);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={copied ? "Lien copié" : "Partager la page"}
      title={copied ? "Lien copié" : "Partager"}
      className="grid size-12 shrink-0 place-items-center rounded-full border border-line bg-surface/70 backdrop-blur"
    >
      {copied ? <Check className="size-5" /> : <Share2 className="size-5" />}
    </button>
  );
}
