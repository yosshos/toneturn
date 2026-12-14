// SPEC-VARIATION-LOAD §2 (build item 2): CoachState.subW is fed from the learner's real sub-area levels (the piano
// sub-area gates: the sub-area's own level, else its area's level − 1 or the placement), so each axis opens by its own
// sub-area and the axis count follows the weakest area in the take.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, type CoachState } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { keySessionLadder, subDrill } from '../src/engine/drills/stages';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { AXIS_INFO, exprOpen, materialOf } from '../src/engine/drills/expr';
import { keyFacet } from '../src/engine/drills/keyFacet';
import { subGatesFrom } from '../src/engine/practice/subGate';
import type { PianoSubId } from '../src/engine/subAreas';

const T0 = Date.parse('2026-12-14T10:00:00');
const ok = (bpm: number, nps: number): TakeMetrics =>
  ({ verdict: 'clean', bpm, nps, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: 0.01, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0, worst: 0 }) as unknown as TakeMetrics;

function run(subW?: Partial<Record<PianoSubId, number>>, takes = 90) {
  const items: Record<string, ItemState> = {};
  const fam = keySessionLadder(families('piano'), 0, 'major', 4, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: true, ...(subW ? { subW } : {}) });
  const first = c;
  const exprTakes: { axis: string; value: string; open: number | null; sub: PianoSubId }[][] = [];
  for (let n = 0; n < takes; n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const m = ok(t.bpm, t.nps ?? 0);
    const d = t.drill;
    if (d.goal.expr?.length) {
      // the material as written (the variation's own marks stripped)
      const plain = { ...d, notes: d.notes.map(({ dynMark: _a, hair: _b, stac: _c, accent: _d, hairSeg: _e, hairText: _f, slur: _g, ...n }) => n) } as typeof d;
      const mat = materialOf(plain, keyFacet(d)?.role);
      exprTakes.push(d.goal.expr.map((v) => ({ axis: v.axis, value: v.value, open: exprOpen(v, mat), sub: AXIS_INFO[v.axis].sub })));
    }
    const st0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' ? withStageTake(st0, 'free', m) : applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    const played = t.play ? subDrill(d, t.play.per) : d;
    now += (((played.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6) * 1000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    c = nx.state;
    if (nx.end) break;
  }
  return { first, exprTakes };
}

describe('subW: from the sub-area gates into the coach', () => {
  it('the gates are the sub-area’s own level, else its area − 1 or the placement', () => {
    const g = subGatesFrom({ subLevel: (s) => (s === 'pulse' ? 4 : null), areaLevel: (a) => (a === 'touch' ? 3 : null), placed: 1 });
    expect(g.pulse).toBe(4);
    expect(g.dynamics).toBe(2);
    expect(g.subdivision).toBe(1);
  });
  it('coachStart carries the background’s subW into the state; absent, the item tier stands in', () => {
    const w = { pulse: 4, dynamics: 0 };
    expect(run(w, 0).first.subW).toEqual(w);
    expect(run(undefined, 0).first.subW).toBeUndefined();
  });
  it('the screen feeds it: Drills.tsx passes the piano sub-area gates as the coach background’s subW (key session, By topic, daily workout, lists share that one coachBg)', () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    expect(src).toMatch(/coachBg=\{view\.coach \? \{ \.\.\.coachBackground\([^)]*\), \.\.\.subWOf\(pianoGatesOf\(settings, ds, items, starts\)\)/);
  });
  it('sim (real key session): Touch L0 / Time L4 — no Touch value above its L0 opening is ever offered', () => {
    const low = run({ dynamics: 0, articulation: 0, balance: 0, pedal: 0, pulse: 4, subdivision: 4 });
    expect(low.exprTakes.length).toBeGreaterThan(0);
    for (const t of low.exprTakes) for (const v of t) if (['dynamics', 'articulation', 'balance', 'pedal'].includes(v.sub)) expect(v.open, `${v.axis}:${v.value}`).toBe(0);
    // the count follows the weakest area in the take: at Touch L0 a take with a Touch value holds one value
    for (const t of low.exprTakes) if (t.some((v) => ['dynamics', 'articulation', 'balance', 'pedal'].includes(v.sub))) expect(t.length).toBe(1);
  });
});
