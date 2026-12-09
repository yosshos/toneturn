// SPEC-REPERTOIRE-READING P1: the piece model v3 and its calibration harness over the library files (§2.3), plus the
// rr-tempo-monotone sweep (§7.1) over every library piece.
//
//   TZ=UTC npx vitest run tests/pieceDifficulty.test.ts                     the checks (facts in sync, monotone, metrics)
//   PIECE_FIT=1 TZ=UTC npx vitest run tests/pieceDifficulty.test.ts --silent=false   the coordinate search: prints weights
//   PIECE_FACTS_WRITE=1 TZ=UTC npx vitest run tests/pieceDifficulty.test.ts           rewrites content/library/pieceFacts.ts
import { writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { LIBRARY_ALL, loadLibraryPiece } from '../src/content/classicalLibrary';
import { labelOf, VERIFIED_LABELS } from '../src/content/library/pieceLabels';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import { dTable, levelOfD, modelOfTable, pieceD, PIECE_W, U_GRID, windowsOf, type WindowFeatures } from '../src/engine/piece/pieceDifficulty';
import { creditedTier, tonicOf } from '../src/engine/piece/repState';
import { spearman } from '../src/engine/encore/calibration';
import type { LibraryItem } from '../src/engine/library/schema';
import { libraryTarget } from '../src/engine/piece/libraryTarget';

interface Row {
  item: LibraryItem;
  ws: WindowFeatures[];
  tonic: number | null;
  bars: number;
}
const ROWS: Row[] = [];

beforeAll(async () => {
  for (const item of [...LIBRARY_ALL].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    const p = await loadLibraryPiece(item, 'en');
    // the piece coach's own target (the record's tempo, the printed words, a real marking, else derived; never LilyPond's 60)
    const target = libraryTarget(item, p);
    ROWS.push({ item, ws: windowsOf(p, target), tonic: tonicOf(p), bars: p.bars.length });
  }
}, 600_000);

type Wt = typeof PIECE_W;
const predict = (r: Row, wt: Wt) => levelOfD(pieceD(r.ws, 1, wt) ?? 700);

function metrics(rows: Row[], wt: Wt) {
  const pred = rows.map((r) => predict(r, wt));
  const lab = rows.map((r) => labelOf(r.item).level);
  const err = pred.map((p, i) => Math.round(p) - lab[i]);
  return {
    n: rows.length,
    rho: spearman(pred, lab) ?? 0,
    within1: err.filter((e) => Math.abs(e) <= 1).length / Math.max(1, err.length),
    bias: err.reduce((a, b) => a + b, 0) / Math.max(1, err.length),
    mae: err.reduce((a, b) => a + Math.abs(b), 0) / Math.max(1, err.length),
  };
}

const clone = (w: Wt): Wt => JSON.parse(JSON.stringify(w)) as Wt;

/** The coordinate search (as encoreDifficulty v2's): multiplicative steps on every weight, MSE of the level. */
function fit(rows: Row[], start: Wt): Wt {
  let best = clone(start);
  const loss = (w: Wt) => rows.reduce((s, r) => s + (predict(r, w) - labelOf(r.item).level) ** 2, 0) / rows.length;
  let cur = loss(best);
  const keys: [keyof Wt, string][] = [...Object.keys(best.free).map((k) => ['free', k] as [keyof Wt, string]), ...Object.keys(best.amp).map((k) => ['amp', k] as [keyof Wt, string])];
  for (let round = 0; round < 25; round++) {
    let moved = false;
    for (const [g, k] of keys) {
      // every spec component stays in the model: a weight never falls below a quarter of its starting value (an MSE fit on
      // hint labels alone zeroed chord shape and held notes, which §2.2 names; the hints are too noisy to drop them)
      const floor = ((start[g] as Record<string, number>)[k] ?? 0) * 0.25;
      for (const f of [1.6, 1.25, 0.8, 0.6]) {
        const w = clone(best);
        const grp = w[g] as Record<string, number>;
        grp[k] = Math.max(floor, grp[k] * f);
        const l = loss(w);
        if (l < cur - 1e-6) {
          best = w;
          cur = l;
          moved = true;
        }
      }
    }
    if (!moved) break;
  }
  for (const g of ['free', 'amp'] as const) for (const k of Object.keys(best[g])) (best[g] as Record<string, number>)[k] = Math.round((best[g] as Record<string, number>)[k]);
  return best;
}

const piano = () => ROWS.filter((r) => r.item.instrument === 'piano');

describe('piece model v3: calibration on the library (provisional: weights fitted before the verified labels)', () => {
  it('reports the fit on the hint labels (2-fold hold-out) and keeps a floor on the shipped weights', () => {
    const rows = piano();
    const verified = rows.filter((r) => labelOf(r.item).verified);
    expect(Object.keys(VERIFIED_LABELS).length).toBe(verified.length);
    const all = metrics(rows, PIECE_W);
    if (process.env.PIECE_FIT) {
      const a = rows.filter((_, i) => i % 2 === 0);
      const b = rows.filter((_, i) => i % 2 === 1);
      const wa = fit(a, PIECE_W);
      const wb = fit(b, PIECE_W);
      const wAll = fit(rows, PIECE_W);
      console.log('fold A→B', JSON.stringify(metrics(b, wa)), 'fold B→A', JSON.stringify(metrics(a, wb)));
      console.log('shipped', JSON.stringify(all), 'fit all', JSON.stringify(metrics(rows, wAll)));
      console.log('weights', JSON.stringify(wAll));
      const byLevel = new Map<number, number[]>();
      for (const r of rows) byLevel.set(r.item.level, [...(byLevel.get(r.item.level) ?? []), predict(r, wAll)]);
      console.log('median predicted by label', JSON.stringify([...byLevel.entries()].sort((x, y) => x[0] - y[0]).map(([l, xs]) => [l, xs.length, Math.round([...xs].sort((p, q) => p - q)[Math.floor(xs.length / 2)] * 10) / 10])));
    }
    // floor on the shipped weights (hint labels; the spec's targets apply to verified labels, Q6)
    expect(all.n).toBeGreaterThan(200);
    expect(all.rho).toBeGreaterThanOrEqual(0.7);
    expect(all.within1).toBeGreaterThanOrEqual(0.5);
    expect(Math.abs(all.bias)).toBeLessThanOrEqual(0.5);
  });
});

describe('rr-tempo-monotone: L_cred(u) is non-decreasing in u and credits below the target (every library piece)', () => {
  it('every piece', () => {
    const bad: string[] = [];
    for (const r of ROWS) {
      const model = modelOfTable(dTable(r.ws));
      const ctx = { level: labelOf(r.item).level, verified: labelOf(r.item).verified, model };
      let prev = -Infinity;
      let some = false;
      for (let u = 0.3; u <= 1.0001; u += 0.05) {
        const c = creditedTier(u, ctx);
        if (c === null) {
          if (prev > -Infinity) bad.push(`${r.item.id}: credit lost at u ${u.toFixed(2)}`);
          continue;
        }
        if (c.l < prev - 1e-9) bad.push(`${r.item.id}: falls at u ${u.toFixed(2)}`);
        prev = c.l;
        if (u < 0.999) some = true;
      }
      if (!some) bad.push(`${r.item.id}: no credit below the target`);
    }
    expect(bad).toEqual([]);
  });
});

/** The facts file: per library item, the tonic, the bar count and D(u) on the grid (the repertoire rank reads it without
 *  loading a score). */
function factsSource(): string {
  const rows = ROWS.map((r) => `  '${r.item.id}': { t: ${r.tonic === null ? 'null' : r.tonic}, b: ${r.bars}, d: [${dTable(r.ws).map((x) => (x === null ? 'null' : x)).join(', ')}] },`);
  return [
    '// GENERATED by tests/pieceDifficulty.test.ts (PIECE_FACTS_WRITE=1): do not edit by hand. Per library item: the tonic pitch',
    '// class (t; null = no notes), the bar count (b) and the piece model v3 D(u) on U_GRID (d; null below the floors) at the',
    '// record\'s target tempo (SPEC-REPERTOIRE-READING §2.2–§2.4). The repertoire rank reads it without loading a score.',
    '',
    `/** U_GRID = [${U_GRID.join(', ')}] (piece/pieceDifficulty.ts). */`,
    'export const PIECE_FACTS: Readonly<Record<string, { t: number | null; b: number; d: (number | null)[] }>> = {',
    ...rows,
    '};',
    '',
  ].join('\n');
}

describe('content/library/pieceFacts.ts stays in sync with the model and the library', () => {
  it('in sync', () => {
    if (process.env.PIECE_FACTS_WRITE) writeFileSync('src/content/library/pieceFacts.ts', factsSource());
    const want = Object.fromEntries(ROWS.map((r) => [r.item.id, { t: r.tonic, b: r.bars, d: dTable(r.ws) }]));
    expect(PIECE_FACTS).toEqual(want);
  });
});
