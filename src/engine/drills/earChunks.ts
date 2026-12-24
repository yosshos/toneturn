// Long by-ear calls grow in chunks (owner 2026-12-20; docs/AUDIT-BY-EAR.md §7.4 "Mimic in pairs", §4.3 the mimic engine).
// A call longer than three notes is not heard whole the first time: the first takes play its first two or three notes, each
// clean take adds one or two, and only the whole call counts. One shared pure module for every by-ear take (the keys'
// phrases and melody echoes, the guitar's and bass's phrases: they are all a call in `listen` and the answer in `notes`).
//
//   • A chunk take is practice: it never counts toward the item's pass (Drills.tsx records it like a take over the hearings
//     allowance) — only the whole call is a measuring take.
//   • The chunk length is read from the item's own take log (`ck` the notes a take played, `ko` clean 1 / miss 0), so it
//     follows the item to every device and a reload keeps it. A clean chunk grows it by `chunkStep`; a miss shrinks it by one
//     (never below the first chunk, until three misses in a row: then the call gets shorter still, down to one note, and a
//     call too short for chunks is shortened too). A new practice session (≥ 2 h later) starts one step back.
//   • The call is regenerated every take (freshCall), so the chunk length is in notes, not tied to one call.
import type { Drill, ExpNote, ItemState } from './types';

/** Calls of this many notes or fewer are heard whole. */
export const WHOLE_FROM = 3;
/** A new practice session starts one step back (owner 2026-12-09: cold = a new session ≥ 2 h later). */
const SESSION_MS = 2 * 60 * 60 * 1000;

/** The first chunk of an n-note call: 2 notes for a short call, 3 for a longer one. */
export const chunkStart = (n: number): number => (n <= WHOLE_FROM ? n : n >= 6 ? 3 : 2);
/** What a clean chunk adds: one note, two on a call of eight or more. */
export const chunkStep = (n: number): number => (n >= 8 ? 2 : 1);

/** Misses in a row (whole calls and chunks) after which the call goes under its first chunk: something easier, not the same again. */
export const EASIER_AFTER = 3;

/** The by-ear kinds that are one call and one answer of a line (a melody echo or a phrase); the rest stay whole. */
const CHUNK_KINDS = new Set(['echo-melody', 'echo-tones']);
/** The classical melody-by-ear excerpts (content/earExcerpts.ts, kind `echo-ee-…`) grow in chunks like the other melody echoes. */
const isExcerptKind = (k: string): boolean => k.startsWith('echo-ee-');

type Grouped = { call: number[][]; ans: number[][] };
/**
 * The melody of the call in rounds (the call's single notes inside each listening window) and the answer's notes split by
 * the same counts; null when the drill is not one call and one answer of a line, or the two do not pair up 1:1.
 */
function rounds(d: Drill): Grouped | null {
  if (!d.listen || (!d.phrase && !(d.spec.family === 'k-ear' && (CHUNK_KINDS.has(d.spec.kind) || isExcerptKind(d.spec.kind))))) return null;
  const call: number[][] = [];
  for (const [a, b] of d.listen.windows) {
    const idx: number[] = [];
    d.listen.notes.forEach((n, i) => {
      if (n.midi.length === 1 && n.beat >= a - 1e-6 && n.beat < b - 1e-6) idx.push(i);
    });
    if (idx.length) call.push(idx.sort((x, y) => d.listen!.notes[x].beat - d.listen!.notes[y].beat));
  }
  if (!call.length) return null;
  const order = d.notes.map((_, i) => i).sort((x, y) => d.notes[x].beat - d.notes[y].beat || x - y);
  if (order.length !== call.reduce((s, g) => s + g.length, 0)) return null;
  const ans: number[][] = [];
  let at = 0;
  for (const g of call) {
    ans.push(order.slice(at, at + g.length));
    at += g.length;
  }
  return { call, ans };
}

