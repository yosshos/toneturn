// "Report a problem" (closed beta, 2026-12-05; the owner reads the reports himself with the service role).
// A player writes one free-text line, may pick what they were doing, and may attach technical details. Everything that
// leaves the device is scrubbed of keys, tokens and emails (the error log's scrubber, errScrub.ts). Reports wait in a
// localStorage queue and are sent when the device is online and signed in (table toneturn_bug_reports, insert only;
// migration 20270109000000). Never sent: audio, keystrokes, tokens, emails.

import { scrub } from '../../supabase/functions/_shared/errScrub';
import { APP_VERSION } from '../version';

export const BUG_AREAS = ['exercise', 'today', 'path', 'sound', 'midi', 'other'] as const;
export type BugArea = (typeof BUG_AREAS)[number];

export const BUG_LIMITS = {
  /** the shortest report (characters, after trimming) */
  minText: 5,
  /** the longest report; the box stops there */
  maxText: 2000,
  /** reports a device may send a day (the server refuses past 20 a player) */
  perDay: 10,
  /** the most reports waiting in the queue */
  queueMax: 20,
  /** console lines kept and attached */
  consoleLines: 20,
  /** characters a console line keeps */
  consoleChars: 300,
} as const;

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Scrubs one text of keys, tokens, emails, ids and URL queries, and clips it. */
export function scrubText(v: unknown, max = 500): string {
  return clip(scrub(v).trim(), max);
}

/** Scrubs every string inside a value (objects, arrays); numbers, booleans and null pass. */
export function scrubDeep<T>(v: T): T {
  if (typeof v === 'string') return scrub(v) as T;
  if (Array.isArray(v)) return v.map((x) => scrubDeep(x)) as T;
  if (v && typeof v === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) out[k] = scrubDeep(x);
    return out as T;
  }
  return v;
}

// ---------------------------------------------------------------- the console ring buffer

export interface ConsoleLine {
  level: 'error' | 'warn';
  msg: string;
  /** ISO time */
  at: string;
}

/** The last N console errors and warnings, scrubbed when they are recorded (nothing raw is kept). */
export class ConsoleRing {
  private lines: ConsoleLine[] = [];
  constructor(private readonly cap: number = BUG_LIMITS.consoleLines) {}
  push(level: ConsoleLine['level'], args: readonly unknown[], now = Date.now()) {
    const text = args.map(argText).join(' ');
    const msg = scrubText(text, BUG_LIMITS.consoleChars);
    if (!msg) return;
    this.lines.push({ level, msg, at: new Date(now).toISOString() });
    if (this.lines.length > this.cap) this.lines.splice(0, this.lines.length - this.cap);
  }
  list(): ConsoleLine[] {
    return this.lines.slice();
  }
  clear() {
    this.lines = [];
  }
}

/** The most characters an object is turned into; bigger ones are named, not stringified (no work in a hot log path). */
export const ARG_BUDGET = 2000;
class TooBig extends Error {}

export function argText(a: unknown): string {
  if (typeof a === 'string') return a.length > ARG_BUDGET ? a.slice(0, ARG_BUDGET) : a;
  if (a instanceof Error) return `${a.name}: ${a.message}`.slice(0, ARG_BUDGET);
  if (a == null || (typeof a !== 'object' && typeof a !== 'function')) return String(a);
  if (typeof a === 'function') return '[function]';
  const o = a as { $$typeof?: unknown; nodeType?: unknown; nodeName?: unknown };
  if (o.$$typeof !== undefined) return '[React element]';
  if (typeof o.nodeType === 'number') return `[${String(o.nodeName ?? 'node').toLowerCase()}]`;
  let budget = ARG_BUDGET;
  try {
    const out = JSON.stringify(a, (k, v) => {
      budget -= k.length + (typeof v === 'string' ? v.length : 8);
      if (budget < 0) throw new TooBig();
      if (v && typeof v === 'object' && (v as { $$typeof?: unknown }).$$typeof !== undefined) return '[React element]';
      return v;
    });
    return (out ?? '').slice(0, 400);
  } catch (e) {
    return e instanceof TooBig ? `[${Array.isArray(a) ? 'array' : 'object'}, large]` : Object.prototype.toString.call(a);
  }
}

