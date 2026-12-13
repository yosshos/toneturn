// What every background upload shares (owner 2026-12-13: the takes stopped reaching the server and nothing said so):
// a time limit on each request (a fetch that never answers must never wedge a queue), back-off retries, a session
// refresh when the token has run out, the kind of failure read off the error, and a report to the error log (kind
// 'upload', no personal data: the queue's name, the HTTP status, the error code and class only — never a row, a
// message from the server, an id or a token). Pure except reportUpload / freshSession.

import { reportError } from './errlog';
import { supabase } from './cloud';

/** One request's time limit. */
export const UPLOAD_TIMEOUT_MS = 30_000;
/** The waits between retries after a failed round (the last one repeats). */
export const BACKOFF_MS = [15_000, 30_000, 60_000, 120_000, 300_000] as const;
/** While rows wait, the queues are flushed at least this often. */
export const FLUSH_EVERY_MS = 180_000;

/** The wait before retry number `fails` (1 = the first failure). Pure. */
export function backoffMs(fails: number): number {
  return BACKOFF_MS[Math.min(Math.max(fails, 1), BACKOFF_MS.length) - 1];
}

export class UploadTimeout extends Error {
  constructor(what: string) {
    super(`${what} timed out`);
    this.name = 'UploadTimeout';
  }
}
/** `p`, or a rejection after `ms` (the request itself may still finish later: the server ignores a repeat). */
export function withTimeout<T>(p: Promise<T> | PromiseLike<T>, ms = UPLOAD_TIMEOUT_MS, what = 'upload'): Promise<T> {
  const h: { t?: ReturnType<typeof setTimeout> } = {};
  const timer = new Promise<never>((_, rej) => {
    h.t = setTimeout(() => rej(new UploadTimeout(what)), ms);
  });
  return Promise.race([Promise.resolve(p), timer]).finally(() => clearTimeout(h.t));
}

/** The HTTP status and the error code of a failed request (PostgREST / supabase-js / fetch errors), when there are. */
export function errInfo(e: unknown): { status: number | null; code: string | null; name: string } {
  const o = (e && typeof e === 'object' ? e : {}) as Record<string, unknown>;
  const status = typeof o.status === 'number' ? o.status : typeof o.statusCode === 'number' ? o.statusCode : null;
  const code = typeof o.code === 'string' || typeof o.code === 'number' ? String(o.code).slice(0, 12) : null;
  const name = e instanceof Error ? e.name : typeof e;
  return { status, code, name: name.slice(0, 40) };
}

/** The token ran out or was refused: refresh the session and try again. Pure. */
export function isAuthError(e: unknown): boolean {
  const { status, code } = errInfo(e);
  if (status === 401) return true;
  if (code === 'PGRST301' || code === 'PGRST302' || code === 'PGRST303') return true;
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && typeof (e as { message?: unknown }).message === 'string' ? (e as { message: string }).message : '';
  return /jwt|signed out|session/i.test(msg);
}

/** The server refused the rows themselves (a check, a type, a size): sending them again never helps. Pure. */
export function isRowError(e: unknown): boolean {
  const { status, code } = errInfo(e);
  if (isAuthError(e)) return false;
  // Postgres data / integrity classes: 22xxx (data exception), 23xxx (integrity: check, not null…)
  if (code && /^2[23][0-9A-Z]{3}$/.test(code)) return true;
  return status === 400 || status === 413 || status === 422;
}

/** One line for the error log: which queue, what step, the status / code / class. No personal data. Pure. */
export function uploadLine(queue: string, step: string, e: unknown): string {
  const { status, code, name } = errInfo(e);
  return `upload ${queue} ${step}: ${name}${status !== null ? ` status=${status}` : ''}${code ? ` code=${code}` : ''}`;
}

class UploadFailure extends Error {
  constructor(line: string) {
    super(line);
    this.name = 'UploadFailure';
  }
}
/** Report a failed upload step to the error log (kind 'upload'; the log merges repeats and keeps its own limits). */
export function reportUpload(queue: string, step: string, e: unknown): void {
  try {
    const err = new UploadFailure(uploadLine(queue, step, e));
    err.stack = ''; // the stack says nothing here and the line already names the place
    reportError(err, 'upload');
  } catch {
    /* the logger never throws */
  }
}

/** A live session, refreshed when there is none or it ran out (a refresh that fails: null, the queue waits). */
export async function freshSession(): Promise<{ id: string } | null> {
  const sb = supabase();
  if (!sb) return null;
  const { data } = await withTimeout(sb.auth.getSession(), UPLOAD_TIMEOUT_MS, 'getSession');
  const s = data.session;
  const exp = s?.expires_at ? s.expires_at * 1000 : Infinity;
  if (s && exp > Date.now() + 10_000) return { id: s.user.id };
  return refreshNow();
}
/** Refresh the session now (after a 401, or when getSession has none). */
export async function refreshNow(): Promise<{ id: string } | null> {
  const sb = supabase();
  if (!sb) return null;
  const r = await withTimeout(sb.auth.refreshSession(), UPLOAD_TIMEOUT_MS, 'refreshSession').catch(() => null);
  const s = r?.data?.session;
  return s ? { id: s.user.id } : null;
}
