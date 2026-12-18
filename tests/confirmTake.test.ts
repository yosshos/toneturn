// SPEC-LEVEL-TEST-ADAPTIVE §6.6: a quick confirmation take in the workout's walk (the coach, todayPlan planFamily with
// why 'confirm'). One take at the step's target tempo, no rubato, no climb; clean or not, the walk moves on — a miss
// makes it an ordinary learning step (it comes back through the selector) and never lowers anything.
// Also the owner decision 2026-12-18 "nothing leaves the pool": a passed step stays a selection candidate (select.ts).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { planFamily, whyCounts } from '../src/engine/drills/todayPlan';
import { coachAfter, coachStart, coachTake, type CoachTake } from '../src/engine/drills/coach';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import type { TakeMetrics } from '../src/engine/drills/types';
import { pickBudget, type SelectCand } from '../src/engine/drills/select';

const fams = families('piano');
const DAY = '2026-12-18';
const NOW = Date.parse(`${DAY}T09:00:00Z`);

function metrics(t: CoachTake, clean: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: clean ? 'clean' : 'not', bpm: t.bpm, nps: t.nps ?? 0, accuracy: clean ? 1 : 0.6, wrong: clean ? 0 : 5, missing: 0, timingMean: 0, timingSD: 0.5 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

function walk() {
  const cells = keyMatrix(fams, 3, {}, { day: DAY });
  const [a, b] = [cells[0], cells.find((c) => c.rung !== cells[0].rung)!];
  const fam = planFamily([{ cell: a, why: 'confirm' }, { cell: b, why: 'strengthen' }]);
  return { fam, a, b };
}

describe('§6.6 a quick confirmation take in the walk', () => {
  it('the planned level is marked; whyCounts counts it', () => {
    const { fam } = walk();
    expect(fam.levels[0].confirm).toBe(true);
    expect(fam.levels[1].confirm).toBeUndefined();
    expect(whyCounts([{ why: 'confirm' }, { why: 'strengthen' }]).confirm).toBe(1);
  });
  for (const clean of [true, false]) {
    it(`one take at the target, ${clean ? 'clean' : 'a miss'}: the walk moves on to the next step`, () => {
      const { fam } = walk();
      const c0 = coachStart(fam, {}, 'fifths-up', NOW, { noProbe: true, minutes: 15 });
      const t = coachTake(fam, c0, {}, 'fifths-up');
      expect(t.confirm).toBe(true);
      expect(t.stage).toBeNull();
      expect(t.demo).toBe(false);
      const n = coachAfter(fam, c0, t, metrics(t, clean), {}, 'fifths-up', NOW + 60_000);
      expect(n.state.step).toBe(1);
      expect(n.state.confirmDone).toContain(fam.levels[0].id);
      expect(n.end).toBe(false);
      // one line: the verdict or what was heard, then the next step (no "again", no "we'll come back")
      expect(n.line.en).not.toMatch(/again|come back/i);
      // the next take is an ordinary one
      expect(coachTake(fam, n.state, {}, 'fifths-up').confirm).toBeUndefined();
    });
  }
});

describe('nothing leaves the pool (owner 2026-12-18)', () => {
  it('a passed candidate (gap 0) stays a candidate and comes back when it is the most needed', () => {
    const passed: SelectCand = { id: 'p', order: 0, gap: 0, last: '2026-11-01', week: 0, ready: true, due: true };
    const fresh: SelectCand[] = Array.from({ length: 3 }, (_, i) => ({ id: `f${i}`, order: i + 1, gap: 0.2, last: '2026-12-17', week: 2, ready: true }));
    const set = pickBudget([passed, ...fresh].map((x) => ({ ...x, group: x.id, minutes: 3 })), 9, DAY);
    expect(set).toContain('p');
  });
});

describe('§6.6 a quick confirmation take in the key session', () => {
  it('an unconfirmed rung in the set is played once at its target; the visit then ends and the session moves on', async () => {
    const { keySessionLadder } = await import('../src/engine/drills/stages');
    const { itemTargetBpm } = await import('../src/engine/drills/plan');
    const opts = { instrument: 'piano' as const, now: NOW };
    const lad0 = keySessionLadder(fams, 0, 'major', 3, {}, opts)!;
    const rungs = [...new Set(lad0.levels.map((l) => l.stage).filter((s) => s && s.rung !== 'scale' && !s.closing && !s.fresh && !s.closer).map((s) => s!.rung))];
    expect(rungs.length).toBeGreaterThan(0);
    const fam = keySessionLadder(fams, 0, 'major', 3, {}, { ...opts, unconfirmed: new Map(rungs.map((r) => [r, 1])) })!;
    expect(fam.levels.some((l) => l.stage?.confirm)).toBe(true);
    let c = coachStart(fam, {}, 'fifths-up', NOW, { noProbe: true, minutes: 30 });
    let now = NOW;
    let seen = 0;
    for (let i = 0; i < 120 && !seen; i++) {
      const t = coachTake(fam, c, {}, 'fifths-up');
      now += 40_000;
      const n = coachAfter(fam, c, t, metrics(t, false), {}, 'fifths-up', now);
      if (t.confirm) {
        seen++;
        expect(t.stage).toBeNull();
        expect(t.bpm).toBe(itemTargetBpm(t.drill));
        // a miss: the visit is over all the same (no second confirmation take of it, no lowered start)
        const nx = coachTake(fam, n.state, {}, 'fifths-up');
        expect(nx.level.stage?.visit === t.level.stage?.visit && nx.confirm).toBeFalsy();
        expect(n.state.ks?.confirmDone).toContain(t.level.stage!.visit);
      }
      if (n.end) break;
      c = n.state;
    }
    expect(seen).toBe(1);
  });
});