export const consoleRing = new ConsoleRing();

let captured = false;
/** Wraps console.error / console.warn (once) and records uncaught errors into the ring. Never changes what is logged. */
export function installConsoleCapture(c: Pick<Console, 'error' | 'warn'> = console, ring: ConsoleRing = consoleRing) {
  if (captured && c === console) return;
  if (c === console) captured = true;
  for (const level of ['error', 'warn'] as const) {
    const orig = c[level].bind(c);
    c[level] = (...args: unknown[]) => {
      try {
        ring.push(level, args);
      } catch {
        /* the capture never breaks logging */
      }
      orig(...args);
    };
  }
  if (c === console && typeof window !== 'undefined') {
    const safe = (f: () => void) => {
      try {
        f();
      } catch {
        /* the capture never throws inside an error handler */
      }
    };
    window.addEventListener('error', (e) => safe(() => ring.push('error', [e.error ?? e.message])));
    window.addEventListener('unhandledrejection', (e) => safe(() => ring.push('error', ['unhandled rejection:', (e as PromiseRejectionEvent).reason])));
  }
}

// ---------------------------------------------------------------- what the app is doing right now

export interface ReportContext {
  route: string;
  course: string | null;
  lang: string;
  /** the exercise on screen (a lesson id, a game route), if any */
  exercise: string | null;
  /** the item on screen (a question id), if any */
  item: string | null;
}
let ctx: ReportContext = { route: 'home', course: null, lang: 'en', exercise: null, item: null };
/** App and the exercise screens say where the player is (the report reads it when it opens). */
export function setReportContext(p: Partial<ReportContext>) {
  ctx = { ...ctx, ...p };
}
export const reportContext = (): ReportContext => ({ ...ctx });

export interface ReportProbe {
  /** a MIDI input is connected (null: the browser has no MIDI or access was never given) */
  midi: boolean | null;
  /** the sound engine's AudioContext state: running / suspended / closed / none */
  audio: string;
}
let probe: () => ReportProbe = () => ({ midi: null, audio: 'unknown' });
/** App registers how to read MIDI and audio (kept out of this module so the tests need no audio stack). */
export function setReportProbe(fn: () => ReportProbe) {
  probe = fn;
}

let evidenceSource: (() => unknown) | null = null;
/** App registers the stalled-take evidence (cloud/evidence.ts): it travels with the technical details the player ticks. */
export function setEvidenceSource(fn: (() => unknown) | null) {
  evidenceSource = fn;
}

export interface ReportDetails {
  version: string;
  course: string | null;
  route: string;
  exercise: string | null;
  item: string | null;
  device: { ua: string; screen: string; dpr: number; standalone: boolean; touch: boolean };
  online: boolean;
  midi: boolean | null;
  audio: string;
  lang: string;
  console: ConsoleLine[];
  /** A stalled take's evidence (cloud/evidence.ts): the piece state, speech and hold events, note events with their listeners. */
  evidence?: unknown;
}

/** The technical details as they will be sent (scrubbed). Every reading is guarded: a report never fails to open. */
export function collectDetails(c: ReportContext = reportContext(), p: ReportProbe = safeProbe(), lines: ConsoleLine[] = consoleRing.list()): ReportDetails {
  const nav = typeof navigator !== 'undefined' ? navigator : null;
  const win = typeof window !== 'undefined' ? window : null;
  const d: ReportDetails = {
    version: APP_VERSION,
    course: c.course,
    route: c.route,
    exercise: c.exercise,
    item: c.item,
    device: {
      ua: nav?.userAgent ?? '',
      screen: win ? `${win.innerWidth}x${win.innerHeight}` : '',
      dpr: win ? Math.round((win.devicePixelRatio || 1) * 100) / 100 : 1,
      standalone: !!win?.matchMedia?.('(display-mode: standalone)').matches,
      touch: (nav?.maxTouchPoints ?? 0) > 0,
    },
    online: nav ? nav.onLine !== false : true,
    midi: p.midi,
    audio: p.audio,
    lang: c.lang,
    console: lines.slice(-BUG_LIMITS.consoleLines),
  };
  // (the whole details row must stay under 16 KB on the server: the evidence is cut to ~9 KB, the console lines to 20 x 300)
  if (evidenceSource) {
    try {
      d.evidence = evidenceSource();
    } catch {
      /* the evidence never stops a report */
    }
  }
  const clean = scrubDeep(d);
  clean.device.ua = clip(clean.device.ua, 200);
  for (const k of ['route', 'exercise', 'item', 'course'] as const) if (typeof clean[k] === 'string') clean[k] = clip(clean[k] as string, 120);
  return clean;
}

