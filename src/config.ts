/**
 * Everything about the site that is not a song. Edit this file, push, and the
 * site follows.
 */
import type { Level } from "@/lib/songs";

export type Social = {
  /** Picks the icon; "link" is a plain link icon for anything else. */
  kind:
    | "instagram"
    | "youtube"
    | "tiktok"
    | "spotify"
    | "facebook"
    | "soundcloud"
    | "bandcamp"
    | "link";
  label: string;
  url: string;
};

export const site = {
  name: "Abdenour",
  tagline: "Guitare · voix",
  intro:
    "Choisis un morceau dans la liste et viens me le demander entre deux chansons.",

  /**
   * The address the QR code points to. GitHub Actions sets it from the Pages
   * deployment; set NEXT_PUBLIC_SITE_URL yourself for a custom domain.
   */
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000/",

  /**
   * Which `Apprentissage` values the audience sees. "playable" is the
   * repertoire; "learning" is shown apart, as songs on their way. Any other
   * value ("todo", the wish list) is not published at all.
   */
  levels: {
    playable: ["soirée", "presque-entier"],
    learning: ["début"],
  } satisfies Record<string, Level[]>,

  /**
   * Votes, suggestions and the song being played, through the Google Apps
   * Script in apps-script/. Paste its web app URL (…/exec) here once
   * deployed; it is public by nature, the PIN is what guards /scene.
   *
   * While it is empty the site shows nothing live, except on this computer,
   * on the local network, or with ?demo in the address: there a demo stands
   * in for the Sheet, inside the browser.
   */
  live: {
    endpoint:
      process.env.NEXT_PUBLIC_LIVE_ENDPOINT ||
      "https://script.google.com/macros/s/AKfycbyrQsBtL3-UORqEyOuklvOHzN5SNa5w30mlWznAl1Qx-Hmqs0u67awUQqy4tRmIdamL/exec",
    /** How often an open page asks for news. */
    pollSeconds: 10,
  },

  /** Shown at the bottom of the page; an empty list hides the section. */
  socials: [
    // { kind: "instagram", label: "Instagram", url: "https://instagram.com/…" },
    // { kind: "youtube", label: "YouTube", url: "https://youtube.com/@…" },
  ] as Social[],
};
