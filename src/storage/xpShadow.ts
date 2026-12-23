// SPEC-XP §1.8 / §9 (owner Q6): the ONE take writer of the new XP, in shadow. Every module hands each real take here
// (bookTake); it keeps the new formula's result beside the old XP — never shown while the switch is off, never booked to
// a league — in a device log the 2027-01-08 review reads, and stamps it on the take's server detail row as `d.xp2`
// (toneturn_take_details, jsonb: no schema change). The repeat counter and the rate-ceiling clock live here too. Once
// the switch (xp.ts XP_V2_FROM) is on, the callers book `bookTake(...).xp` as the take's XP instead of the old number.

import { STOPPED, type TakeDetail } from '../engine/takeDetail';
import { takeBand, type Band } from '../engine/stretch';
import { bumpRepeat, mergeRepeat, RATE_WINDOW_S, repeatOf, takeXp, type RepeatCounts, type XpResult, type XpTake } from '../engine/xp';

const KEY = 'tt.xp2';
/** Takes kept in the log (newest last). */
export const XP2_KEEP = 400;
/** Days of totals kept. */
export const XP2_DAYS = 60;
/** A detail row waits this long for its take's booking (drill details are emitted just before the take is booked). */
export const XP2_HOLD_MS = 2500;

/** One booked take in the log (no ids beyond the module's own repeat key). */
export interface Xp2Take {
  at: string;
  /** The module (drill, piece, encore, song, set, game, voice, improv, test). */
  m: string;
  key: string;
  xp: number;
  T: number;
  D: number;
  R: number;
  n: number;
  band: string;
  /** The old XP the same take booked (for the side-by-side review). */
  old?: number;
  gated?: true;
  cut?: true;
}
export interface Xp2State {
  counts?: RepeatCounts;
  /** The end of the last booked take (ms), for the rate ceiling. */
  lastEnd?: number;
  /** Per local day: new XP, old XP, takes. */
  days: Record<string, { xp: number; old: number; takes: number }>;
  takes: Xp2Take[];
  /** Per passage repeat key: the clean best and the last clean tempo (the band's tempo rules for modules without an item). */
  tempo?: Record<string, { best: number; last: number }>;
}
const empty = (): Xp2State => ({ days: {}, takes: [] });

function store(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}
export function loadXp2(): Xp2State {
  try {
    const raw = store()?.getItem(KEY);
    const v = raw ? (JSON.parse(raw) as Partial<Xp2State>) : null;
    return v && typeof v === 'object' ? { ...empty(), ...v, days: v.days ?? {}, takes: Array.isArray(v.takes) ? v.takes : [] } : empty();
  } catch {
    return empty();
  }
}
function saveXp2(s: Xp2State): void {
  try {
    const days = Object.keys(s.days).sort().slice(-XP2_DAYS);
    store()?.setItem(KEY, JSON.stringify({ ...s, days: Object.fromEntries(days.map((d) => [d, s.days[d]])), takes: s.takes.slice(-XP2_KEEP) }));
  } catch {
    /* private mode: the shadow is a measurement, never in the way of a take */
  }
}
/** Tests: forget the shadow. */
export function resetXp2(): void {
  try {
    store()?.removeItem(KEY);
  } catch {
    /* nothing kept */
  }
  held.clear();
  stamps.clear();
}

/** Another device's counter (synced): merged by the larger count per key (§1.5). */
export function mergeXp2Counts(other: RepeatCounts | undefined): void {
  const s = loadXp2();
  saveXp2({ ...s, counts: mergeRepeat(s.counts, other) });
}

const localDayOf = (t: number): string => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** What a module books: the take's facts, without the repeat place and the wall time (the writer owns both). */
export type BookTake = Omit<XpTake, 'nth' | 'wallMs'> & {
  /** The repeat key (xp.ts repeatKey). */
  key: string;
  /** The module, for the log. */
  module: string;
  /** The old XP this take booked (shadow review). */
  old?: number;
  /** The take's detail row id (TakeDetail.id) when the module emits one: the row gets `d.xp2`. */
  detailId?: string;
  /** When the take ended (ms; now by default). */
  at?: number;
};

/**
 * THE take writer (§1.8): the take's new XP by the one formula, its repeat place counted (real takes only), the rate
 * clock moved, the shadow log written and the detail row stamped. Returns the result (the take line reads it once the
 * switch is on). Never throws.
 */
