// Round 15 (offer-gate review): the new daily workout's hub levels — the Time / Touch doses and the sight dose — get no
// new ceiling and no default chain: a placed learner keeps the dose family's current level, never dropped, and the
// sight dose is gated on its real level id.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import type { Settings } from '../src/storage/progress';
import { sightDrill, sightLevelOf } from '../src/engine/channelPlan';
import { canOffer } from '../src/engine/offer/gate';
import { daLearner, doseLevelsOf, sightItem } from '../src/ui/dailyPlan';

const fams = families('piano');
const order = 'fifths-up' as const;
const learnerOf = (drillStart: Record<string, number>, tier = 0) =>
  daLearner({ s: { courseStart: {}, drillStart } as unknown as Settings, ds: { instrument: 'piano', keyOrder: order } as never, items: {}, course: 'keys' }, { jazz: false, tier, fams }).learner;

describe('Time and Touch doses keep their current level', () => {
  for (const fam of ['k-rhythm', 'control'])
    it(`${fam}: placed at stage 5 (matrix tier 0) → the dose holds stages 1–5, the current one included`, () => {
      const f = fams.find((x) => x.id === fam)!;
      const lv = doseLevelsOf(fams, fam, {}, order, { [fam]: 5 }, learnerOf({ [fam]: 5 }, 0), 'keys', '2026-11-30');
      const cur = f.levels.find((l) => l.level === 5)!;
      expect(lv).toContain(cur.id);
      expect(lv.length).toBeGreaterThanOrEqual(1);
      expect(lv[lv.length - 1]).toBe(cur.id);
    });
  it('an unplaced learner keeps the first level (never an empty dose)', () => {
    for (const fam of ['k-rhythm', 'control']) expect(doseLevelsOf(fams, fam, {}, order, {}, learnerOf({}), 'keys', '2026-11-30').length).toBe(1);
  });
});

describe('the sight dose is gated on its real level', () => {
  it('sightItem names a real k-read level id (not the spec kind) and the gate passes it', () => {
    const d = sightDrill({ instrument: 'piano', items: {}, order, key: 0, day: '2026-11-30' })!;
    expect(d).toBeTruthy();
    const it0 = sightItem(d, sightLevelOf({ instrument: 'piano', items: {}, order }));
    expect(it0.kind).toBe('level');
    const ids = fams.find((f) => f.id === 'k-read')!.levels.map((l) => l.id);
    expect(ids).toContain((it0 as { levelId: string }).levelId);
    expect((it0 as { levelId: string }).levelId).not.toBe(String(d.spec.kind));
    expect(canOffer(it0, learnerOf({}), { selector: 'dose.sight', mode: 'plan', course: 'keys', day: '2026-11-30' }).ok).toBe(true);
  });
});
