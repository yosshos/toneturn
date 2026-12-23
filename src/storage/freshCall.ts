// AUDIT-BY-EAR G1 / G3 (owner principles: no memorisable items; never lose progress): every by-ear take hears a newly
// generated call — the item (its id: family, kind, key, option) stays, only the call generated under it changes. The
// call's salt is kept here from the moment the take is put on the screen until the take ends, so a reload (or Back and
// in again) inside a take replays the SAME call; the take's end consumes it and the next take draws a new one. The
// hearings before the take ("Hear again", "Slower") are counted on the same record, so a reload never loses them either.
// Device-local, one record per item, dropped after FRESH_TTL_MS (a call left unplayed that long is no longer "this take").
import type { Drill, DrillSpec } from '../engine/drills/types';

const KEY = 'toneturn.freshCall.v1';
/** A pending call older than this is dropped (a new practice session: owner 2026-12-09, cold = ≥ 2 h later). */
export const FRESH_TTL_MS = 2 * 60 * 60 * 1000;
/** At most this many pending calls are kept (the oldest go first). */
const MAX_PENDING = 40;

/** The families whose generator takes the salt (generate.ts genKeysEar / genKeysProgEar, phraseDrills.ts phraseOf; B5:
 *  improv/stageGen.ts — unseen charts, calls, motifs and quick-study bars, the chart / card / feel / scale rotation). */
// SPEC-REHARM v2 §9: k-rbr — a rule take's tune and slots are fresh per take (the stage and the pinned tune ride the salt too)
export const FRESH_FAMILIES: ReadonlySet<string> = new Set([...['k-ear', 'k-phrase', 'k-read', 'k-istage'], 'k-rbr']);
/** B3b (SPEC-SIGHT-READING-LADDER §1.3): the reading kinds of other families whose generator takes the salt too — the
 *  rule-based passages of `control` (reading) and `k-first` (treble / bass clef reading); their written pieces are not. */
export const FRESH_KINDS: ReadonlySet<string> = new Set(['control|reading', 'k-first|kf-read']);
/** Is this an item served with fresh content per take (a by-ear call, a reading passage)? Hear-and-continue items replay
 *  known material: not salted. */
export const isFreshCall = (s: Pick<DrillSpec, 'family' | 'ear'> & { kind?: string }): boolean => (FRESH_FAMILIES.has(String(s.family)) || FRESH_KINDS.has(`${s.family}|${s.kind ?? ''}`)) && !s.ear;

/**
 * Does the item's next take show other music? Most fresh items do (another passage, another call); an improvisation stage over one
 * fixed chart does not: the same chart comes again, and the line after the take said "Another passage" (2026-12-23). Eight draws
 * of the item, the salt aside, are compared, up to the first that differs.
 */
export function drawsAnew(d: Drill, regen: (s: DrillSpec) => Drill): boolean {
  if (!isFreshCall(d.spec)) return false;
  try {
    const draw = (k: number) => JSON.stringify({ ...withFreshCall(d, `${d.spec.salt ?? ''}.draw${k}`, regen, true), spec: null });
    const first = draw(0);
    return [1, 2, 3, 4, 5, 6, 7].some((k) => draw(k) !== first);
  } catch {
    return true;
  }
}

export interface PendingCall {
  salt: string;
  /** When the call was first put on the screen (ms). */
  at: number;
  /** "Hear again" / "Slower" presses before the take. */
  replays: number;
}
type Store = Record<string, PendingCall>;

