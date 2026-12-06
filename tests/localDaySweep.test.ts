// Principle sweep: ONE notion of "day" in the practice engine — the learner's local calendar day (engine/localDay.ts).
// Stored times are ISO UTC strings; every day boundary maps them through localDayOf, never `iso.slice(0, 10)` (the UTC
// day). Each case runs under several zones (process.env.TZ is re-read by Node on assignment), so a site that slices the
// UTC day fails in at least one of them:
//  - localDayOf: a moment's local date; a bare day string comes back unchanged.
//  - itemPass (passes on 2 days): takes at 23:30 and 00:30 local the next day are 2 days; 00:30 and 23:30 the same
//    local day are 1.
//  - coldTake: a warm-up earlier the same local day makes a take warm; one the local evening before does not.
//  - closedOn / closedQualifyingDate: the close lands on the local day of the qualifying take.
//  - weekOf (key of the week): Sunday 23:30 and Monday 00:30 local are different Monday weeks.
import { afterAll, describe, expect, it } from 'vitest';
import { localDayOf } from '../src/engine/localDay';
import { coldTake, itemPass, PASS_SHARE } from '../src/engine/drills/ladder';
import { weekOf } from '../src/engine/drills/keyIndex';
import { closedOn } from '../src/engine/snapshot';
import type { ItemState } from '../src/engine/drills/types';

/** Each zone with its December offset (getTimezoneOffset minutes: positive west of Greenwich). */
const ZONES: [string, number][] = [['UTC', 0], ['Asia/Jerusalem', -120], ['America/Los_Angeles', 480], ['Pacific/Kiritimati', -840], ['Pacific/Pago_Pago', 660], ['Asia/Kolkata', -330]];
const ORIGINAL_TZ = process.env.TZ;
afterAll(() => {
  if (ORIGINAL_TZ === undefined) delete process.env.TZ;
  else process.env.TZ = ORIGINAL_TZ;
});

/** An ISO UTC string for a local wall-clock time in the current zone. */
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).toISOString();
const TARGET = 120;
const item = (patch: Partial<ItemState>): ItemState => ({
  itemId: 'x', family: 'scale' as ItemState['family'], key: 0, hands: 'R', cleanBpm: TARGET, goalBpm: TARGET, streak: 0, fails: 0,
  ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0 }, takes: 3, last: '', history: [], targetBpm: TARGET, ...patch,
}) as ItemState;
const log = (...ats: string[]) => ats.map((a) => ({ at: a, bpm: TARGET }));

describe.each(ZONES)('local day under TZ=%s', (zone, offset) => {
  const use = () => {
    process.env.TZ = zone;
  };

  it('the zone is active, and localDayOf is the local calendar date', () => {
    use();
    expect(new Date(2026, 11, 5, 12).getTimezoneOffset()).toBe(offset);
    expect(localDayOf(at(5, 23, 30))).toBe('2026-12-05');
    expect(localDayOf(at(6, 0, 30))).toBe('2026-12-06');
    expect(localDayOf(Date.parse(at(6, 0, 30)))).toBe('2026-12-06');
    expect(localDayOf(new Date(2026, 11, 6, 0, 30))).toBe('2026-12-06');
    expect(localDayOf('2026-12-05')).toBe('2026-12-05');
  });

  it('itemPass: 23:30 and 00:30 the next local day are 2 days; 00:30 and 23:30 one local day are 1', () => {
    use();
    const two = itemPass(item({ passLog: log(at(5, 22), at(5, 23, 30), at(6, 0, 30)) }), 60, TARGET);
    expect(two.days).toBe(2);
    expect(two.target).toBe(true);
    const one = itemPass(item({ passLog: log(at(5, 0, 30), at(5, 12), at(5, 23, 30)) }), 60, TARGET);
    expect(one.days).toBe(1);
    expect(one.target).toBe(false);
    expect(PASS_SHARE).toBeLessThanOrEqual(1);
  });

  it('coldTake: a warm-up earlier the same local day makes a take warm; the evening before does not', () => {
    use();
    // the last qualifying take long before; a warm-up at 00:30, the take at 02:00 the same local day: warm
    expect(coldTake(item({ lastQual: at(3, 12), warmAt: at(6, 0, 30) }), at(6, 2))).toBe(false);
    // a warm-up at 23:30 the evening before, the take at 01:00 (over the 1-hour gap from the last qualifying take): cold
    expect(coldTake(item({ lastQual: at(5, 22), warmAt: at(5, 23, 30) }), at(6, 1))).toBe(true);
  });

  it('closedOn: the close lands on the local day of the qualifying take', () => {
    use();
    expect(closedOn(item({ passLog: log(at(5, 22), at(5, 23, 30), at(6, 0, 30)) }))).toBe('2026-12-06');
    expect(closedOn(item({ passLog: log(at(5, 0, 30), at(5, 12), at(5, 23, 30)) }))).toBeNull();
  });

  it('weekOf: Sunday 23:30 and Monday 00:30 local are different Monday weeks', () => {
    use();
    // 2026-12-06 is a Sunday, 2026-12-07 a Monday
    expect(weekOf(at(6, 23, 30))).toBe('2026-11-30');
    expect(weekOf(at(7, 0, 30))).toBe('2026-12-07');
    expect(weekOf('2026-12-07')).toBe('2026-12-07');
  });
});
