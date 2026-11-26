import { Link as LinkIcon } from "lucide-react";
import {
  type SimpleIcon,
  siBandcamp,
  siFacebook,
  siInstagram,
  siSoundcloud,
  siSpotify,
  siTiktok,
  siYoutube,
} from "simple-icons";
import type { Social } from "@/config";

const BRANDS: Record<Exclude<Social["kind"], "link">, SimpleIcon> = {
  instagram: siInstagram,
  youtube: siYoutube,
  tiktok: siTiktok,
  spotify: siSpotify,
  facebook: siFacebook,
  soundcloud: siSoundcloud,
  bandcamp: siBandcamp,
};

function SocialIcon({ kind }: { kind: Social["kind"] }) {
  if (kind === "link") return <LinkIcon className="size-5" />;
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={BRANDS[kind].path} />
    </svg>
  );
}

export function SocialLinks({ socials }: { socials: Social[] }) {
  if (socials.length === 0) return null;
  return (
    <ul className="flex flex-wrap justify-center gap-2">
      {socials.map((social) => (
        <li key={social.url}>
          <a
            href={social.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 font-medium"
          >
            <SocialIcon kind={social.kind} />
            {social.label}
          </a>
        </li>
      ))}
    </ul>
  );
}
