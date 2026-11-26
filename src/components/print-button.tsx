"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="flex h-12 items-center gap-2 rounded-full bg-accent px-5 font-semibold text-accent-ink"
    >
      <Printer className="size-5" />
      Imprimer l'affiche
    </button>
  );
}
