import { QrCode } from "lucide-react";
import Link from "next/link";
import { CoverWall } from "@/components/cover-wall";
import { Playlist } from "@/components/playlist";
import { ShareButton } from "@/components/share-button";
import { SocialLinks } from "@/components/social-links";
import { site } from "@/config";
import { loadCatalog } from "@/lib/catalog";

const { playable, learning } = loadCatalog();

// Read at build time: the date the list was last published.
const updated = new Date().toLocaleDateString("fr-FR", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

export default function Home() {
  return (
    <div className="relative isolate mx-auto w-full max-w-xl px-4 pb-28">
      <CoverWall songs={playable} />
      <header className="pt-[max(7rem,calc(env(safe-area-inset-top)+6rem))]">
        <p className="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
          Ce soir, au choix
        </p>
        <div className="mt-1.5 flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-[48px] leading-none font-extrabold tracking-tight drop-shadow-[0_2px_12px_var(--bg)]">
              {site.name}
            </h1>
            <p className="mt-1.5 font-display text-lg text-ink-muted">
              {site.tagline}
            </p>
          </div>
          <ShareButton title={`${site.name} · répertoire`} url={site.url} />
        </div>
        <p className="mt-4 max-w-prose leading-relaxed text-pretty">
          {site.intro}
        </p>
      </header>

      <Playlist playable={playable} learning={learning} />

      <footer className="mt-16 flex flex-col items-center gap-6 text-center">
        <SocialLinks socials={site.socials} />
        <Link
          href="/qr"
          className="flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium text-ink-muted"
        >
          <QrCode className="size-4" />
          QR code de cette page
        </Link>
        <p className="text-xs text-ink-muted">Liste mise à jour le {updated}</p>
      </footer>
    </div>
  );
}
