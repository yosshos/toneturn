// Improvisation evidence from the studio (docs/SPEC-SKILLS-FIX.md §3, stage 3; SPEC-AREA-MEASURE §3.5; SM §4.6).
// Pure.
//
//   • A BLOCK TAKE is a studio take over an improvisation chart (charts.ts IMPROV_LEVELS, in its key or a transposed
//     one) in the rotation, Harris way, phrasing, trade, rules or check mode, with the level's rule cards checked, played
//     on the course's instrument input (MIDI on keys), ≥ 8 notes over ≥ 1 chorus (trade: all 3 rounds). Standards,
//     My charts, Vary and Use it stay XP and rating only.
//   • Each block take appends one entry to `improvLog` (`ax:<course>:log:improv`). Its verdict: clean = every rule card
//     kept and the studio score ≥ the block tier's bar (0.60 T1–T3, 0.65 T4–T5, 0.70 T6–T8).
//   • COUNTED: the first take of a level in a key never played at that level (fresh), whose line is new (similarity
//     < 0.8 against every earlier counted take of the level). A repeated line is practice, whatever the key.
//   • The counted takes of a block tier feed the one fresh pass test (measure/readingPass.ts, P(p ≥ 0.6) ≥ 0.95 over
//     ≥ 8 attempts in ≥ 3 sessions); a pass writes the sticky record `blk:<course>:<T>` (fresh, transfer). It enters
//     the improvisation area's pass list beside the stage passes and counts XFER_WEIGHT in the breadth rule, exactly
//     like the other transfer records: never alone a tier, never alone a rank (axisRank.ts tierTest).
//   • The improvisation ROUND (kind unseen-blocks, from Level 2 on a block route): 3 block takes on level charts in the
//     level's HELD-OUT keys (3 per level, never served by practice). Only an announced round counts (owner Q2): a try
//     is a round record (promotion.ts, the one record every round kind keeps: `roundStatus`, `closedRecords`,
//     `recordTries`, `mergeRoundRecords`); nothing is read from the practice log. Pass: the one `roundPasses` — ≥ 2 of 3
//     clean and none `not`, a failed card being the take's `not` (`blockVerdict`).
//
// No pass rule changes here: the drill pass, the breadth rule and the round's retry wait are the frozen ones.

import { IMPROV_LEVELS, parseChart, transposeChart, type ImprovLevel } from './charts';
import { cardKept, checkRules, type PlayedNote } from './ruleCards';
import { readingPassIndex, type Attempt } from './measure/readingPass';
import { sessionIndex, sessionsOf, type Session } from './measure/sessionsAdapter';
import type { AxisPass } from './axisRank';
import type { CourseId } from './courses';
import { keyboardPiecesIn } from './registry';
import { roundPasses, roundRid, ROUND_CLEAN, ROUND_TAKES, type RoundRecord } from './promotion';
import type { Verdict } from './drills/types';
import type { KeyFault } from './verdict/keyNotes';

// ---------------------------------------------------------------------------------------------------- block tiers

/** SM §4.6 the block tier of each improvisation chart (charts.ts n): since SPEC-IMPROV-FOLD Q7 (owner 2026-12-20) the
 *  chart's place on the one ladder (`IMPROV_LEVELS[].level`, Level 0–8), the same numbers the table held (14 is a tempo
 *  sub-band of 13: one tier; T7 is empty, grouped upward: a round at T7 takes T8 charts). */
export const BLOCK_TIER: Readonly<Record<number, number>> = Object.fromEntries(IMPROV_LEVELS.map((l) => [l.n, l.level]));
export const blockTierOf = (n: number): number | null => BLOCK_TIER[n] ?? null;
export const levelOf = (n: number): ImprovLevel | undefined => IMPROV_LEVELS.find((l) => l.n === n);

/** The Barry Harris way's tiers (harrisTrack.ts H-1…H-5) whose chart IS an improvisation level's chart (same changes in
 *  C, so the level's rule cards read the take): H-2 = level 4 (ii–V–I), H-4 = level 5 (minor ii–V–i). H-1 (a G7 vamp,
 *  eighth-note lines against level 1's quarter-note card), H-3 (its own 8 bars) and H-5 (a standard) are no block. */
export const HARRIS_BLOCK_LEVEL: Readonly<Record<number, number | null>> = { 1: null, 2: 4, 3: null, 4: 5, 5: null };

