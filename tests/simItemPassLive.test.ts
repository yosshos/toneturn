// The research harness's item pass is the app's (2026-12-09): measure/sim/itemPass.ts LIVE replays the cell's takes
// through ladder.ts itemPass — normal 3 takes on 2 days at 95 % with the cold record's pair (two clean independent checks
// in a row after the target's session, a missed check between resets it) and ≥ 2/3 of its last ≤ 6 independent checks
// clean, at ≥ RECORD_MIN of them (owner 2026-12-09: 3, was 4 that morning; one a rested session ≥ 20 h after the last;
// the day numbers below derive from ladder.ts's constants), the margin (a day's
// first take, cold, clean at ≥ 1.2 × the target), cross-key retention (a sibling key passed by the normal rule; one day
// whose cold take is clean at the full target), and a declared warm-up at ≤ 85 % that never spoils the cold take.
// Owner 2026-12-09: sessions ≥ 2 h apart (measureSession.ts) from the takes' own times; cold by the app's gap rule.
import { describe, expect, it } from 'vitest';
import { DEFAULT_PASS_VARIANT, ItemPassTracker, itemPassAt, PASS_VARIANTS, type Take } from '../src/engine/measure/sim';
import { RECORD_MIN, RECORD_PAIR, RECORD_SHARE, RECORD_WINDOW } from '../src/engine/drills/ladder';

const H = (day: number, hour: number) => day * 24 + hour;
const take = (day: number, hour: number, o: Partial<Take> = {}): Take => ({ at: H(day, hour), day, clean: true, cold: false, firstColdOfDay: false, atTarget: true, ...o });
const cold = (day: number, hour: number, o: Partial<Take> = {}) => take(day, hour, { cold: true, firstColdOfDay: true, ...o });
const live = (ts: Take[]) => itemPassAt(ts, 'anyCold', 'LIVE');
/** The record rule from the constants alone: the first check (1-based) at which a clean pair has been met, there are
 *  ≥ RECORD_MIN checks, and ≥ RECORD_SHARE of the last ≤ RECORD_WINDOW are clean; null = never. */
function refPassCheck(checks: boolean[]): number | null {
  let run = 0;
  let pair = false;
  for (let i = 0; i < checks.length; i++) {
    if (!pair) run = checks[i] ? run + 1 : 0;
    if (run >= RECORD_PAIR) pair = true;
    const w = checks.slice(0, i + 1).slice(-RECORD_WINDOW);
    if (pair && i + 1 >= RECORD_MIN && w.filter(Boolean).length / w.length >= RECORD_SHARE - 1e-9) return i + 1;
  }
  return null;
}