function safeProbe(): ReportProbe {
  try {
    return probe();
  } catch {
    return { midi: null, audio: 'unknown' };
  }
}

// ---------------------------------------------------------------- the payload

export interface BugPayload {
  text: string;
  area: BugArea | null;
  details: ReportDetails | Record<string, never>;
  app_version: string;
}

/** Whether the box holds enough to send. */
export const textOk = (text: string) => text.trim().length >= BUG_LIMITS.minText;

/** The row as it goes to the server (null when the text is too short). The text is scrubbed too (no keys or emails). */
export function buildPayload(input: { text: string; area: BugArea | null; includeDetails: boolean }, details: ReportDetails | null = null): BugPayload | null {
  if (!textOk(input.text)) return null;
  const text = scrubText(input.text, BUG_LIMITS.maxText);
  if (text.length < BUG_LIMITS.minText) return null;
  return {
    text,
    area: input.area && (BUG_AREAS as readonly string[]).includes(input.area) ? input.area : null,
    details: input.includeDetails ? (details ?? collectDetails()) : {},
    app_version: APP_VERSION,
  };
}

// ---------------------------------------------------------------- the offline queue

export interface KV {
  get(k: string): string | null;
  set(k: string, v: string): void;
}
export const localKV: KV = {
  get: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* private mode: the report stays in memory for this page only */
    }
  },
};

export interface QueuedReport {
  id: string;
  /** ms when the player sent it */
  at: number;
  payload: BugPayload;
}

/**
 * 'ok' sent; 'retry' keep it for later (offline, signed out, network); 'drop' the server refused the row for good
 * (check / data errors); 'park' the server cannot take it now (table missing or no grant: 42xxx; the daily cap: P0001) —
 * moved aside to a parked list so it never blocks the reports behind it.
 */
export type SendResult = 'ok' | 'retry' | 'drop' | 'park';

const QUEUE_KEY = 'tt.bugreports.queue';
const DAY_KEY = 'tt.bugreports.day';
const PARK_KEY = 'tt.bugreports.parked';

/** Reports waiting to be sent, kept in storage across reloads; a daily cap on what the player may send. */
export class BugQueue {
  private mem: QueuedReport[] | null = null;
  private flushing: Promise<number> | null = null;
  constructor(private readonly kv: KV = localKV) {}

  pending(): QueuedReport[] {
    if (this.mem) return this.mem.slice();
    try {
      const v = JSON.parse(this.kv.get(QUEUE_KEY) ?? '[]') as QueuedReport[];
      this.mem = Array.isArray(v) ? v.filter((q) => q && typeof q.id === 'string' && q.payload && typeof q.payload.text === 'string') : [];
    } catch {
      this.mem = [];
    }
    return this.mem.slice();
  }
  private save(list: QueuedReport[]) {
    this.mem = list;
    this.kv.set(QUEUE_KEY, JSON.stringify(list));
  }