/** The notes of the call a by-ear drill asks for (the longest round); null = not a chunkable call. */
export function callSize(d: Drill): number | null {
  const g = rounds(d);
  return g ? Math.max(...g.call.map((x) => x.length)) : null;
}

/**
 * The chunk length of the item's next take: from its last chunk take (a clean one adds `chunkStep`, a miss takes one
 * away), the first chunk when it has none, one step back after a new session. `n` = the new call's notes; a result of n or
 * more = the whole call.
 */
export function nextChunkLen(st: ItemState | undefined, n: number, now: number = Date.now()): number {
  const start = chunkStart(n);
  const heard = [...(st?.takeLog ?? [])].reverse().filter((x) => typeof x.ck === 'number');
  const last = heard[0];
  if (!last || typeof last.ck !== 'number') return start;
  const clean = heard.findIndex((x) => x.ko === 1);
  const misses = clean < 0 ? heard.length : clean;
  const at = Date.parse(last.at);
  const later = Number.isFinite(at) && now - at >= SESSION_MS;
  // (shorter than the first chunk already: it goes on from there; a new session begins at the first chunk again)
  const least = !later && (last.ck < start || misses >= EASIER_AFTER) ? 1 : start;
  let len = last.ko === 1 ? last.ck + chunkStep(n) : last.ck - 1;
  if (later) len -= chunkStep(n);
  return Math.max(least, Math.min(n, len));
}

/** The drill with its call and answer cut to the first `len` notes of every round (a chunk), marked `chunk`. */
export function withChunk(d: Drill, len: number): Drill {
  const g = rounds(d);
  if (!g) return d;
  const n = Math.max(...g.call.map((x) => x.length));
  const keep = Math.max(1, Math.min(n, Math.round(len)));
  // (a short call is whole, unless it was made easier)
  if (n <= WHOLE_FROM && keep >= n) return d;
  if (keep >= n) return { ...d, chunk: { len: n, of: n } };
  const dropCall = new Set(g.call.flatMap((x) => x.slice(keep)));
  const dropAns = new Set(g.ans.flatMap((x) => x.slice(keep)));
  const notes: ExpNote[] = d.notes.filter((_, i) => !dropAns.has(i));
  return {
    ...d,
    notes,
    listen: { ...d.listen!, notes: d.listen!.notes.filter((_, i) => !dropCall.has(i)) },
    chunk: { len: keep, of: n },
  };
}

/** The drill at the chunk the item is due (a long call: its first chunks; a short one or a whole call: as it is). */
export function chunkedFor(d: Drill, st: ItemState | undefined, now?: number): Drill {
  const n = callSize(d);
  if (n === null) return d;
  return withChunk(d, nextChunkLen(st, n, now));
}

/** A take of a shortened call: practice, never a measuring take (only the whole call counts). */
export const isChunkTake = (d: Pick<Drill, 'chunk'>): boolean => !!d.chunk && d.chunk.len < d.chunk.of;

type T2 = { en: string; he: string };
/** The caption under the ask: what is heard now and what comes next. Short (owner: short plain text). */
export function chunkLine(c: NonNullable<Drill['chunk']>): T2 {
  if (c.len >= c.of) return { en: `The whole call, ${c.of} notes. This one counts.`, he: `הקריאה כולה, ${c.of} צלילים. הטייק הזה נספר.` };
  const next = Math.min(c.of, c.len + chunkStep(c.of));
  return next >= c.of
    ? { en: `First ${c.len} of ${c.of} notes. If clean, the whole call is next.`, he: `${c.len} הצלילים הראשונים מתוך ${c.of}. אם נקי, הבא: הקריאה כולה.` }
    : { en: `First ${c.len} of ${c.of} notes. If clean, ${next} notes next.`, he: `${c.len} הצלילים הראשונים מתוך ${c.of}. אם נקי, הבא: ${next} צלילים.` };
}