/** The bar a clean block take's score must reach (SPEC-SKILLS-FIX §3.1 rule 2). */
export const blockBar = (tier: number): number => (tier >= 6 ? 0.7 : tier >= 4 ? 0.65 : 0.6);
/** A take whose line is this similar to an earlier counted take of the level is the same line (AM §3.5). */
export const NOVELTY_MAX = 0.8;
/** §3.4 a spent held-out set falls back to any key not played at the level in this many days (AM §2.6). */
export const ROUND_FALLBACK_DAYS = 60;
/** §3.4 the round: 3 block takes, ≥ 2 clean, none with a failed card (the record round's size and rule, promotion.ts). */
export const BLOCK_ROUND_N = ROUND_TAKES;
export const BLOCK_ROUND_CLEAN = ROUND_CLEAN;
/** §3.1 rule 6: the improvisation round is unseen-blocks from this level, where the device has a block route. */
export const BLOCK_ROUND_FROM = 2;
/** `improvLog` keeps the newest this many entries (the counted ones live on in the sticky `blk:` records). */
export const IMPROV_LOG_MAX = 200;

// ---------------------------------------------------------------------------------------------------- keys

const DAY_MS = 86_400_000;

const fnv = (s: string): number => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
};
/** §3.4 the 3 held-out keys of a level (semitones above the chart as written): fixed by the level id, a major third
 *  apart (spread around the circle), never the chart's home key. Practice never serves them; rounds use only them. */
export function heldOutKeys(n: number): number[] {
  const L = levelOf(n);
  if (!L) return [];
  const b = 1 + (fnv(L.id) % 3);
  return [b, b + 4, b + 8];
}
/** The key practice plays a level in: the asked key, or the next one up when that key is held out for rounds. */
export function practiceKey(n: number, key: number): number {
  const k = ((key % 12) + 12) % 12;
  return heldOutKeys(n).includes(k) ? (k + 1) % 12 : k;
}
/** A level's first `bars` bars (the trade's four). */
export const chartHead = (text: string, bars: number): string =>
  text
    .split('|')
    .map((b) => b.trim())
    .filter(Boolean)
    .slice(0, bars)
    .join(' | ');
/** A level's chart in a key (semitones above the chart as written). */
export function chartInKey(n: number, key: number): string {
  const L = levelOf(n);
  if (!L) return '';
  const k = ((key % 12) + 12) % 12;
  return k ? transposeChart(L.text, k) : L.text;
}
/** The key of a chart text that is a level's chart (as written or transposed); null = another chart (an edited one). */
export function levelKeyOfText(n: number, text: string): number | null {
  const norm = (x: string) => x.replace(/\s+/g, ' ').trim();
  for (let k = 0; k < 12; k++) if (norm(chartInKey(n, k)) === norm(text)) return k;
  return null;
}
/** §3.1 rule 6: a device can play block takes that count (keys with MIDI; guitar, bass and voice rise from drills, Q4). */
export const blockRoute = (course: CourseId, midi: boolean): boolean => midi && keyboardPiecesIn(course);

// ---------------------------------------------------------------------------------------------------- the take

export type BlockMode = 'rotation' | 'harris' | 'phrasing' | 'trade' | 'rules' | 'check';
/** A studio take as the block writer reads it (beats from the chart's first beat). */
export interface BlockTakeIn {
  mode: BlockMode;
  course: CourseId;
  /** The improvisation level (charts.ts n) the chart is; null = a standard, a piece, My chart (never a block). */
  level: number | null;
  /** Semitones above the level's chart as written. */
  key: number;
  notes: readonly { beat: number; midi: number; dur?: number }[];
  bpm: number;
  /** Bars played (all choruses). */
  bars: number;
  /** Trade: the rounds played (3 = the whole trade). */
  rounds?: number;
  /** The studio's own score for the take (0..1). */
  score: number;
  /** Played on MIDI (false = the on-screen keys or a microphone). */
  midi: boolean;
  /** The round record this take belongs to (check mode only). */
  rid?: string;
  /** The chart actually played when it is a part of the level's (trade: its first 4 bars); absent = the level's chart in
   *  `key`. */
  chart?: string;
  /** The modes the sheet showed, heard or not (docs/SPEC-FOCUS-NOTES.md): with a fault the take is not clean. */
  modes?: Pick<KeyFault, 'faults'>;
}

