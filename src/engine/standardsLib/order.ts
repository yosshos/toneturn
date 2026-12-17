// The order of the records inside a level (SPEC-STANDARDS-LIBRARY v1.5 section 14.9): D_tune ascending, ties by form length, then id.
// The stored result is src/content/standards/difficultyOrder.ts (generated); this file computes it.

import { STANDARDS, isStudyForm } from './index';
import { harmDAt, tuneD } from './difficulty';
import { guardedExternalGrade, melodyDRef, referenceBpm, melodyLevelOf, tuneLevelOf } from './level';

export interface OrderRow { id: string; d: number }

/** The orderable records: tunes and forms with their own chart (not a study form, not a view of a parent). */
export const orderable = () => STANDARDS.filter((e) => !isStudyForm(e) && !('viewOf' in e && e.viewOf));

/** Records by level, each level sorted by D_tune ascending (rounded to 1 decimal). */
export function orderByLevel(): Record<number, OrderRow[]> {
  const out: Record<number, OrderRow[]> = {};
  const rows = orderable().map((e) => ({ id: e.id, level: e.level, d: Math.round(tuneD(e) * 10) / 10, bars: e.form.bars }));
  rows.sort((a, b) => a.level - b.level || a.d - b.d || a.bars - b.bars || a.id.localeCompare(b.id));
  for (const r of rows) (out[r.level] ??= []).push({ id: r.id, d: r.d });
  return out;
}

const rank = (xs: number[]) => {
  const idx = xs.map((x, i) => [x, i] as const).sort((a, b) => a[0] - b[0]);
  const r = new Array<number>(xs.length);
  for (let i = 0; i < idx.length; ) {
    let j = i;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++;
    for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2;
    i = j + 1;
  }
  return r;
};

/** The max-of-axes score a record's level is built from (spec 1.4, v1.9), on the piece scale: max(D_harm at the reference tempo,
 *  D_mel at the reference tempo, 700 + 90 x the external grade). The level is the max of the three axes' levels, so it is
 *  compared with the max of the three scores. */
export function levelAxesScore(e: Parameters<typeof tuneD>[0]): number {
  const x = guardedExternalGrade(e, Math.max(tuneLevelOf(e), melodyLevelOf(e) ?? 0));
  return Math.max(harmDAt(e, referenceBpm(e)), melodyDRef(e) ?? 0, x ? 700 + 90 * x : 0);
}

/** Sim S6 (v1.9): Spearman correlation of the max-of-axes score against the record's level over the orderable records. */
export function spearmanHarmVsLevel(): number {
  const es = orderable();
  const a = rank(es.map((e) => levelAxesScore(e))), b = rank(es.map((e) => e.level));
  const n = es.length, ma = a.reduce((s, x) => s + x, 0) / n, mb = b.reduce((s, x) => s + x, 0) / n;
  let sab = 0, saa = 0, sbb = 0;
  for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; }
  return sab / Math.sqrt(saa * sbb);
}