const ls = (): Storage | null => {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
};
function read(now: number): Store {
  try {
    const raw = JSON.parse(ls()?.getItem(KEY) ?? '{}') as Store;
    const out: Store = {};
    for (const [id, v] of Object.entries(raw && typeof raw === 'object' ? raw : {}))
      if (v && typeof v.salt === 'string' && typeof v.at === 'number' && now - v.at < FRESH_TTL_MS && v.at <= now + 60_000) out[id] = { salt: v.salt, at: v.at, replays: Math.max(0, Math.floor(v.replays) || 0) };
    return out;
  } catch {
    return {};
  }
}
function write(s: Store): void {
  try {
    const keep = Object.entries(s).sort((a, b) => b[1].at - a[1].at).slice(0, MAX_PENDING);
    ls()?.setItem(KEY, JSON.stringify(Object.fromEntries(keep)));
  } catch {
    /* storage full / private mode: the call is still fresh, only a reload would draw another */
  }
}

/** A new salt: the session id and the take counter (unique per take), plus a little randomness across devices. */
export const newSalt = (session: string, take: number): string => `${session}.${take}.${Math.floor(Math.random() * 36 ** 3).toString(36)}`;

/**
 * The salt of the item's current call: the pending one (the take not yet played — a reload replays it), else a new one,
 * kept until the take ends (consumeFreshCall).
 */
export function freshSaltFor(itemId: string, make: () => string, now = Date.now(), keep?: (salt: string) => boolean): string {
  const s = read(now);
  const p = s[itemId];
  // owner 2026-12-22: a reading passage once shown is never shown again — `keep` says whether the pending salt is still this
  // showing's (the same screen); a salt of an earlier showing (Back and in, a reload) is replaced by a new one
  if (p && (!keep || keep(p.salt))) return p.salt;
  const salt = make();
  s[itemId] = { salt, at: now, replays: 0 };
  write(s);
  return salt;
}

/** The pending call of an item (null when none). */
export const pendingCall = (itemId: string, now = Date.now()): PendingCall | null => read(now)[itemId] ?? null;

/** A "Hear again" / "Slower" before the take: counted on the item's pending call (nothing pending: not a fresh item). */
export function noteReplay(itemId: string, now = Date.now()): void {
  const s = read(now);
  if (!s[itemId]) return;
  s[itemId] = { ...s[itemId], replays: s[itemId].replays + 1 };
  write(s);
}

/**
 * The take ended: its call is used up (the next take draws a new one). Returns the take's hearings — the call inside
 * the take plus the replays before it — and the salt; null when the item had no pending call.
 */
export function consumeFreshCall(itemId: string, now = Date.now()): { salt: string; hearings: number } | null {
  const s = read(now);
  const p = s[itemId];
  if (!p) return null;
  delete s[itemId];
  write(s);
  return { salt: p.salt, hearings: 1 + p.replays };
}

/**
 * The drill with this take's fresh call: regenerated with the salt (`regen` = generate). What the host changed on the
 * served drill (the coach's thinned click, a tempo, a page flag: any top-level field that differs from the item's plain
 * generation) is carried over; the call's own fields come from the salted generation. Not a fresh by-ear item, or
 * already salted: the drill as it is — unless `resalt` (owner 2026-12-22: a promotion round's reading take, salted by
 * the day, gets a new passage per showing; its salt then extends the round's, so the round's tier still reads from it).
 */
export function withFreshCall(d: Drill, salt: string, regen: (s: DrillSpec) => Drill, resalt = false): Drill {
  if (!d || !isFreshCall(d.spec) || (d.spec.salt && !resalt)) return d;
  try {
    // the item as generated under its own spec (unsalted, or the round's salt): what differs from it the host changed
    const plain = regen(d.spec) as unknown as Record<string, unknown>;
    const fresh = regen({ ...d.spec, salt });
    if (fresh.itemId !== d.itemId) return d;
    const out = { ...fresh } as unknown as Record<string, unknown>;
    const src = d as unknown as Record<string, unknown>;
    for (const k of Object.keys(src)) if (k !== 'spec' && JSON.stringify(src[k]) !== JSON.stringify(plain[k])) out[k] = src[k];
    return { ...(out as unknown as Drill), spec: { ...d.spec, salt } };
  } catch {
    return d;
  }
}