export function bookTake(b: BookTake): XpResult {
  const at = b.at ?? Date.now();
  const s = loadXp2();
  const day = localDayOf(at);
  const probe = takeXp({ ...b, nth: 1 });
  if (!probe.real) return probe;
  const [counts, nth] = bumpRepeat(s.counts, day, b.key);
  const wallMs = s.lastEnd !== undefined && at > s.lastEnd ? Math.min(RATE_WINDOW_S * 1000, at - s.lastEnd) : undefined;
  const r = takeXp({ ...b, nth, wallMs });
  const tday = s.days[day] ?? { xp: 0, old: 0, takes: 0 };
  const rec: Xp2Take = { at: new Date(at).toISOString(), m: b.module, key: b.key.slice(0, 120), xp: r.xp, T: round2(r.T), D: r.D, R: r.R, n: nth, band: r.band, ...(b.old !== undefined ? { old: Math.round(b.old) } : {}), ...(r.gated ? { gated: true as const } : {}), ...(r.rateCut ? { cut: true as const } : {}) };
  saveXp2({ counts, lastEnd: at, days: { ...s.days, [day]: { xp: tday.xp + r.xp, old: tday.old + Math.max(0, Math.round(b.old ?? 0)), takes: tday.takes + 1 } }, takes: [...s.takes, rec] });
  if (b.detailId) stampDetail(b.detailId, rec, at);
  return r;
}
const round2 = (x: number) => Math.round(x * 100) / 100;

/** The repeat place the next real take on `key` would get today (the take line's preview; tests). */
export function nextRepeat(key: string, now = Date.now()): ReturnType<typeof repeatOf> {
  const s = loadXp2();
  const day = localDayOf(now);
  return repeatOf((s.counts?.day === day ? (s.counts.n[key] ?? 0) : 0) + 1);
}

/** Passages kept for the tempo band. */
export const XP2_PASSAGES = 300;
/**
 * The band of a take on a key with no item state (a piece passage, a My song section): takeBand's tempo rules — a new
 * clean best or a take at the last clean tempo is stretch, the untimed stage is work, under the working tempo comfort.
 * Counts the take's tempo for the next one.
 */
export function passageBand(key: string, tempo: number, clean: boolean, stage?: 'rubato' | 'slow' | 'tempo'): Band {
  const s = loadXp2();
  const t = s.tempo?.[key];
  const b = takeBand({ status: t ? 'learning' : 'new', clean, takeBpm: tempo, bestBpm: t?.best ?? 0, prevCleanBpm: t?.last ?? 0, ...(stage ? { stage } : {}) }).band;
  if (clean && tempo > 0) {
    const next = { ...(s.tempo ?? {}) };
    delete next[key];
    next[key] = { best: Math.max(t?.best ?? 0, tempo), last: tempo };
    const keys = Object.keys(next);
    for (const k of keys.slice(0, Math.max(0, keys.length - XP2_PASSAGES))) delete next[k];
    saveXp2({ ...s, tempo: next });
  }
  return b;
}

// ───────────────────────────── the detail rows' `d.xp2` ─────────────────────────────

type Xp2Stamp = Pick<Xp2Take, 'xp' | 'T' | 'D' | 'R' | 'n' | 'band'> & { gated?: true; cut?: true };
const held = new Map<string, { t: TakeDetail; timer: ReturnType<typeof setTimeout> | null; next: (t: TakeDetail) => void }>();
const stamps = new Map<string, { s: Xp2Stamp; at: number }>();
const stampOf = (r: Xp2Take): Xp2Stamp => ({ xp: r.xp, T: r.T, D: r.D, R: r.R, n: r.n, band: r.band, ...(r.gated ? { gated: true as const } : {}), ...(r.cut ? { cut: true as const } : {}) });
const withStamp = (t: TakeDetail, s: Xp2Stamp): TakeDetail => ({ ...t, d: { ...t.d, xp2: s } });

function stampDetail(id: string, r: Xp2Take, at: number): void {
  const h = held.get(id);
  if (h) {
    if (h.timer) clearTimeout(h.timer);
    held.delete(id);
    h.next(withStamp(h.t, stampOf(r)));
    return;
  }
  stamps.set(id, { s: stampOf(r), at });
  for (const [k, v] of stamps) if (at - v.at > XP2_HOLD_MS) stamps.delete(k);
}

/**
 * Wrap the app's detail sink: a row whose take was just booked gets `d.xp2`; a drill row (emitted just before its take
 * is booked) waits up to XP2_HOLD_MS for the booking, then goes on as it is. A row never waits on anything else.
 */
export function xp2DetailSink(next: (t: TakeDetail) => void): (t: TakeDetail) => void {
  return (t) => {
    // (a stopped take is no take of its item: never stamped with the next one's XP, never waiting for it)
    if (t.verdict === STOPPED) return next(t);
    const st = stamps.get(t.id);
    if (st && Date.now() - st.at <= XP2_HOLD_MS) {
      stamps.delete(t.id);
      next(withStamp(t, st.s));
      return;
    }
    if (t.k !== 'drill' || typeof setTimeout === 'undefined') {
      next(t);
      return;
    }
    const prev = held.get(t.id);
    if (prev) {
      if (prev.timer) clearTimeout(prev.timer);
      prev.next(prev.t);
    }
    const timer = setTimeout(() => {
      const h = held.get(t.id);
      if (h && h.t === t) {
        held.delete(t.id);
        next(t);
      }
    }, XP2_HOLD_MS);
    held.set(t.id, { t, timer, next });
  };
}
