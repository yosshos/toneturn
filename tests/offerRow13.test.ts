// Round 16 (offer-gate review): until OG-2b the drill selectors (hubs, doses, key matrix, the daily plan) apply NO
// row-13 (playing-source, LADDER_WAITS) edges — only the cadence / Harris / HS edges that existed before. A new
// drummer's plan is not empty, a jazz pianist reaches voicings-2, and the Touch dose keeps its level.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import type { Settings } from '../src/storage/progress';
import { canOffer } from '../src/engine/offer/gate';
import { edgesInto, PREREQ_EDGES } from '../src/engine/offer/graph';
import { daLearner, daOn, daPlan, doseLevelsOf } from '../src/ui/dailyPlan';

const order = 'fifths-up' as const;
const ctx = { selector: 'da.dose', mode: 'plan' as const, course: 'keys' as const, day: '2026-12-01' };
const pianoLearner = (drillStart: Record<string, number> = {}) =>
  daLearner({ s: { courseStart: {}, drillStart } as unknown as Settings, ds: { instrument: 'piano', keyOrder: order } as never, items: {}, course: 'keys' }, { jazz: true, tier: 4, fams: families('piano') }).learner;

describe('no row-13 edges in the drill selectors', () => {
  it('the graph holds the cadence, Harris and HS edges and the owner-named drill edges (2026-12-01), no row-13 edge', () => {
    // + the switching ladder's catalogue prerequisites (SPEC-SCALE-SWITCHING §2.1, source 'sw', P2)
    // + the piano canon's wave-1 edges (canonEdges.ts, source 'canon', owner-approved plan 2026-12-07)
    // + the Harmony prerequisites (SPEC-LH-FOUNDATIONS v0.2 §7, 'needs'; SPEC-HARMONY-ORDER §5 adds their soft rows)
    expect(new Set(PREREQ_EDGES.map((e) => e.source))).toEqual(new Set(['cad', 'harris', 'hs', 'sw', 'owner', 'canon', 'needs']));
    for (const n of ['tech:d-rock-1', 'tech:voicings-2', 'tech:control-11', 'tech:jazz-1', 'tech:g-reading-1']) expect(edgesInto(n), n).toEqual([]);
  });
  it('a jazz-emphasis pianist can reach voicings-2 (no wait for arpeggios-7)', () => {
    expect(canOffer({ kind: 'level', fam: 'voicings', levelId: 'voicings-2' }, pianoLearner(), ctx).ok).toBe(true);
  });
  it('the Touch dose keeps its level (control-11 never waits for k-read-1)', () => {
    const f = families('piano').find((x) => x.id === 'control')!;
    const l11 = f.levels.find((l) => l.id === 'control-11');
    if (!l11) return;
    const lv = doseLevelsOf(families('piano'), 'control', {}, order, { control: l11.level }, pianoLearner({ control: l11.level }), 'keys', '2026-12-01');
    expect(lv).toContain('control-11');
  });
  it('a new drummer\'s plan is not empty (drums plan in the one daily plan since 2026-12-20)', () => {
    expect(daOn({}, 'drums')).toBe(true);
    const view = { units: [], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null } as never;
    const p = daPlan({ s: { courseStart: { drums: { report: 'new' } } } as unknown as Settings, ds: { instrument: 'drums', keyOrder: 'fifths-up' } as never, items: {}, course: 'drums', day: '2026-12-01', T: 30, reviewsDue: 0, view, midi: true, input: true, cover: {} });
    const bs = p?.blocks ?? [];
    expect(bs.length).toBeGreaterThan(0);
    expect(bs.reduce((n, b) => n + b.minutes, 0)).toBe(30);
  });
});