  /** Reports the server could not take (kept on the device, out of the queue's way). */
  parked(): QueuedReport[] {
    try {
      const v = JSON.parse(this.kv.get(PARK_KEY) ?? '[]') as QueuedReport[];
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }

  /** Reports sent (queued) today on this device. */
  usedToday(now = Date.now()): number {
    const today = new Date(now).toISOString().slice(0, 10);
    try {
      const v = JSON.parse(this.kv.get(DAY_KEY) ?? 'null') as { day: string; n: number } | null;
      return v && v.day === today && Number.isFinite(v.n) ? v.n : 0;
    } catch {
      return 0;
    }
  }
  canSubmit(now = Date.now()): boolean {
    return this.usedToday(now) < BUG_LIMITS.perDay && this.pending().length < BUG_LIMITS.queueMax;
  }

  /** Puts a report in the queue. 'limit' past 10 today, 'full' when 20 already wait. */
  enqueue(payload: BugPayload, now = Date.now()): QueuedReport | 'limit' | 'full' {
    const used = this.usedToday(now);
    if (used >= BUG_LIMITS.perDay) return 'limit';
    const list = this.pending();
    if (list.length >= BUG_LIMITS.queueMax) return 'full';
    const q: QueuedReport = { id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 8)}`, at: now, payload };
    this.save([...list, q]);
    this.kv.set(DAY_KEY, JSON.stringify({ day: new Date(now).toISOString().slice(0, 10), n: used + 1 }));
    return q;
  }

  /** Sends the waiting reports in order; stops at the first one that must wait. Returns how many were sent. One flush at a time. */
  flush(send: (p: BugPayload) => Promise<SendResult>, online = true): Promise<number> {
    if (!online) return Promise.resolve(0);
    if (this.flushing) return this.flushing;
    this.flushing = (async () => {
      let sent = 0;
      try {
        for (const q of this.pending()) {
          let r: SendResult;
          try {
            r = await send(q.payload);
          } catch {
            r = 'retry';
          }
          if (r === 'retry') break;
          if (r === 'park') this.kv.set(PARK_KEY, JSON.stringify([...this.parked(), q].slice(-BUG_LIMITS.queueMax)));
          this.save(this.pending().filter((x) => x.id !== q.id));
          if (r === 'ok') sent++;
        }
      } finally {
        this.flushing = null;
      }
      return sent;
    })();
    return this.flushing;
  }
}

export const bugQueue = new BugQueue();

// ---------------------------------------------------------------- the server

/** Inserts one report (no select: players cannot read the table back). */
export async function sendBugReport(p: BugPayload): Promise<SendResult> {
  const { supabase } = await import('./cloud');
  const sb = supabase();
  if (!sb) return 'retry';
  const { data } = await sb.auth.getSession();
  if (!data.session) return 'retry';
  const { error } = await sb.from('toneturn_bug_reports').insert({ text: p.text, area: p.area, details: p.details, app_version: p.app_version });
  if (!error) return 'ok';
  return sendResultOf(error.code);
}

/**
 * A server error → what the queue does: check / data errors (22xxx, 23xxx) drop the row; no table / no grant (42xxx)
 * and the server's daily cap (P0001) park it, so the rest still go; anything else (auth, network) retries later.
 */
export function sendResultOf(code: string | null | undefined): SendResult {
  const c = code ?? '';
  if (/^(22|23)/.test(c)) return 'drop';
  if (/^42/.test(c) || c === 'P0001') return 'park';
  return 'retry';
}

const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false;

/** Queues a report and tries to send it now. 'sent' / 'queued' (offline or signed out) / 'limit' / 'full' / 'short'. */
export async function submitBugReport(payload: BugPayload | null): Promise<'sent' | 'queued' | 'limit' | 'full' | 'short'> {
  if (!payload) return 'short';
  const q = bugQueue.enqueue(payload);
  if (q === 'limit' || q === 'full') return q;
  await bugQueue.flush(sendBugReport, isOnline());
  return bugQueue.pending().some((x) => x.id === q.id) ? 'queued' : 'sent';
}

let flushing = false;
/** Sends what waits when the device comes back online and when the player signs in (App calls it once). */
export function installBugReportFlush(onAuth?: (cb: () => void) => () => void) {
  if (flushing || typeof window === 'undefined') return;
  flushing = true;
  const go = () => {
    if (bugQueue.pending().length) void bugQueue.flush(sendBugReport, isOnline());
  };
  window.addEventListener('online', go);
  onAuth?.(go);
  setTimeout(go, 4000);
}
