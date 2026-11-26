/**
 * Which backend a page talks to.
 *
 * - The Apps Script URL is set: the real thing.
 * - `?demo` in the address, or the site opened from this computer or the
 *   local network: the in-browser demo, clearly labelled as such.
 * - Otherwise nothing live is shown. A published site without its Sheet must
 *   not show strangers fake votes.
 */
export type LiveMode = "apps-script" | "demo" | "off";

const LOCAL_HOST =
  /^(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|.+\.local)$/;

export function liveMode(
  endpoint: string,
  where: { hostname: string; search: string },
  demoRemembered: boolean,
): LiveMode {
  const params = new URLSearchParams(where.search);
  if (params.has("demo")) return params.get("demo") === "0" ? "off" : "demo";
  if (demoRemembered) return "demo";
  if (endpoint) return "apps-script";
  return LOCAL_HOST.test(where.hostname) ? "demo" : "off";
}
