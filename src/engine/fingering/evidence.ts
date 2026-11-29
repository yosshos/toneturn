// SPEC-FINGERING §2.3, §3.1 (F1b): the evidence store's rows. A v4 trace's crossing groups become one row per (cell,
// hand, group) for eligible takes only; the store keeps the last 60 rows or 28 days per group, whichever holds more, and
// never less than 21 days, independent of the 500-trace per-note log trim. Pure.

import type { TakeKind, TakeTrace } from '../drills/tendency';
import type { XsGroup } from './xs';

/** One eligible take's summary of one crossing group (≈ 40 B). */
export interface EvRow {
  at: string;
  /** Notes per second of the take (1000 / the trace's written interval). */
  nps: number;
  /** R_g (ms). */
  R: number;
  n: number;
  brk: 0 | 1;
  /** Up to 3 sites [pc, mean r]. */
  sites: [number, number][];
  maxAbs: number;
  sdl: number;
  verdict: 'clean' | 'almost' | 'not';
  to?: boolean;
  cd?: boolean;
  fs: string;
  /** The take's item id (a hold pools rows by its main item id, R22-1). */
  item: string;
}
/** Per cell, per hand + group key (e.g. 'Lud'), the rows oldest first. */
export type EvidenceStore = Record<string, Record<string, EvRow[]>>;

export const KEEP_ROWS = 60;
export const KEEP_DAYS = 28;
export const MIN_DAYS = 21;
const DAY = 86_400_000;

/** §3.1: the kinds whose straight takes are evidence. */
export const EVIDENCE_KINDS: readonly TakeKind[] = ['normal', 'retention', 'review', 'challenge', 'probe'];

/** §3.1: may this trace write evidence? v4 or later (v5 adds the diagnosis), MIDI, comparable piano, straight, full click, an evidence kind; clean or almost,
 *  or a failed take that failed on timing only (T2 reads those). Cold takes ARE written (T2 and the cold reference read
 *  them; T1 drops them). */
export function evidenceEligible(t: TakeTrace): boolean {
  if (t.v < 4 || t.src !== 'midi' || t.nc || t.other || t.swing) return false;
  if (t.vr) return false;
  if (t.click) return false;
  if (!EVIDENCE_KINDS.includes(t.kind)) return false;
  if (t.verdict === 'not' && !t.to) return false;
  return !!t.cell && !!t.fs && !!t.xs && t.ioi > 0;
}

/** The rows a trace writes: [cell, hand+group, row]. */
export function rowsOfTrace(t: TakeTrace): [string, string, EvRow][] {
  if (!evidenceEligible(t)) return [];
  const out: [string, string, EvRow][] = [];
  const nps = Math.round((1000 / t.ioi) * 100) / 100;
  for (const h of ['R', 'L'] as const) {
    const xh = t.xs?.[h];
    if (!xh) continue;
    for (const [g, v] of Object.entries(xh.g) as [string, XsGroup][]) {
      out.push([
        t.cell!,
        g,
        { at: t.at, nps, R: v[0], n: v[1], brk: v[2], sites: v[4], maxAbs: v[3], sdl: xh.sdl, verdict: t.verdict, ...(t.to ? { to: true } : {}), ...(t.cd ? { cd: true } : {}), fs: t.fs!, item: t.id },
      ]);
    }
  }
  return out;
}

/** §2.3 retention: rows within 28 days, or among the last 60, whichever holds more (so never less than 21 days). */
export function retain(rows: EvRow[], now: string): EvRow[] {
  const cut = Date.parse(now) - KEEP_DAYS * DAY;
  const from = Math.max(0, rows.length - KEEP_ROWS);
  return rows.filter((r, i) => i >= from || Date.parse(r.at) >= cut);
}

/** The store with one trace's rows added (and the touched groups trimmed). Pure. */
export function addTrace(store: EvidenceStore, t: TakeTrace): EvidenceStore {
  const rows = rowsOfTrace(t);
  if (!rows.length) return store;
  const next: EvidenceStore = { ...store };
  for (const [cell, g, row] of rows) {
    const c = { ...(next[cell] ?? {}) };
    c[g] = retain([...(c[g] ?? []), row], t.at);
    next[cell] = c;
  }
  return next;
}

/** The rows of a cell and group in the last `days` days before `now` (T1/T2 read 21 days). */
export function recentRows(store: EvidenceStore, cell: string, g: string, now: string, days = MIN_DAYS): EvRow[] {
  const cut = Date.parse(now) - days * DAY;
  return (store[cell]?.[g] ?? []).filter((r) => Date.parse(r.at) >= cut);
}
