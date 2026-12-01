// Self-hosted error logging (platform floor, 2026-12-01; no third-party tool). Global window error and
// unhandledrejection handlers plus the React error boundaries call reportError(); reports are scrubbed of personal
// data (supabase/functions/_shared/errScrub.ts), deduplicated, rate-limited, batched and sent to the toneturn-errlog
// edge function, which scrubs again and stores them for the admin view (Settings > Admin > Errors).
// Never sent: tokens, emails, notes, user ids, query strings, URL fragments. The device id is a random id made only
// for error reports, not linked to the account.

import { cleanReport, fingerprint, MAX_BATCH, type ErrKind, type ErrReport } from '../../supabase/functions/_shared/errScrub';
import { APP_VERSION } from '../version';

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Rate limits: per page session, per minute, and per device per day. */
export const RATE = { perMinute: 10, perSession: 40, perDay: 100, flushMs: 5000 } as const;

const DEVICE_KEY = 'tt.errlog.device';
const DAY_KEY = 'tt.errlog.day';

function lsGet(k: string): string | null {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function lsSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode: limits fall back to the session ones */
  }
}

/** A random id for error reports only (not the account, not the device owner). */
export function errDeviceId(): string {
  let id = lsGet(DEVICE_KEY);
  if (!id || !/^[a-z0-9-]{8,40}$/i.test(id)) {
    id = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `d-${Math.random().toString(36).slice(2, 14)}`;
    lsSet(DEVICE_KEY, id);
  }
  return id;
}

/**
 * The limiter: identical errors (same fingerprint) inside one batch are merged into one report with a count; new
 * reports are refused past the per-minute, per-session or per-day limit. Pure state, injectable clock (tests).
 */
export class ErrLimiter {
  private minute: number[] = [];
  private session = 0;
  constructor(
    private readonly limits: { perMinute: number; perSession: number; perDay: number } = RATE,
    private readonly day: { get: () => { day: string; n: number }; set: (v: { day: string; n: number }) => void } = memoryDay(),
  ) {}
  /** Whether one more new report may be queued at time `now` (ms). Counts it when it may. */
  take(now: number): boolean {
    this.minute = this.minute.filter((t) => now - t < 60_000);
    if (this.minute.length >= this.limits.perMinute || this.session >= this.limits.perSession) return false;
    const today = new Date(now).toISOString().slice(0, 10);
    const d = this.day.get();
    const n = d.day === today ? d.n : 0;
    if (n >= this.limits.perDay) return false;
    this.minute.push(now);
    this.session++;
    this.day.set({ day: today, n: n + 1 });
    return true;
  }
}
function memoryDay() {
  let v = { day: '', n: 0 };
  return { get: () => v, set: (x: { day: string; n: number }) => void (v = x) };
}
function storageDay() {
  const mem = memoryDay();
  return {
    get: () => {
      const raw = lsGet(DAY_KEY);
      if (!raw) return mem.get();
      try {
        const v = JSON.parse(raw) as { day: string; n: number };
        return typeof v?.day === 'string' && Number.isFinite(v.n) ? v : mem.get();
      } catch {
        return mem.get();
      }
    },
    set: (v: { day: string; n: number }) => {
      mem.set(v);
      lsSet(DAY_KEY, JSON.stringify(v));
    },
  };
}

/** Turns anything thrown into a message and a stack. */
export function describe(err: unknown): { message: string; stack: string } {
  if (err instanceof Error) return { message: `${err.name}: ${err.message}`, stack: err.stack ?? '' };
  if (typeof err === 'string') return { message: err, stack: '' };
  try {
    return { message: JSON.stringify(err)?.slice(0, 500) ?? String(err), stack: '' };
  } catch {
    return { message: String(err), stack: '' };
  }
}

type Send = (batch: ErrReport[]) => Promise<void> | void;

/** The queue: dedupes by fingerprint, limits, batches, and sends with `send`. Exported for the tests. */
export class ErrQueue {
  private queue: ErrReport[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  constructor(
    private readonly send: Send,
    private readonly limiter = new ErrLimiter(),
    private readonly flushMs: number = RATE.flushMs,
    private readonly ctx: () => { route: string; ua: string; device: string; version: string } = defaultCtx,
  ) {}
  push(kind: ErrKind, err: unknown, now = Date.now()): ErrReport | null {
    const { message, stack } = describe(err);
    const c = this.ctx();
    const report = cleanReport({ kind, message, stack, ...c, count: 1, at: new Date(now).toISOString() }, new Date(now));
    if (!report) return null;
    report.fp = fingerprint(report.message, report.stack);
    const same = this.queue.find((q) => q.fp === report.fp && q.kind === report.kind);
    if (same) {
      same.count = Math.min(1000, same.count + 1);
      return same;
    }
    if (!this.limiter.take(now)) return null;
    this.queue.push(report);
    if (this.queue.length >= MAX_BATCH) this.flush();
    else this.schedule();
    return report;
  }
  pending(): readonly ErrReport[] {
    return this.queue;
  }
  private schedule() {
    if (this.timer || this.flushMs <= 0) return;
    this.timer = setTimeout(() => this.flush(), this.flushMs);
  }
  flush() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.queue.length) return;
    const batch = this.queue.splice(0, MAX_BATCH);
    try {
      void Promise.resolve(this.send(batch)).catch(() => {});
    } catch {
      /* the logger never throws */
    }
    if (this.queue.length) this.schedule();
  }
}

function defaultCtx() {
  return {
    route: typeof location !== 'undefined' ? location.hash : '',
    ua: typeof navigator !== 'undefined' ? navigator.userAgent : '',
    device: errDeviceId(),
    version: APP_VERSION,
  };
}

/** POST to the edge function; keepalive so a batch sent on pagehide still leaves. No user token is sent. */
async function postBatch(batch: ErrReport[]) {
  if (!URL_ || !KEY) return;
  await fetch(`${URL_}/functions/v1/toneturn-errlog`, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json', apikey: KEY },
    body: JSON.stringify({ reports: batch }),
  }).catch(() => {});
}

let queue: ErrQueue | null = null;
const getQueue = () => (queue ??= new ErrQueue(postBatch, new ErrLimiter(RATE, storageDay())));

/** Reports one error (boundaries and code that catches an error it cannot handle). Never throws. */
export function reportError(err: unknown, kind: ErrKind = 'manual') {
  try {
    if (!import.meta.env.PROD || !URL_ || !KEY) {
      if (import.meta.env.DEV) console.warn('[errlog]', kind, err);
      return;
    }
    getQueue().push(kind, err);
  } catch {
    /* never throw from the logger */
  }
}

let installed = false;
/** The global handlers: uncaught errors and unhandled promise rejections. Production builds with a server only. */
export function installErrorLog() {
  if (installed || typeof window === 'undefined') return;
  installed = true;
  window.addEventListener('error', (e) => {
    // resource load failures (img/script tags) have no error object and no message worth keeping
    if (!e.error && !e.message) return;
    // cross-origin scripts report only "Script error." with nothing else
    if (e.message === 'Script error.' && !e.error) return;
    reportError(e.error ?? e.message, 'error');
  });
  window.addEventListener('unhandledrejection', (e) => reportError(e.reason, 'rejection'));
  window.addEventListener('pagehide', () => queue?.flush());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') queue?.flush();
  });
}
