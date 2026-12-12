// CALIBRATION-PIANO-GRADES §5.1 (owner 2026-12-11: piano Level N = ABRSM Grade N): one speed table for the key ladder
// and the Drills menu (no two layers). Regenerate the cached tiers: UPDATE_SPEED_TIER=1 npx vitest run tests/gradeSpeeds.test.ts
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'fs';
import { families, itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { contentTier } from '../src/engine/contentTier';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS } from '../src/engine/drills/types';
import { levelGradeCap, PIANO_SPEED_TIER, SPEED_CAP_FAMILIES } from '../src/engine/drills/gradeSpeeds';
import { BENCH_NPS, rungTargetNps, SPEED_NPS } from '../src/engine/drills/stages';
import { EXAM_NPS } from '../src/engine/drills/generate';
import { PIANO_DIPLOMA_NPS, PIANO_GRADE_NPS, tierOfNps } from '../src/engine/drills/tierBounds';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachTake } from '../src/engine/drills/coach';
import { newItem } from '../src/engine/drills/ladder';
import { QUARTERS_BPM, withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import type { FamilyDef } from '../src/engine/drills/generate';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';
import { rungBpm, rungId, rungTiersOf } from '../src/engine/techniqueAreas';
import { stageAPasses } from '../src/engine/progressSources';

const order = DEFAULT_DRILL_SETTINGS.keyOrder;
const capFams = () => families('piano').filter((f) => SPEED_CAP_FAMILIES.has(f.id));
const nps = (bpm: number, npb: number) => (bpm * npb) / 60;

describe('piano grade speeds (CALIBRATION-PIANO-GRADES §5.1)', () => {
  it('the cached speed tiers are contentTierOf', () => {
    const want: Record<string, number> = {};
    for (const f of capFams()) for (const l of f.levels) {
      const t = contentTier(l.id);
      if (t !== null) want[l.id] = t;
    }
    if (process.env.UPDATE_SPEED_TIER) {
      const p = 'src/engine/drills/gradeSpeeds.ts';
      const src = readFileSync(p, 'utf8');
      const body = Object.entries(want).map(([k, v]) => `  '${k}': ${v},`).join('\n');
      writeFileSync(p, src.replace(/(export const PIANO_SPEED_TIER: Readonly<Record<string, number>> = \{)[^}]*\};/, `$1\n${body}\n};`));
      return;
    }
    expect(PIANO_SPEED_TIER).toEqual(want);
  });

  it('Level N = Grade N: one table for the rungs, the speed stage, the exam speeds and the tier bounds', () => {
    expect(BENCH_NPS).toEqual([1.8, 2.0, 2.2, 2.7, 3.3, 4.0, 4.8, 5.3, 5.9]);
    expect(BENCH_NPS).toEqual([...PIANO_GRADE_NPS]);
    expect(SPEED_NPS).toEqual([...PIANO_GRADE_NPS.slice(1), PIANO_DIPLOMA_NPS]);
    for (let g = 1; g <= 8; g++) {
      expect(EXAM_NPS.scales[g - 1]).toBe(BENCH_NPS[g]);
      expect(EXAM_NPS.arpeggios[g - 1]).toBe(rungTargetNps(g, 'piano', 0.78));
      expect(tierOfNps(BENCH_NPS[g], 'piano')).toBe(g);
    }
    expect(tierOfNps(1.8, 'piano')).toBe(0);
    // the pre-2021 ABRSM speeds are gone
    for (const old of [3.47, 4.2, 5.07]) expect(EXAM_NPS.scales).not.toContain(old);
  });

  it('a capped level never targets more than its level’s grade speed, and keeps a ladder', () => {
    const bad: string[] = [];
    let n = 0;
    for (const f of capFams()) for (const l of f.levels) {
      const cap = levelGradeCap(f.id, l);
      if (cap === null) continue;
      n++;
      for (let i = 0; i < l.specs.length; i++) {
        const d = specDrills(l, i, order)[0];
        if (!d || d.untimed) continue;
        const b = notesPerBeat(d);
        const tgt = itemTargetBpm(d);
        if (nps(tgt, b) > cap + nps(1, b) + 1e-9) bad.push(`${l.id}#${i} target ${nps(tgt, b).toFixed(2)} > ${cap}`);
        if (tgt <= d.startBpm) bad.push(`${l.id}#${i} no ladder (start ${d.startBpm} ≥ target ${tgt})`);
      }
    }
    expect(n).toBeGreaterThan(60);
    expect(bad).toEqual([]);
  });

  it('the doc’s examples (§5.1 item 6)', () => {
    const top = (id: string) => {
      const l = families('piano').flatMap((f) => f.levels).find((x) => x.id === id)!;
      const d = specDrills(l, 0, order)[0];
      return Math.round(nps(itemTargetBpm(d), notesPerBeat(d)) * 10) / 10;
    };
    for (const id of ['scales-1', 'scales-2', 'fingers-1', 'fingers-2']) expect(top(id)).toBeLessThanOrEqual(1.8);
    expect(top('scales-17')).toBeLessThanOrEqual(2.0);
    for (const id of ['scales-6', 'scales-7', 'scales-15', 'scales-16', 'scales-18']) expect(top(id)).toBeLessThanOrEqual(2.2);
    expect(top('scales-10')).toBeLessThanOrEqual(4.8);
  });
});