describe('LIVE: the harness asks the app', () => {
  // the default stays V1 until the owner decides (22 pinned targets fail under LIVE, itemPass.ts DEFAULT_PASS_VARIANT)
  it('is selectable; V1 stays the default', () => {
    expect(PASS_VARIANTS).toContain('LIVE');
    expect(DEFAULT_PASS_VARIANT).toBe('V1');
  });
  // a session counts toward the spread only with ≥ 3 takes in it (measureSession.ts sessionCounts): 3 here
  const sess = (day: number, h: number, o: Partial<Take> = {}): Take[] => [cold(day, h, o), take(day, h + 0.05), take(day, h + 0.1)];
  // the pass lands on the session's third take (its 3 takes are in)
  const end = (day: number, h: number) => H(day, h + 0.1);
  // a session a day at hour h on days a..b; `miss`: the days whose check is missed
  const days = (a: number, b: number, h = 18, miss: number[] = []): Take[] => Array.from({ length: b - a + 1 }, (_, i) => sess(a + i, h, miss.includes(a + i) ? { clean: false } : {})).flat();
  it('normal: 3 clean takes at target in 2 sessions, a clean independent pair and ≥ RECORD_SHARE of the last ≤ RECORD_WINDOW independent checks clean, at ≥ RECORD_MIN', () => {
    const d0 = sess(0, 18);
    expect(live(d0)).toBeNull();
    // a clean daily learner: day 0 is the target's own session, so the pass lands on day RECORD_MIN
    expect(live([...d0, ...days(1, RECORD_MIN - 1)])).toBeNull();
    expect(live([...d0, ...days(1, RECORD_MIN)])).toBe(end(RECORD_MIN, 18));
    // a daily check on days 1..n, `miss` missed: the app agrees with the rule as written from the constants
    const asRule = (n: number, miss: number[]) => {
      const c = refPassCheck(Array.from({ length: n }, (_, i) => !miss.includes(i + 1)));
      return c === null ? null : end(c, 18);
    };
    // a missed check between the two resets the pair: clean, miss, clean, miss, clean — no pair; then the pair
    expect(asRule(5, [2, 4])).toBeNull();
    expect(live([...d0, ...days(1, 5, 18, [2, 4])])).toBeNull();
    expect(asRule(6, [2, 4])).not.toBeNull();
    expect(live([...d0, ...days(1, 6, 18, [2, 4])])).toBe(asRule(6, [2, 4]));
    // the misses count: misses first, then a pair under the share
    const lead = Array.from({ length: RECORD_MIN - 1 }, (_, i) => i + 1);
    const n = lead.length + RECORD_PAIR;
    expect(asRule(n, lead)).toBeNull();
    expect(live([...d0, ...days(1, n, 18, lead)])).toBeNull();
    // sessions, not days (owner 2026-12-09): later takes of the same session (< 2 h) are never checks
    expect(live([...d0, take(0, 19), take(0, 19.9), take(0, 21.5)])).toBeNull();
    // the day's other sessions share its form: one independent check a day (measureSession.ts independentCheck)
    const multi = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => [...sess(a + i, 9), ...sess(a + i, 12), ...sess(a + i, 18)]).flat();
    // (here: the target's own check at 18:00 is the first; 9:00 next day is 15 h later and 18:00 follows 12:00 by 6 h —
    // so day 1 has none; each day's 9:00 from day 2 on is one: the pass lands on day RECORD_MIN + 1)
    expect(live([...d0, ...multi(1, RECORD_MIN)])).toBeNull();
    expect(live([...d0, ...multi(1, RECORD_MIN + 1)])).toBe(end(RECORD_MIN + 1, 9));
    // a session of one take never counts (no farming one take every 2 h)
    expect(live([...d0, ...[1, 2, 3, 4, 5, 6].flatMap((d) => [cold(d, 9), cold(d, 18)])])).toBeNull();
  });
  it('the margin: one session, the first take cold and clean at ≥ 1.2 × the target', () => {
    // (a one-session pass needs PASS_TAKES clean takes at the target in it: the session's third)
    expect(live(sess(0, 18, { ratio: 1.25 }))).toBe(H(0, 18.1));
    expect(live(sess(0, 18, { ratio: 1.15 }))).toBeNull();
  });
  it('retention: after a sibling key passed by the normal rule, one session whose cold take is clean at the full target', () => {
    const tr = new ItemPassTracker('anyCold', 'LIVE', 'P0', undefined, { retainFrom: () => H(2, 18) });
    for (const t of sess(3, 18)) tr.add(t);
    expect(tr.passedBy).toBe('retain');
    expect(tr.normalDay).toBeNull();
    // the cold take only at 95 %: no retention session
    const t2 = new ItemPassTracker('anyCold', 'LIVE', 'P0', undefined, { retainFrom: () => H(2, 18) });
    for (const t of sess(3, 18, { ratio: 0.96 })) t2.add(t);
    expect(t2.passedAt).toBeNull();
    // before the sibling's pass: none
    const t3 = new ItemPassTracker('anyCold', 'LIVE', 'P0', undefined, { retainFrom: () => H(5, 18) });
    for (const t of sess(3, 18)) t3.add(t);
    expect(t3.passedAt).toBeNull();
  });
  it('one declared warm-up at ≤ 85 % of the take after it never spoils that cold take (ladder.ts passCold); faster, or two, do', () => {
    // the last check that passes is day P's (P = RECORD_MIN: day 0 is the target's own session)
    const P = RECORD_MIN;
    const d1 = [...sess(0, 18), ...days(1, P - 1)];
    // (the warm-up is a take of the session: its 3 takes are in at the second take after the check)
    expect(live([...d1, take(P, 17.9, { warmUp: true, ratio: 0.8 }), ...sess(P, 18)])).toBe(H(P, 18.05));
    expect(live([...d1, take(P, 17.9, { warmUp: true, ratio: 0.9 }), ...sess(P, 18)])).toBeNull();
    expect(live([...d1, take(P, 17.8, { warmUp: true, ratio: 0.7 }), take(P, 17.9, { warmUp: true, ratio: 0.7 }), ...sess(P, 18)])).toBeNull();
    // a warm-up in an earlier session does not carry over
    expect(live([...d1, take(P - 1, 23, { warmUp: true, ratio: 0.95 }), ...sess(P, 18)])).toBe(end(P, 18));
  });
  it('the normal pass day is kept as the retention source for sibling keys', () => {
    const tr = new ItemPassTracker('anyCold', 'LIVE');
    for (const t of [...sess(0, 18), ...days(1, RECORD_MIN)]) tr.add(t);
    expect(tr.passedBy).toBe('normal');
    expect(tr.normalDay).toBe(RECORD_MIN);
    expect(tr.normalAt).toBe(end(RECORD_MIN, 18));
  });
});