/** The level's rule cards on the take (charts.ts `rules`, checked by improvRules.ts `checkRules`): every card kept? */
export function levelCards(t: Pick<BlockTakeIn, 'level' | 'key' | 'notes' | 'bpm' | 'bars' | 'chart'>): { checked: boolean; pass: boolean; failed: string[] } {
  const L = t.level === null ? undefined : levelOf(t.level);
  if (!L) return { checked: false, pass: false, failed: [] };
  const beatS = 60 / Math.max(1, t.bpm);
  const meter = L.style === 'waltz' ? 3 : 4;
  const played: PlayedNote[] = t.notes.map((n) => ({ start: n.beat * beatS, end: (n.beat + Math.max(0.1, n.dur ?? 0.25)) * beatS, midi: n.midi }));
  const r = checkRules(played, parseChart(t.chart ?? chartInKey(L.n, t.key), meter), meter, t.bpm, [L.rules.note, L.rules.interval, L.rules.rhythm], Math.max(1, t.bars));
  const failed = r.checks.filter((c) => c.total > 0 && !cardKept(String(c.rule), c)).map((c) => String(c.rule));
  return { checked: true, pass: r.checks.some((c) => c.total > 0) && failed.length === 0, failed };
}

/** §3.1 rule 1: the take is a block take. */
export function isBlockTake(t: BlockTakeIn): boolean {
  if (t.level === null || blockTierOf(t.level) === null) return false;
  if (!blockRoute(t.course, t.midi)) return false;
  if (t.notes.length < 8) return false;
  const L = levelOf(t.level)!;
  const chartBars = parseChart(L.text).bars;
  if (t.mode === 'trade') return (t.rounds ?? 0) >= 3;
  return t.bars >= Math.min(chartBars, 8);
}

// ---------------------------------------------------------------------------------------------------- the line

/** The line as (half-beat, scale degree above the take's key) tokens: the same line transposed is the same line. */
export function lineKeyOf(notes: readonly { beat: number; midi: number }[], key: number, homeTonic = 0): string {
  const tonic = (((homeTonic + key) % 12) + 12) % 12;
  return [...notes]
    .sort((a, b) => a.beat - b.beat)
    .slice(0, 128)
    .map((n) => `${Math.round(n.beat * 2)}:${(((Math.round(n.midi) - tonic) % 12) + 12) % 12}`)
    .join(',');
}
const tokens = (k: string): string[] => (k ? k.split(',') : []);
const shift = (ts: string[], d: number): string[] =>
  ts.map((x) => {
    const i = x.indexOf(':');
    return `${Number(x.slice(0, i)) + d}:${x.slice(i + 1)}`;
  });
function editDistance(a: readonly string[], b: readonly string[]): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
/** AM §3.5: 1 − edit distance / longer length, the whole line shifted by one beat allowed (best of −1, 0, +1 beat). */
export function lineSimilarity(a: string, b: string): number {
  const ta = tokens(a);
  const tb = tokens(b);
  const len = Math.max(ta.length, tb.length);
  if (!len) return 1;
  let best = 0;
  for (const d of [0, -2, 2]) best = Math.max(best, 1 - editDistance(ta, shift(tb, d)) / len);
  return best;
}

// ---------------------------------------------------------------------------------------------------- the log

/** One `improvLog` entry (SPEC-AREA-MEASURE §5: `{takeId, at, level, key, score, cardsPass, fresh, src, lineKey, rid?}`). */
export interface ImprovLogEntry {
  takeId: string;
  /** ms */
  at: number;
  level: number;
  key: number;
  tier: number;
  score: number;
  cardsPass: boolean;
  /** clean = cards kept and score ≥ the tier's bar. */
  clean: boolean;
  /** The first take of this level in this key. */
  fresh: boolean;
  /** The line differs from every earlier counted take of the level. */
  novel: boolean;
  src: BlockMode;
  lineKey: string;
  rid?: string;
}
/** A counted take: a first contact with a new line (re-takes count 0 until AM §1.2's freshness weight is built). */
export const counted = (e: ImprovLogEntry): boolean => e.fresh && e.novel;

/** The log entry for a block take against the log so far (null = not a block take: XP and rating only). */
export function blockEntry(t: BlockTakeIn, log: readonly ImprovLogEntry[], at: number): ImprovLogEntry | null {
  if (!isBlockTake(t)) return null;
  const n = t.level!;
  const tier = blockTierOf(n)!;
  const key = ((t.key % 12) + 12) % 12;
  const cards = levelCards(t);
  const lineKey = lineKeyOf(t.notes, key);
  const mine = log.filter((e) => e.level === n && e.at < at);
  const fresh = !mine.some((e) => e.key === key);
  const novel = !mine.filter(counted).some((e) => lineSimilarity(e.lineKey, lineKey) >= NOVELTY_MAX);
  const score = Math.max(0, Math.min(1, t.score));
  const cardsPass = cards.pass;
  return { takeId: `blk:${t.course}:${n}:${key}:${at.toString(36)}`, at, level: n, key, tier, score, cardsPass, clean: cardsPass && score >= blockBar(tier) - 1e-9 && !(t.modes?.faults && levelOf(n)?.rules?.note !== 'chord-tones'), fresh, novel, src: t.mode, lineKey, ...(t.rid ? { rid: t.rid } : {}) };
}

