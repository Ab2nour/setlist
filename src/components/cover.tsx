import { Music2 } from "lucide-react";
import { type ImageKind, imageSources } from "@/lib/artwork";

type Props = {
  kind: ImageKind;
  hash: string | null;
  /** Drawn size in CSS pixels; the file asked for matches it. */
  size: number;
  /** Seeds the placeholder's colour and initials. */
  label: string;
  className?: string;
  eager?: boolean;
};

/** A stable hue per name, so a song without a cover keeps its colour. */
function hue(text: string): number {
  let h = 0;
  for (const char of text) h = (h * 31 + (char.codePointAt(0) ?? 0)) % 360;
  return h;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => /\p{Letter}/u.test(word.charAt(0)))
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

/**
 * An album cover or an artist portrait from Deezer's CDN, at the size it is
 * drawn. Without one, a coloured tile: initials for an artist, a note for a
 * song.
 */
export function Cover({
  kind,
  hash,
  size,
  label,
  className = "",
  eager,
}: Props) {
  const shape = kind === "artist" ? "rounded-full" : "rounded-md";
  const box = `${shape} shrink-0 overflow-hidden ${className}`;
  const style = { width: size, height: size };

  if (!hash) {
    const h = hue(label);
    return (
      <div
        aria-hidden="true"
        className={`${box} grid place-items-center font-display font-bold text-white/90`}
        style={{
          ...style,
          background: `linear-gradient(135deg, oklch(0.55 0.12 ${h}), oklch(0.35 0.08 ${(h + 40) % 360}))`,
          fontSize: size * 0.34,
        }}
      >
        {kind === "artist" ? (
          initials(label)
        ) : (
          <Music2 style={{ width: size * 0.42, height: size * 0.42 }} />
        )}
      </div>
    );
  }

  return (
    // biome-ignore lint/performance/noImgElement: a static export has no image optimiser; the CDN sizes the file
    <img
      {...imageSources(kind, hash, size)}
      alt=""
      width={size}
      height={size}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={`${box} bg-surface-2 object-cover`}
      style={style}
    />
  );
}
