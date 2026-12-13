// Error reports without personal data (platform floor, 2026-12-01). The app scrubs before sending and the
// toneturn-errlog edge function scrubs again before storing (never trust the client). Pure and dependency-free:
// the app, the edge function (Deno) and the unit tests (vitest) all import it.
// What a report may carry: message, stack, app version, route (screen name only), user agent, an anonymous device id,
// the kind and a count. Never tokens, emails, notes, user ids, query strings or URL fragments.

export const LIMITS = { message: 500, stack: 4000, route: 60, ua: 200, version: 40, device: 40, kind: 20 } as const;
// 'upload' (2026-12-13): a background upload that failed (cloud/uploadGuard.ts); a server without migration
// 20270115000000 stores it as 'error' (the message still starts with "upload ")
export const KINDS = ['error', 'rejection', 'boundary', 'manual', 'upload'] as const;
export type ErrKind = (typeof KINDS)[number];

export interface ErrReport {
  kind: ErrKind;
  message: string;
  stack: string;
  version: string;
  route: string;
  ua: string;
  device: string;
  /** a short hash of message + first stack frame, to group repeats */
  fp: string;
  /** how many times this same error happened since the last send (deduplicated on the device) */
  count: number;
  /** ISO time it first happened in this batch */
  at: string;
}

const RULES: [RegExp, string][] = [
  // JWTs (Supabase access tokens) and other three-part base64url tokens
  [/\beyJ[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}\.[A-Za-z0-9_-]{5,}/g, '<jwt>'],
  // API keys by their public prefixes
  [/\b(sk-ant-[A-Za-z0-9_-]{6,}|sk_(live|test)_[A-Za-z0-9]{6,}|sb_(publishable|secret)_[A-Za-z0-9_-]{6,}|AIza[0-9A-Za-z_-]{20,}|ghp_[A-Za-z0-9]{20,}|xox[abprs]-[A-Za-z0-9-]{10,})/g, '<key>'],
  // "Bearer xyz", "token=xyz", "apikey: xyz", "password=xyz"
  [/\b(bearer)\s+[A-Za-z0-9._~+/=-]{8,}/gi, '$1 <token>'],
  [/\b(access_token|refresh_token|provider_token|id_token|token|apikey|api_key|key|secret|password|passwd|code|otp)(["']?\s*[:=]\s*["']?)[^\s"'&,;)}\]]+/gi, '$1$2<redacted>'],
  // emails
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '<email>'],
  // URLs: keep scheme, host and path; drop the query string and the fragment (OAuth puts tokens in both)
  [/(\bhttps?:\/\/[^\s?#"'<>)]*)[?#][^\s"'<>)]*/gi, '$1'],
  // UUIDs (user, class and result ids)
  [/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<id>'],
  // long hex or base64-ish runs (hashes, secrets, session ids)
  [/\b[0-9a-f]{32,}\b/gi, '<hex>'],
  [/\b[A-Za-z0-9+/_-]{40,}={0,2}/g, '<blob>'],
  // long digit runs (phone numbers, card-like numbers); short numbers such as line:col stay
  [/\+?\d[\d\s-]{8,}\d/g, '<num>'],
];

/** Removes personal data and secrets from free text (messages, stacks). */
export function scrub(text: unknown): string {
  let s = typeof text === 'string' ? text : text == null ? '' : String(text);
  for (const [re, to] of RULES) s = s.replace(re, to);
  return s;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** The screen part of a hash route only: "#/drills/abc?x=1" -> "drills". Never ids or arguments. */
export function routeName(hashOrPath: unknown): string {
  const s = typeof hashOrPath === 'string' ? hashOrPath : '';
  const m = /^#?\/?([a-z0-9-]{1,40})/i.exec(s.replace(/^.*#/, '#'));
  return m ? m[1].toLowerCase() : 'home';
}

/** A short, stable hash (FNV-1a, hex) of the message and the first stack frame. */
export function fingerprint(message: string, stack: string): string {
  const frame = stack.split('\n').find((l) => /at |@/.test(l)) ?? '';
  const src = `${message}|${frame.replace(/:\d+:\d+/g, '').replace(/-[A-Za-z0-9_]{6,}\.js/g, '.js')}`;
  let h = 0x811c9dc5;
  for (let i = 0; i < src.length; i++) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

const DEVICE_RE = /^[a-z0-9-]{8,40}$/i;
const VERSION_RE = /^[0-9A-Za-z.+-]{1,40}$/;

/** Cleans one report (client before sending, server before storing): unknown fields dropped, every text scrubbed and clipped. */
export function cleanReport(r: Partial<Record<keyof ErrReport, unknown>> | null | undefined, now = new Date()): ErrReport | null {
  if (!r || typeof r !== 'object') return null;
  const message = clip(scrub(r.message).trim(), LIMITS.message);
  if (!message) return null;
  const stack = clip(scrub(r.stack), LIMITS.stack);
  const kind = (KINDS as readonly string[]).includes(String(r.kind)) ? (r.kind as ErrKind) : 'error';
  const version = typeof r.version === 'string' && VERSION_RE.test(r.version) ? r.version : 'unknown';
  const device = typeof r.device === 'string' && DEVICE_RE.test(r.device) ? r.device : 'unknown';
  const count = Math.min(1000, Math.max(1, Math.round(Number(r.count) || 1)));
  const atMs = Date.parse(String(r.at ?? ''));
  const at = Number.isFinite(atMs) && Math.abs(atMs - now.getTime()) < 7 * 864e5 ? new Date(atMs).toISOString() : now.toISOString();
  const fp = typeof r.fp === 'string' && /^[0-9a-f]{8}$/.test(r.fp) ? r.fp : fingerprint(message, stack);
  return {
    kind,
    message,
    stack,
    version,
    route: clip(routeName(r.route), LIMITS.route),
    ua: clip(scrub(r.ua), LIMITS.ua),
    device,
    fp,
    count,
    at,
  };
}

/** The most reports one request may carry, and the most bytes. */
export const MAX_BATCH = 10;
export const MAX_BODY_BYTES = 64 * 1024;
