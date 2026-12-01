// CORS allow-list for the app's edge functions (platform floor, 2026-12-01). Pure and dependency-free: the edge
// functions (Deno) import it, the unit tests (vitest) too.
// Allowed: the main site, its Netlify deploy previews, the GitHub Pages copy, and local/LAN dev servers.
// Extra origins (a partner build) come from the ALLOWED_ORIGINS secret, comma-separated, exact matches only.

export const APP_ORIGINS = ['https://7sense.netlify.app', 'https://yosshos.github.io'] as const;

const NETLIFY_PREVIEW = /^https:\/\/[a-z0-9-]+--7sense\.netlify\.app$/;
const LOCAL_DEV = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/;
// `vite --mode https --host` on a phone over the LAN (private IPv4 ranges only)
const LAN_DEV = /^https?:\/\/(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d{1,5})?$/;

/** Whether a browser Origin may call the functions. */
export function originAllowed(origin: string | null | undefined, extra: readonly string[] = []): boolean {
  if (!origin) return false;
  const o = origin.trim().toLowerCase();
  if ((APP_ORIGINS as readonly string[]).includes(o)) return true;
  if (extra.some((e) => e.trim().toLowerCase().replace(/\/+$/, '') === o)) return true;
  return NETLIFY_PREVIEW.test(o) || LOCAL_DEV.test(o) || LAN_DEV.test(o);
}

/** The ALLOWED_ORIGINS secret as a list. */
export const extraOrigins = (raw: string | null | undefined): string[] =>
  (raw ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * CORS headers for one request. An allowed origin is echoed back (with Vary: Origin); any other origin gets no
 * Access-Control-Allow-Origin, so the browser blocks the response. Requests with no Origin (server scripts) get none
 * either: they do not need CORS.
 */
export function corsHeaders(origin: string | null | undefined, methods = 'POST, OPTIONS', extra: readonly string[] = []): Record<string, string> {
  const h: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': methods,
    Vary: 'Origin',
  };
  if (origin && originAllowed(origin, extra)) h['Access-Control-Allow-Origin'] = origin;
  return h;
}

/** A browser request from a foreign site: refuse it outright (an Origin header that is not on the list). */
export const foreignOrigin = (origin: string | null | undefined, extra: readonly string[] = []): boolean => !!origin && !originAllowed(origin, extra);
