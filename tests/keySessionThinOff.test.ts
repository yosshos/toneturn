// Owner 2026-11-29: only `thinnable` drills thin in the key session (4/4, a constant grid, no click mode of their own).
// Every piano key-session item today is thinnable, so the stage items are made 3/4 here: the session reaches its targets
// and moves on with the full click, as before the thinning.
import { describe, expect, it, vi } from 'vitest';
import '../src/engine/topics';

vi.mock('../src/engine/drills/stages', async (orig) => {
  const m = await orig<typeof import('../src/engine/drills/stages')>();
  return { ...m, stageDrill: (l: Parameters<typeof m.stageDrill>[0], k: number) => ({ ...m.stageDrill(l, k), meter: 3 }) };
});

import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { clickThinnable } from '../src/engine/drills/expr';
import { coachAfter, coachStart, coachTake, type CoachState } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder, stageDrill } from '../src/engine/drills/stages';
import type { FamilyDef } from '../src/engine/drills/generate';

describe('the key session: a drill that cannot thin keeps the full click', () => {
  it('3/4 items: "Target reached" moves on at once, no take thins, no click line', () => {
    const items: Record<string, ItemState> = {};
    const T0 = Date.parse('2026-11-29T10:00:00');
    const fam = keySessionLadder(families('piano'), 4, 'major', 5, items, { instrument: 'piano', now: T0, jazz: true } as never) as FamilyDef;
    expect(clickThinnable(stageDrill(fam.levels[0], 0))).toBe(false);
    let now = T0;
    let c: CoachState = coachStart(fam, items, 'fifths-up', now, { noProbe: true, jazz: true });
    const lines: string[] = [];
    const clicks: string[] = [];
    for (let n = 0; n < 200; n++) {
      const t = coachTake(fam, c, items, 'fifths-up', () => true);
      clicks.push(t.thin ?? t.drill.click ?? 'all');
      const th = thresholds(bandOfBpm(t.drill, t.bpm));
      const m = { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.3 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
      const d = t.drill;
      const st0 = items[d.itemId] ?? newItem(d);
      items[d.itemId] = t.stage === 'free' ? withStageTake(st0, 'free', m) : applyTake(st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
      now += 30_000;
      const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
      for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
      lines.push(nx.line.en);
      c = nx.state;
      if (nx.end) break;
    }
    expect(lines.some((l) => /Target reached/.test(l))).toBe(true);
    expect(clicks.every((k) => k === 'all')).toBe(true);
    expect(lines.some((l) => /click|Same tempo/.test(l))).toBe(false);
  });
});