const okEntry = (x: unknown): x is ImprovLogEntry => {
  const e = x as ImprovLogEntry;
  return !!e && typeof e === 'object' && typeof e.takeId === 'string' && typeof e.at === 'number' && Number.isFinite(e.at) && typeof e.level === 'number' && typeof e.key === 'number' && typeof e.tier === 'number';
};
/** The log's merge: union by `takeId`, newest IMPROV_LOG_MAX, oldest first. */
export function mergeImprovLog(a: readonly unknown[] = [], b: readonly unknown[] = []): ImprovLogEntry[] {
  const m = new Map<string, ImprovLogEntry>();
  for (const e of [...a, ...b]) if (okEntry(e) && !m.has(e.takeId)) m.set(e.takeId, e);
  return [...m.values()].sort((x, y) => x.at - y.at || (x.takeId < y.takeId ? -1 : 1)).slice(-IMPROV_LOG_MAX);
}

/** The sessions of the studio's block takes (with any other take times the caller adds: one session rule, D0). */
export const blockSessions = (log: readonly ImprovLogEntry[], more: readonly number[] = []): Session[] => sessionsOf([...log.map((e) => ({ at: e.at })), ...more.map((at) => ({ at }))]);

/** §3.1 rule 4: per block tier, the fresh pass test over the counted takes; each pass is the sticky `blk:` record. */
export function blockPasses(course: CourseId, log: readonly ImprovLogEntry[]): AxisPass[] {
  const sess = blockSessions(log);
  const byTier = new Map<number, ImprovLogEntry[]>();
  for (const e of log) if (counted(e)) (byTier.get(e.tier) ?? byTier.set(e.tier, []).get(e.tier)!).push(e);
  const out: AxisPass[] = [];
  for (const [T, es] of [...byTier].sort((x, y) => x[0] - y[0])) {
    const xs = [...es].sort((x, y) => x.at - y.at);
    const attempts: Attempt[] = xs.map((e) => ({ day: sessionIndex(sess, e.at), clean: e.clean }));
    const i = readingPassIndex(attempts);
    if (i >= 0) out.push({ exerciseId: `blk:${course}:${T}`, tier: T, key: null, at: xs[i].at, fresh: true, transfer: true });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------- the studio's level

/**
 * The improvisation level the studio works at today (owner Q2, 2026-12-13: the measure, never `improvBest`): the chart at
 * the learner's next level, so the studio's block takes build evidence for it; where that level has no chart, the nearest
 * one BELOW it, never above (owner 2026-12-21). The level is the Lines sub-area's own (owner 2026-12-20,
 * area-level-min-rule: a strong sub-area is not held to its area's minimum; courseProgress studioSubLevel). At the top
 * (next level past 8): the last level.
 */
export function studioLevelOf(level: number | null): number {
  const want = (level ?? 0) + 1;
  if (want > 8) return IMPROV_LEVELS[IMPROV_LEVELS.length - 1].n;
  const ok = IMPROV_LEVELS.filter((l) => (blockTierOf(l.n) ?? 99) <= want).sort((a, b) => (blockTierOf(b.n)! - blockTierOf(a.n)!) || a.n - b.n);
  return ok[0]?.n ?? IMPROV_LEVELS[0].n;
}
/** SM §4.6 current form of a level: the median score of its last ≤ 10 block takes in 30 days (undefined = none). */
export function levelForm(log: readonly ImprovLogEntry[], n: number, now: number): number | undefined {
  const xs = log.filter((e) => e.level === n && now - e.at <= 30 * DAY_MS).slice(-10).map((e) => e.score).sort((a, b) => a - b);
  if (!xs.length) return undefined;
  const m = xs.length >> 1;
  return xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
}

// ---------------------------------------------------------------------------------------------------- the plan

/**
 * SPEC-SKILLS-FIX §3.2: the improvisation segment of the daily plan. Under 6 minutes: improvisation cells only, except
 * every 3rd session (2 sessions since the last studio part) the studio alone, given 4 minutes. From 6 minutes: cells
 * max(2, round(0.4 m)) first, then the studio.
 */
export function improvSplit(m: number, studioSessions: number): { cells: number; studio: number } {
  if (m < 6) return studioSessions >= 2 && m >= 4 ? { cells: 0, studio: m } : { cells: m, studio: 0 };
  const cells = Math.max(2, Math.round(0.4 * m));
  return { cells, studio: m - cells };
}
/** The course sessions since the last studio part (m20: sessions, never days): the sessions of the take times after the
 *  newest studio block take; no studio take yet = every session counts. */
export function studioSessionsOf(log: readonly ImprovLogEntry[], takeTimes: readonly number[]): number {
  const last = log.reduce((m, e) => Math.max(m, e.at), -Infinity);
  return sessionsOf(takeTimes.filter((t) => t > last).map((at) => ({ at }))).length;
}

// ---------------------------------------------------------------------------------------------------- the round

export interface BlockItem {
  level: number;
  key: number;
  tier: number;
}
/** The item id a round take is stored under. */
export const blockItemId = (level: number): string => `lv:${level}`;

/**
 * §3.4 the round's 3 items: the level's OWN charts (tier t), never a chart above it (owner 2026-12-21) and never one from
 * below, which could not count: `recordTries` reads a record at its lowest take tier, so a lower chart would make the try
 * miss the level it was held for. Each item is in one of the chart's held-out keys not used by an earlier round; a spent
 * level falls back to a key not played at the level in ROUND_FALLBACK_DAYS. Distinct charts first, then a second key.
 * Fewer than 3 = not served. A level with no chart of its own (Levels 0, 2 and 6) has no block round at all: its round is
 * the cold-takes kind (promotion.ts `roundKindOf`, which asks `CHART_TIERS`), so a learner is never stuck on it.
 */
export function blockRoundItems(t: number, log: readonly ImprovLogEntry[], rounds: readonly RoundRecord[], now: number): BlockItem[] {
  const levels = IMPROV_LEVELS.map((l) => ({ n: l.n, tier: blockTierOf(l.n) })).filter((x): x is { n: number; tier: number } => x.tier === t);
  if (!levels.length) return [];
  const used = new Set(rounds.flatMap((r) => r.takes.map((x) => `${x.exerciseId}|${x.key}`)));
  const keysOf = (n: number): number[] => {
    const held = heldOutKeys(n).filter((k) => !used.has(`${blockItemId(n)}|${k}`));
    if (held.length) return held;
    const recent = new Set(log.filter((e) => e.level === n && now - e.at < ROUND_FALLBACK_DAYS * DAY_MS).map((e) => e.key));
    return Array.from({ length: 12 }, (_, k) => k).filter((k) => !recent.has(k) && !used.has(`${blockItemId(n)}|${k}`));
  };
  const order = [...levels].sort((a, b) => a.n - b.n);
  const out: BlockItem[] = [];
  const taken = new Set<string>();
  // pass 1: one item per chart; later passes: a second and third key of a chart when charts run out
  for (let pass = 0; pass < 3 && out.length < BLOCK_ROUND_N; pass++)
    for (const l of order) {
      if (out.length >= BLOCK_ROUND_N) break;
      const k = keysOf(l.n).find((x) => !taken.has(`${l.n}|${x}`));
      if (k === undefined || (pass === 0 && out.some((o) => o.level === l.n))) continue;
      taken.add(`${l.n}|${k}`);
      out.push({ level: l.n, key: k, tier: l.tier });
    }
  return out;
}

/** A take's verdict in the round: clean; almost (cards kept, score under the bar); not (a failed card). */
export const blockVerdict = (e: Pick<ImprovLogEntry, 'clean' | 'cardsPass'>): Verdict => (e.clean ? 'clean' : e.cardsPass ? 'almost' : 'not');

/** A new announced round record (opened when the check starts; the brief is the announcement). Its id is the one
 *  round id (`roundRid`). */
export function openBlockRound(course: CourseId, t: number, items: readonly BlockItem[], deviceId: string, now: number, retry = false): RoundRecord {
  return { id: roundRid(deviceId, course, 'improv', now), course, area: 'improv', t, kind: 'unseen-blocks', deviceId, startedAt: now, status: 'open', retry, takes: [], shown: true, items: items.map((x) => `${blockItemId(x.level)}@${x.key}`), v: 1 };
}
/** The record after one counted take (its status set by the one pass rule once the third take is in). */
export function addBlockRoundTake(r: RoundRecord, e: ImprovLogEntry): RoundRecord {
  const takes = [...r.takes.filter((x) => !(x.exerciseId === blockItemId(e.level) && x.key === e.key)), { exerciseId: blockItemId(e.level), key: e.key, verdict: blockVerdict(e), tier: e.tier, at: e.at }];
  const done = takes.length >= BLOCK_ROUND_N;
  return { ...r, takes, ...(done ? { status: roundPasses('unseen-blocks', takes) ? ('passed' as const) : ('failed' as const) } : {}) };
}
