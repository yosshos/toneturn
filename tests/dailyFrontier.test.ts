// Owner 2026-12-20, "never hold back an advanced player" (docs/AUDIT-AREA-LEVEL-FRONTIER-2026-12-20.md section C): five
// consecutive daily plans (45 minutes) for learners built from real records — a placed L3 and a placed L5 (the real
// level test through the real writer), an earned L3 (real catalogue items passed in all 12 keys; also as of a month ago,
// every review due) and a sub-area at L5 inside an area at L3. Each is served at least half of its takes at its level + 1
// or above, never above the sub-area's window (L + 2), with due reviews capped; and a sub-area above its area gets
// its own level + 1 items.
import { describe, expect, it, vi } from 'vitest';
import { subWindow } from '../src/engine/practice/subGate';
import { REVIEW_SHARE_WITH_FRONTIER } from '../src/engine/dailyAllocation';
import { axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import type { PianoSubId } from '../src/engine/subAreas';
import { earnedAll, placedRows, reviewShare, serve, storeRows, upShare, type Learner } from './frontierLib';

vi.setConfig({ testTimeout: 900_000 });
const DAYS = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'];
const AREAS = ['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv'];
const HW3 = (): ReturnType<typeof storeRows> => storeRows(Object.fromEntries(AREAS.map((a) => [a, 3])));
/** At most one review's rounding above the share: the cap is the share of minutes and of cells, rounded up once a block. */
const REVIEW_MAX = REVIEW_SHARE_WITH_FRONTIER + 0.1;

function check(name: string, l: Learner): ReturnType<typeof serve> {
  const r = serve(l, DAYS);
  expect(r.cells.length, `${name}: takes served`).toBeGreaterThan(10);
  expect(upShare(r.cells), `${name}: at L+1 or above`).toBeGreaterThanOrEqual(0.5);
  expect(reviewShare(r.cells), `${name}: due reviews`).toBeLessThanOrEqual(REVIEW_MAX);
  // never L + 2: no served take above its sub-area's window (gate + the stretch)
  for (const c of r.cells) {
    const g = r.gates?.[c.sub];
    if (g === undefined) continue;
    // the approach licks into the later rows (k-keylick-16 … 20) come by their row and the lick order; their content tier is a
    // derived 8 (practice/subGate.ts rungLevelOf). They rank in Improvisation since 2026-12-23, so its block serves them
    if (/^k-keylick-(1[6-9]|20)$/.test(c.id ?? '')) continue;
    expect(c.tier, `${name}: ${c.sub} tier ${c.tier} over gate ${g}`).toBeLessThanOrEqual(subWindow(c.sub as PianoSubId, g)?.hi ?? g + 1);
  }
  return r;
}

describe('the plan serves the frontier (5 sessions, 45 minutes)', () => {
  it('a learner placed at L3 and a learner placed at L5: the placement reaches the gates', () => {
    for (const th of [3, 5]) {
      const p = placedRows(th);
      const lv = new Map(p.run.units.map((u) => [u.sub, u.level]));
      const l: Learner = { name: `placed${th}`, items: {}, rows: p.out.axisRows as never, starts: p.out.starts as never, testClean: p.testClean, ref: (s) => lv.get(s) ?? th };
      const r = check(`placed ${th}`, l);
      // the gates follow the placement (they were 4 for everyone: the self-report cap)
      if (th === 5) expect(Math.max(...Object.values(r.gates ?? { x: 0 }))).toBeGreaterThan(4);
    }
  });

  it('an earned L3, fresh and as of a month ago (every review due): the frontier, reviews capped', () => {
    check('earned 3', { name: 'earned3', items: earnedAll(3), rows: HW3(), starts: {}, testClean: [], ref: () => 3 });
    check('earned 3, a month ago', { name: 'earned3old', items: earnedAll(3, {}, '2026-11-20T10:00:00Z'), rows: HW3(), starts: {}, testClean: [], ref: () => 3 });
  });

  it('a sub-area at L5 inside an area at L3 is served level 6 (it was served nothing in 5 days)', () => {
    const placed = axisStoreRow('keys', { placedTier: { harmony: { t: 3, src: 'test', at: '2026-12-19T10:00:00.000Z', subs: { connect: 5 } } } } as never);
    const rows = mergeAxisRows(HW3(), placed)!;
    const l: Learner = { name: 'sub5in3', items: earnedAll(3), rows, starts: {}, testClean: [], ref: (s) => (s === 'connect' ? 5 : 3) };
    const r = check('sub-area 5 in area 3', l);
    expect(r.gates?.connect).toBe(5);
    const connect = r.cells.filter((c) => c.sub === 'connect');
    expect(connect.length, 'Connect served').toBeGreaterThan(0);
    expect(Math.max(...connect.map((c) => c.tier)), 'Connect reaches its level + 1').toBeGreaterThanOrEqual(6);
  });
});
