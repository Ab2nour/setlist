import { FlaskConical } from "lucide-react";
import Link from "next/link";

/** Says plainly that the votes on screen are not real ones. */
export function DemoBanner() {
  return (
    <aside className="mt-5 flex items-center gap-2.5 rounded-2xl border border-dashed border-accent/60 px-3.5 py-2.5 text-sm">
      <FlaskConical className="size-4 shrink-0 text-accent" />
      <p className="min-w-0">
        <strong className="font-semibold">Démo</strong>, votes simulés ici ·{" "}
        <Link href="/scene" target="_blank" className="font-semibold underline">
          la scène
        </Link>{" "}
        (code {"1234"})
      </p>
    </aside>
  );
}
