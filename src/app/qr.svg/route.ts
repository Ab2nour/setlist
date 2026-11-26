import { site } from "@/config";
import { qrSvg } from "@/lib/qr";

// Written once at build time to out/qr.svg, for stickers and flyers.
export const dynamic = "force-static";

export async function GET() {
  return new Response(await qrSvg(site.url), {
    headers: { "Content-Type": "image/svg+xml" },
  });
}
