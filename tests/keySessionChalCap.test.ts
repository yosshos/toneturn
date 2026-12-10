// SPEC-PRACTICE-LOOP §3.6 / I24 on the key session's own call path (2026-12-10: a ♩92 challenge chip over a strip that
// read "target ♩76"). The cap and the strip read ONE target (keyCoach ksTargetNps): no challenge take may go above 120 %
// of the target the strip shows for that take — never the item's own target when the stage's is lower (B-6, the speed
// stage of a hand alone, aims under the item's level target).
import { describe, expect, it } from 'vitest';
import { chalMemSet } from '../src/engine/challenge';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, coldOkOf, measureOf, takeKindOf, type CoachState } from '../src/engine/drills/coach';
import { newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, notesPerBeat, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type Drill, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import type { FamilyDef } from '../src/engine/drills/generate';
import { keySessionLadder } from '../src/engine/drills/stages';
import { ksTargetNps, stageView } from '../src/engine/drills/keyCoach';
import { applyDrillTake } from '../src/engine/drills/exerciseGroup';
import { withCeiling } from '../src/engine/drills/itemStatus';
import { localDayOf } from '../src/engine/localDay';
import { CHAL_CAP } from '../src/engine/challenge';

const P = families('piano');
const order = 'fifths-up' as const;

function metrics(d: Drill, bpm: number, nps: number, clean: boolean, free: boolean): TakeMetrics {
  const th = thresholds(bandOfBpm(d, bpm));
  return { verdict: clean ? 'clean' : 'not', bpm, nps, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 3, missing: 0, timingMean: 0, timingSD: free ? null : (clean ? 0.5 : 1.2) * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
}

type Hit = { tier: number; root: number; s: number; item: string; chip: number; nps: number; shown: number; capped: number; item0: number };

/** Key sessions as Drills.tsx drives them (coachStart / coachTake / applyDrillTake / coachAfter, stageView for the strip);
 *  the learner is clean up to `over` × the item's own target. Every challenge take: its nps and the strip's target. */
function sweep(tier: number, root: number, over: number, sessions = 4): Hit[] {
  chalMemSet(null);
  const items: Record<string, ItemState> = {};
  const hits: Hit[] = [];
  for (let s = 0; s < sessions; s++) {
    let now = Date.UTC(2026, 11, 10 + s, 8, 0, 0);
    const fam = keySessionLadder(P, root, 'major', tier, items, { instrument: 'piano', now }) as FamilyDef;
    if (!fam) break;
    let c: CoachState = coachStart(fam, items, order, now, { skilled: tier >= 2, noProbe: true, minutes: 25 });
    const end = now + 25 * 60_000;
    for (let n = 0; n < 300; n++) {
      const t = coachTake(fam, c, items, order, () => true);
      const d = t.drill;
      const free = t.stage === 'free';
      const nps = free ? 0 : (t.nps ?? (t.bpm * notesPerBeat(d)) / 60);
      const sv = stageView(fam, c, items, t);
      const own = (itemTargetBpm(d) * notesPerBeat(d)) / 60;
      if (t.challenge) {
        // the strip's target for this take — and, where the strip shows no tempo bar, the one target it would show
        const shown = sv?.tempo?.targetNps ?? ksTargetNps(c, t.level, d);
        hits.push({ tier, root, s, item: d.itemId, chip: t.play?.bpm ?? t.bpm, nps, shown, capped: sv?.tempo?.target ?? 0, item0: own });
      }
      const clean = free || nps <= own * over;
      const m = metrics(d, t.bpm, nps, clean, free);
      const st0 = items[d.itemId] ?? newItem(d);
      if (t.stage === 'free' || t.stage === 'quarters') items[d.itemId] = withStageTake(st0, t.stage, m);
      else items[d.itemId] = applyDrillTake(items, st0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d), ...takeKindOf(t), ...measureOf(t), ...(coldOkOf(t, !!c.probe) ? { coldOk: true } : {}) }).state;
      now += (free ? d.beats * 1.1 + 6 : ((d.beats + 4) * 60) / (t.play?.bpm ?? t.bpm) + 6) * 1000;
      const nx = coachAfter(fam, c, t, m, items, order, now, () => true);
      if (nx.ceiling && items[nx.ceiling.itemId]) items[nx.ceiling.itemId] = withCeiling(items[nx.ceiling.itemId], nx.ceiling.bpm, localDayOf(new Date(now).toISOString()));
      for (const x of nx.items ?? []) {
        const { ceil: _c, ...cur } = items[x.itemId] ?? x;
        items[x.itemId] = { ...cur, stages: x.stages, ...(x.ceil ? { ceil: x.ceil } : {}) } as ItemState;
      }
      c = nx.state;
      if (nx.end || now >= end + 120_000) break;
    }
  }
  return hits;
}

describe('a key-session challenge never goes above 120 % of the target on the strip', () => {
  const all: Hit[] = [];
  for (const tier of [1, 2, 3, 4, 5]) for (const root of [0, 7, 10]) for (const over of [1.05, 1.3]) all.push(...sweep(tier, root, over));
  it('challenges happen (the sweep reaches them)', () => expect(all.length).toBeGreaterThan(10));
  it('every challenge take ≤ 120 % of the strip target (a rounding margin of 1 %)', () => {
    const bad = all.filter((h) => h.nps > h.shown * CHAL_CAP * 1.01).map((h) => `T${h.tier} root ${h.root} s${h.s} ${h.item}: ♩${h.chip} (${h.nps.toFixed(2)} nps) over strip target ${h.shown.toFixed(2)} nps (♩${h.capped}; item ${h.item0.toFixed(2)})`);
    expect(bad).toEqual([]);
  });
});
