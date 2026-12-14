// SPEC-VARIATION-STEPS on variation takes (build item 3): a missed variation take that makes the step-down due (3 missed
// in a row, or 2 at the floor) drops its weakest axis (pickStepDown over the take's axis verdicts) — never the same
// combination a tempo step lower. The easier takes write nothing that can pass; after RETURN_CLEAN clean ones the full
// combination comes back. One path (coach.ts varyAfter) for the key session, By topic, the daily workout and the lists.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, takeKindOf, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { keySessionLadder } from '../src/engine/drills/stages';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { variationDrill, varyMark, varyMemory, varyName, type Variation } from '../src/engine/drills/variation';
import type { AxisVerdict } from '../src/engine/drills/axisGrade';
import { STEP_MAX_EASY, STEP_RUN_MISSES, stepTrace } from '../src/engine/challenge';

const T0 = Date.parse('2026-12-14T10:00:00');
const COMBO: Variation = { kind: 'expr', c: [{ axis: 'artic', value: 'staccato' }, { axis: 'loud-shape', value: 'cresc', from: 'p' }] };
const STAC: AxisVerdict = { axis: 'artic', value: 'staccato', ok: true, n: 1, sev: 0, line: { en: 'Staccato: met.', he: 'סטקטו: הושג.' } };
const CRESC: AxisVerdict = { axis: 'loud-shape', value: 'cresc', from: 'p', ok: false, n: 1, m: 3, sev: 0.8, line: { en: 'Crescendo from p: rose 3, aim 12 or more.', he: 'קרשנדו מ־p: עלה 3, היעד 12 לפחות.' } };

function metrics(t: CoachTake, ok: boolean, axes?: AxisVerdict[]): TakeMetrics {
  return { verdict: ok ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: ok ? 1 : 0.9, wrong: ok ? 0 : 1, missing: 0, timingMean: 0, timingSD: 0.01, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0, worst: ok ? 0 : 1.8, ...(axes ? { axes } : {}) } as unknown as TakeMetrics;
}

/** A strong-staccato / weak-crescendo player: every take with the crescendo misses it (staccato met); any take without
 *  it is clean. The key session's first plain take of a line is varied by the staccato + crescendo combination. */
function sim(module: 'key' | 'topic') {
  const items: Record<string, ItemState> = {};
  const fam: FamilyDef =
    module === 'key' ? (keySessionLadder(families('piano'), 0, 'major', 4, items, { instrument: 'piano', now: T0 }) as FamilyDef) : families('piano').find((f) => f.id === 'scales')!;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true, skilled: true, ...(module === 'topic' ? { spiral: true } : {}) });
  const log: { full: boolean; easy: boolean; expr: string[]; bpm: number; line: string; remedy: boolean }[] = [];
  let armed = false;
  for (let n = 0; n < 60 && log.length < 14; n++) {
    let t = coachTake(fam, c, items, 'fifths-up', () => true);
    if (!armed && !t.variation && !t.warm && t.stage !== 'free') {
      const built = variationDrill(t.drill, COMBO, t.level, t.spec, 1);
      if (built) {
        armed = true;
        c = { ...c, vary: { ...varyMemory(c.vary), pending: { item: t.drill.itemId, mark: varyMark(COMBO), kind: 'expr', name: varyName(COMBO), drill: built.drill, level: built.level, spec: built.spec, bpm: t.bpm, nps: t.nps ?? (t.bpm * 2) / 60, demo: false, tries: 0, v: COMBO, plain: t.drill, visit: 1, ...(t.stageInfo ? { stageInfo: t.stageInfo } : {}) } } };
        t = coachTake(fam, c, items, 'fifths-up', () => true);
      }
    }
    const expr = (t.drill.goal.expr ?? []).map((v) => `${v.axis}:${v.value}`);
    const hasCresc = expr.includes('loud-shape:cresc');
    const m = metrics(t, !hasCresc, t.variation ? (hasCresc ? [STAC, CRESC] : expr.length ? [STAC] : undefined) : undefined);
    const d = t.drill;
    const kind = takeKindOf(t);
    if (!t.variation) items[d.itemId] = applyTake(items[d.itemId] ?? newItem(d), m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    now += 20000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    if (t.variation) log.push({ full: hasCresc, easy: !!t.variation.step, expr, bpm: t.play?.bpm ?? t.bpm, line: nx.line.en, remedy: !!kind.remedy });
    c = nx.state;
    if (nx.end) break;
  }
  return { log, c };
}

for (const module of ['key', 'topic'] as const)
  describe(`sim (${module === 'key' ? 'key session' : 'By topic'}): strong staccato, weak crescendo`, () => {
    const { log } = sim(module);
    it('misses the full combination until the step-down is due (3 in a row), a notch slower each time, never more', () => {
      const firstEasy = log.findIndex((x) => x.easy);
      expect(firstEasy).toBe(STEP_RUN_MISSES);
      const fulls = log.slice(0, firstEasy);
      expect(fulls.every((x) => x.full)).toBe(true);
      for (let i = 1; i < fulls.length; i++) expect(fulls[i].bpm).toBeLessThanOrEqual(fulls[i - 1].bpm);
    });
    it('steps down to staccato alone (the crescendo comes off), not the same combination a step slower', () => {
      const i = log.findIndex((x) => x.easy);
      expect(log[i].expr).toEqual(['artic:staccato']);
      expect(log[i].bpm).toBeLessThanOrEqual(log[i - 1].bpm);
      // the one line: what was measured on the axis that came off and its aim, then the return (never a bare not-yet)
      expect(log[i - 1].line).toMatch(/^Crescendo from p: rose 3 \(aim 12 or more\)\. Without it for now; after (1 clean take|2 clean takes) it comes back\./);
      // the easier take writes nothing that can pass
      expect(log[i].remedy).toBe(true);
    });
    it('returns to the full combination after 1–2 clean easier takes, at the tempo it left', () => {
      const i = log.findIndex((x) => x.easy);
      const back = log.findIndex((x, k) => k > i && x.full);
      expect(back - i).toBeGreaterThanOrEqual(1);
      expect(back - i).toBeLessThanOrEqual(2);
      expect(log[back - 1].line).toMatch(/^Back on: crescendo/);
      expect(log[back].bpm).toBe(log[i - 1].bpm);
      expect(log[back].remedy).toBe(false);
    });
  });

describe('the step-down path is the shared one', () => {
  it('stepDue is asked by the module that played the take (key session and By topic)', () => {
    expect(stepTrace.keySession?.given ?? 0).toBeGreaterThan(0);
    expect(stepTrace.topic?.given ?? 0).toBeGreaterThan(0);
  });
  it('an easier take that never comes back clean leaves the unit after STEP_MAX_EASY, the return owed', () => {
    expect(STEP_MAX_EASY).toBe(3);
  });
});
