// The challenge memory in the learner-rate book (SPEC-PRACTICE-LOOP P3 §3.6.4 / §3.6.7): β per course area, the episode
// log and the across-module gap live in challenge.ts's chalMem while the app runs; they are kept in the synced
// learner-rate book (Settings.learnerRates, never-lose-progress) under one reserved record, RATE_CHAL — no new table.
//
// Two devices join safely (mergeChalBook): the log is the union of both (one entry per episode: its end, module and
// material), newest CHAL_LOG_MAX kept; β per area is one copy's β plus the steps of the episodes only the other copy has
// (every episode moves β by CHAL_BETA_STEP·(y − p_c), both read from the log entry), clamped as chalClose clamps; the gap
// per material is the later of the two. Joining a copy with itself, or a copy that adds nothing, changes nothing.

import { CHAL_BETA_MAX, CHAL_BETA_STEP, CHAL_LOG_MAX, type ChalMemory, type OwnLogEntry } from '../challenge';
import type { RateBook, RateRecord } from './learnerRate';

/** The book's challenge record (never an area: no events, so no estimate and no pace reads it). */
export const RATE_CHAL = '~chal';
/** The stored part of the memory (the rev is the device's own). */
export type ChalStored = Pick<ChalMemory, 'beta' | 'gap' | 'log'> & Partial<Pick<ChalMemory, 'own'>>;
type ChalRecord = RateRecord & { chal?: ChalStored };

const entryKey = (e: { at: number; mod: string; mat: string }) => `${e.at}|${e.mod}|${e.mat}`;
/** §3.7 the own-tempo log of two copies: their union (one entry per take), newest CHAL_LOG_MAX kept. */
function mergeOwn(a: OwnLogEntry[] | undefined, b: OwnLogEntry[] | undefined): OwnLogEntry[] | undefined {
  if (!a?.length || !b?.length) return a?.length ? a : b;
  const seen = new Set(a.map(entryKey));
  return [...a, ...b.filter((e) => !seen.has(entryKey(e)))].sort((x, y) => x.at - y.at).slice(-CHAL_LOG_MAX);
}
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** The memory kept in the book (null when there is none). */
export function chalOfBook(book: RateBook | undefined): ChalStored | null {
  return (book?.[RATE_CHAL] as ChalRecord | undefined)?.chal ?? null;
}
/** The book with the memory written in (the same book when nothing changed). */
export function bookWithChal(book: RateBook | undefined, mem: ChalStored): RateBook {
  const cur = chalOfBook(book);
  const next: ChalStored = { beta: { ...mem.beta }, gap: { ...mem.gap }, log: mem.log.slice(-CHAL_LOG_MAX), ...(mem.own?.length ? { own: mem.own.slice(-CHAL_LOG_MAX) } : {}) };
  if (cur && JSON.stringify(cur) === JSON.stringify(next)) return book!;
  const rec: ChalRecord = { area: RATE_CHAL, events: [], applied: 1, appliedDay: '', chal: next };
  return { ...(book ?? {}), [RATE_CHAL]: rec };
}
/** Two copies of the memory joined (see the header). */
export function mergeChalStored(a: ChalStored | null, b: ChalStored | null): ChalStored | null {
  if (!a || !b) return a ?? b;
  const inA = new Set(a.log.map(entryKey));
  const inB = new Set(b.log.map(entryKey));
  const onlyB = b.log.filter((e) => !inA.has(entryKey(e)));
  const onlyA = a.log.filter((e) => !inB.has(entryKey(e)));
  // (the copy with more episodes is the base: fewer steps replayed onto it)
  const [base, extra] = onlyB.length <= onlyA.length ? [a, onlyB] : [b, onlyA];
  const beta: ChalStored['beta'] = {};
  // (the base's own β; an area only the other copy has is rebuilt from its episodes below)
  for (const [k, v] of Object.entries(base.beta)) beta[k] = { ...v };
  for (const e of [...extra].sort((x, y) => x.at - y.at)) {
    const cur = beta[e.area] ?? { b: 0, n: 0 };
    beta[e.area] = { b: clamp(cur.b + CHAL_BETA_STEP * (e.y - e.pc), -CHAL_BETA_MAX, CHAL_BETA_MAX), n: cur.n + 1 };
  }
  const gap: ChalStored['gap'] = { ...a.gap };
  for (const [k, g] of Object.entries(b.gap)) if (!gap[k] || g.at > gap[k].at) gap[k] = g;
  const log = [...base.log, ...extra].sort((x, y) => x.at - y.at).slice(-CHAL_LOG_MAX);
  const own = mergeOwn(a.own, b.own);
  return { beta, gap, log, ...(own?.length ? { own } : {}) };
}
/** Two books' challenge records joined (mergeRateBooks calls it for RATE_CHAL). */
export function mergeChalRecords(a: RateRecord | undefined, b: RateRecord | undefined): RateRecord | undefined {
  if (!a || !b) return a ?? b;
  const m = mergeChalStored((a as ChalRecord).chal ?? null, (b as ChalRecord).chal ?? null);
  return { area: RATE_CHAL, events: [], applied: 1, appliedDay: '', ...(m ? { chal: m } : {}) } as ChalRecord;
}
