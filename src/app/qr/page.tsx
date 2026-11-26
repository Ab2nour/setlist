import { ArrowLeft, Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/print-button";
import { site } from "@/config";
import { qrSvg } from "@/lib/qr";

export const metadata: Metadata = { title: "QR code" };

/**
 * Two uses, one page: held up on the phone at the bar, or printed as an A4
 * poster for the guitar case. Print hides the buttons and keeps the poster.
 */
export default async function QrPage() {
  const svg = await qrSvg(site.url);
  const display = site.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const svgHref = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/qr.svg`;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-8 print:max-w-none print:justify-center print:px-[15mm]">
      <nav className="no-print">
        <Link
          href="/"
          className="-ml-2 inline-flex h-11 items-center gap-2 rounded-full px-3 font-medium text-ink-muted"
        >
          <ArrowLeft className="size-5" />
          Répertoire
        </Link>
      </nav>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 text-center print:gap-[12mm]">
        <div>
          <p className="text-sm font-semibold tracking-[0.2em] text-accent uppercase print:text-base print:text-black">
            Tu veux une chanson ?
          </p>
          <h1 className="mt-2 font-display text-5xl leading-none font-extrabold tracking-tight print:text-8xl">
            {site.name}
          </h1>
          <p className="mt-2 font-display text-xl text-ink-muted print:text-3xl">
            {site.tagline}
          </p>
        </div>

        <div
          className="w-full max-w-80 rounded-3xl bg-white p-4 shadow-xl print:max-w-[130mm] print:p-0 print:shadow-none [&_svg]:h-auto [&_svg]:w-full"
          role="img"
          aria-label={`QR code vers ${display}`}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG drawn at build time from our own URL
          dangerouslySetInnerHTML={{ __html: svg }}
        />

        <div>
          <p className="font-display text-2xl font-bold text-balance print:text-5xl">
            Scanne, choisis, demande-moi !
          </p>
          <p className="mt-2 text-ink-muted print:text-2xl">{display}</p>
        </div>
      </main>

      <div className="no-print mt-8 flex flex-wrap justify-center gap-3">
        <PrintButton />
        <a
          href={svgHref}
          download="qr-repertoire.svg"
          className="flex h-12 items-center gap-2 rounded-full border border-line bg-surface px-5 font-medium"
        >
          <Download className="size-5" />
          SVG
        </a>
      </div>
    </div>
  );
}