// Owner 2026-12-12 (challenge-rises-without-rank): the Drills cap is the level's TARGET, never a ceiling. A learner who
// clearly beats scales-1's capped target (1.8 n/s) keeps climbing past it, session after session (the stretch climb past
// the target, as in the key session).
describe('the cap is a target, never a ceiling (owner 2026-12-12)', () => {
  const metricsOf = (t: CoachTake, n: number): TakeMetrics =>
    ({ verdict: 'clean', bpm: t.bpm, nps: n, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.3 * thresholds(bandOfBpm(t.drill, t.bpm)).sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 }) as unknown as TakeMetrics;
  const s1 = () => families('piano').flatMap((f) => f.levels).find((l) => l.id === 'scales-1')!;
  /** By topic on scales-1 in C (right hand), a clean learner, one session a day; the item's best n/s per session. */
  function climb(days: number, items: Record<string, ItemState>): number[] {
    const lv = s1();
    const fam = { ...families('piano').find((f) => f.id === 'scales')!, levels: [{ ...lv, keys: [0], specs: lv.specs.slice(0, 1) }] } as FamilyDef;
    const d0 = specDrills(lv, 0, order).find((d) => d.spec.key === 0)!;
    const best: number[] = [];
    for (let day = 0; day < days; day++) {
      let now = Date.parse(`2026-12-${String(5 + day).padStart(2, '0')}T08:00:00`);
      let c = coachStart(fam, items, order, now, { skilled: true, noProbe: true });
      let top = 0;
      for (let i = 0; i < 16; i++) {
        const t = coachTake(fam, c, items, order);
        const tn = t.stage === 'free' ? 0 : t.stage === 'quarters' ? QUARTERS_BPM / 60 : (t.nps ?? (t.bpm * notesPerBeat(t.drill)) / 60);
        const m = metricsOf(t, tn);
        const st0 = items[t.drill.itemId] ?? newItem(t.drill);
        items[t.drill.itemId] = t.stage === 'free' || t.stage === 'quarters' ? withStageTake(st0, t.stage, m) : applyDrillTake(items, st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(t.drill), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t) ? { coldOk: true } : {}) }).state;
        if (t.drill.itemId === d0.itemId && !t.stage) top = Math.max(top, tn);
        now += 40_000;
        const nx = coachAfter(fam, c, t, m, items, order, now);
        for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages };
        c = nx.state;
        if (nx.end) break;
      }
      best.push(Math.round(top * 100) / 100);
    }
    return best;
  }
  it('a learner who beats scales-1’s 1.8 n/s keeps climbing above it, every session', () => {
    const d0 = specDrills(s1(), 0, order).find((d) => d.spec.key === 0)!;
    expect(nps(itemTargetBpm(d0), notesPerBeat(d0))).toBeLessThanOrEqual(1.8 + 1e-9);
    const best = climb(4, {});
    expect(best[0], best.join(' → ')).toBeGreaterThan(1.8);
    for (let k = 1; k < best.length; k++) expect(best[k], best.join(' → ')).toBeGreaterThan(best[k - 1]);
  });
  // owner 2026-12-12 "playing faster than your level counts toward the next level": the takes above the capped target
  // pass scales-1's speed-credit rungs (topLadder PIANO_SPEED_CREDIT), Level 1 and Level 2, through the one rung path
  // progressView reads (rungTiersOf → stageAPasses at rungBpm)
  it('their passes register at the higher levels (scales-1#r1, #r2)', () => {
    const lv = s1();
    expect(rungTiersOf('keys', 'scales-1', 0)).toEqual([1, 2]);
    const items: Record<string, ItemState> = {};
    const best = climb(6, items);
    const ds = new Map(specDrills(lv, 0, order).map((d) => [d.itemId, d]));
    const passed = (t: number) =>
      stageAPasses(items, (st) => {
        const d = ds.get(st.itemId);
        return d ? { exerciseId: rungId('scales-1', t), tier: t, key: d.spec.key, startBpm: d.startBpm, targetBpm: rungBpm(d, t) } : null;
      }).map((p) => p.exerciseId);
    for (const t of [1, 2]) {
      const d0 = specDrills(lv, 0, order).find((d) => d.spec.key === 0)!;
      expect(nps(rungBpm(d0, t), notesPerBeat(d0)), `rung ${t} speed`).toBeGreaterThan(1.8);
      expect(passed(t), `best ${best.join(' → ')}`).toContain(rungId('scales-1', t));
    }
  });
});
