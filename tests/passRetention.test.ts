// Owner 2026-12-08: two one-day passes in the ONE pass definition (ladder.ts itemPass) — the margin (a day's first take
// clean at ≥ 1.2 × the target is the cold check by itself) and retention across keys (exerciseGroup.ts: once a key of
// the exercise passed by the normal rule, a key in the same fingering group passes on one day of clean takes at target).
import { describe, expect, it } from 'vitest';
import { applyTake, itemPass, MARGIN_SHARE, newItem, PASS_TAKES, RECORD_MIN } from '../src/engine/drills/ladder';
import { SESSION_MIN_TAKES } from '../src/engine/measureSession';
import { exerciseOf, fingeringGroupOf, retentionFor } from '../src/engine/drills/exerciseGroup';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';

const TARGET = 83;
const metrics = (clean: boolean, bpm: number): TakeMetrics =>
  ({ verdict: clean ? 'clean' : 'not', bpm, nps: (bpm * 4) / 60, accuracy: clean ? 1 : 0.8, wrong: clean ? 0 : 2, missing: 0, timingMean: 0, timingSD: 0.02, cvR: 0.05, cvL: 0.05, handsMean: 0, handsAbs: 0, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, hesitations: 0, glitches: [], perNote: [], why: { en: '', he: '' } }) as unknown as TakeMetrics;
/** A 2-octave hands-together major scale item in `key` (generate.ts itemIdOf shape). */
const idOf = (key: number) => `scales:scale:${key}:RL:major:o2`;
function fresh(key: number): ItemState {
  return { ...newItem({ itemId: idOf(key), spec: { family: 'scales', key, hands: 'RL' }, startBpm: 60 } as never), key };
}
const dayAt = (d: number, h = 18, m = 0) => new Date(Date.parse('2026-11-20T00:00:00Z') + d * 86_400_000 + h * 3_600_000 + m * 60_000).toISOString();
/** One coach session on day `d`: clean takes at these tempos, a minute apart (qualifying, so the first is cold). */
function session(st: ItemState, d: number, bpms: number[], retainFrom?: string): ItemState {
  let s = st;
  bpms.forEach((b, i) => {
    // the coach offers the day's first take as the measuring take (counted only when due and at last time's tempo)
    s = applyTake(s, metrics(true, b), b, dayAt(d, 18, i), undefined, { targetBpm: TARGET, coldOk: true, ...(i === 0 ? { measure: true } : {}), ...(retainFrom ? { retainFrom } : {}) }).state;
  });
  return s;
}
/** C major passed by the normal rule: target reached on day 0, a measuring take opening each of days 1..RECORD_MIN
 *  (SESSION_MIN_TAKES takes a session: a session counts toward the spread with that many takes in it, red team
 *  2026-12-09). Owner 2026-12-09 (sessions rule): the normal path needs ≥ RECORD_MIN independent checks. */
const passedC = () =>
  Array.from({ length: RECORD_MIN }, (_, i) => i + 1).reduce((st, d) => session(st, d, Array(SESSION_MIN_TAKES).fill(86)), session(fresh(0), 0, [84, 85, 86]));
const pass = (st: ItemState) => itemPass(st, 60, TARGET);

describe('the margin: a first take clean at ≥ 1.2 × the target is the cold check', () => {
  it("the owner's pattern: 9 keys of a 2-octave HT scale, each clean at ♩133–160 on target ♩83, each on its own day — all pass", () => {
    const keys = [0, 7, 2, 9, 4, 11, 5, 10, 3];
    keys.forEach((k, d) => {
      const top = 133 + 3 * d;
      const st = session(fresh(k), d, [Math.round(0.85 * top), top, top, top]);
      // (each day's first take is already ≥ 1.2 × 83 = 99.6)
      expect(pass(st)).toMatchObject({ target: true, by: 'margin' });
    });
  });
  it('a first take under the margin on one day does not pass; neither do too few takes at target', () => {
    expect(pass(session(fresh(0), 0, [90, 95, 100])).target).toBe(false);
    expect(pass(session(fresh(0), 0, [140, 140])).target).toBe(PASS_TAKES <= 2);
  });
  it('under the cold rule the margin take must be the cold one (a warmed-up first clean take is not)', () => {
    let st = session(fresh(0), 0, [70]);
    // a later clean take that day at the margin is not the day's cold take
    st = session(st, 0, [MARGIN_SHARE * TARGET + 5, 110, 110].map(Math.round));
    expect(pass(st).target).toBe(false);
  });
  it('the normal rule still passes, over RECORD_MIN later sessions (and says so)', () => {
    expect(pass(passedC())).toMatchObject({ target: true, by: 'normal' });
  });
});

/** A declared warm-up take (By topic, owner Q42: the same item at 80 % before the measuring take). */
const warm = (st: ItemState, d: number, bpm: number, m = 0): ItemState => applyTake(st, metrics(true, bpm), bpm, dayAt(d, 17, m), undefined, { targetBpm: TARGET, kind: 'warm' }).state;

describe('L-149 follow-up: one light warm-up of the item does not spoil the cold take', () => {
  it('the margin on a day whose first take came after one light warm-up (no other day passes)', () => {
    // day 0 under the margin; day 1: one warm-up at ♩96, then ♩120 ×3
    const d0 = session(fresh(0), 0, [80, 82]);
    expect(pass(d0).target).toBe(false);
    const st = session(warm(d0, 1, 96), 1, [120, 120, 120]);
    expect(st.passLog!.find((x) => x.at === dayAt(1, 18, 0))).toMatchObject({ bpm: 120, wu: 96 });
    expect(pass(st)).toMatchObject({ target: true, by: 'margin' });
  });
  it('a warm-up above 85 % of the take, or two warm-ups, still spoil it', () => {
    const d0 = session(fresh(0), 0, [80, 82]);
    expect(pass(session(warm(d0, 1, 108), 1, [120, 120, 120])).target).toBe(false);
    expect(pass(session(warm(warm(d0, 1, 90, 0), 1, 96, 1), 1, [120, 120, 120])).target).toBe(false);
  });
  it('without a break since the last qualifying take the warm-up excuses nothing', () => {
    // a qualifying take at 17:30, the warm-up at 17:40, the take at 17:50: under 1 h since the last qualifying take
    let st = session(fresh(0), 0, [80, 82]);
    st = applyTake(st, metrics(true, 84), 84, dayAt(1, 17, 30), undefined, { targetBpm: TARGET, coldOk: true }).state;
    st = applyTake(st, metrics(true, 96), 96, dayAt(1, 17, 40), undefined, { targetBpm: TARGET, kind: 'warm' }).state;
    st = applyTake(st, metrics(true, 120), 120, dayAt(1, 17, 50), undefined, { targetBpm: TARGET, coldOk: true }).state;
    expect(st.passLog!.at(-1)!.wu).toBeUndefined();
  });
  it('the cold measurement series (learner rate) is unchanged: the warmed take is not added to it', () => {
    const d0 = session(fresh(0), 0, [80, 82]);
    const st = session(warm(d0, 1, 96), 1, [120]);
    expect(st.cold!.length).toBe(d0.cold!.length);
  });
});

describe('retention across keys of an exercise, by fingering group', () => {
  it('fingering groups from the scale tables; the accidentals for drills without one', () => {
    for (const k of [0, 7, 2, 9, 4]) expect(fingeringGroupOf(idOf(k), k)).toBe('white');
    expect(fingeringGroupOf(idOf(11), 11)).toBe('b-row');
    expect(fingeringGroupOf(idOf(5), 5)).toBe('f-row');
    // the flat keys share the left hand's row
    const flats = [10, 3, 8, 1].map((k) => fingeringGroupOf(idOf(k), k));
    expect(new Set(flats).size).toBe(1);
    expect(fingeringGroupOf(idOf(6), 6)).not.toBe(flats[0]);
    // harmonic minor: A E D G C are the white row
    for (const k of [9, 4, 2, 7, 0]) expect(fingeringGroupOf(`scales:scale:${k}:RL:harmonic:m`, k)).toBe('white');
    // a non-scale drill: 0–3 or 4+ accidentals
    expect(fingeringGroupOf('chords:triad:2:RL', 2)).toBe('acc:0-3');
    expect(fingeringGroupOf('chords:triad:4:RL', 4)).toBe('acc:4+');
    expect(fingeringGroupOf('chords:triad:9:RL:m', 9)).toBe('acc:0-3');
    expect(exerciseOf(idOf(7), 7)).toBe(exerciseOf(idOf(2), 2));
    expect(exerciseOf('x~fg:A', 0)).toBeNull();
  });

  it('after one key passed by the normal rule, a new key of the same group passes on its first day (by retention)', () => {
    const c = passedC();
    expect(pass(c).by).toBe('normal');
    const items: Record<string, ItemState> = { [c.itemId]: c };
    // G and D: one day each, first take under the margin
    for (const [k, d] of [[7, RECORD_MIN + 1], [2, RECORD_MIN + 2]] as const) {
      const from = retentionFor(items, idOf(k), k);
      // owner 2026-12-09: the source key's normal pass as a time, not a local day — the session's last counting take on
      // its RECORD_MIN-th check: day 0's first take is a measuring take already at the target here, and the measuring
      // path counts it, so that is day RECORD_MIN - 1
      expect(from).toBe(dayAt(RECORD_MIN - 1, 18, SESSION_MIN_TAKES - 1));
      const st = session(fresh(k), d, [84, 86, 88], from);
      expect(st.retainFrom).toBe(from);
      expect(pass(st)).toMatchObject({ target: true, by: 'retain' });
      items[st.itemId] = st;
    }
    // B is another fingering group: no retention from C
    expect(retentionFor(items, idOf(11), 11)).toBeUndefined();
    expect(pass(session(fresh(11), RECORD_MIN + 3, [84, 86, 88])).target).toBe(false);
  });

  it('a retained key never passes on the retention of a key that itself passed by retention or the margin', () => {
    const g = session(fresh(7), 0, [120, 133, 133]); // margin
    expect(pass(g).by).toBe('margin');
    expect(retentionFor({ [g.itemId]: g }, idOf(2), 2)).toBeUndefined();
  });

  it('retention never skips the cold check: under the cold rule the day needs a cold take at target', () => {
    const c = passedC();
    const from = retentionFor({ [c.itemId]: c }, idOf(7), 7)!;
    // the day's cold take is under the target (a slow first take), the later ones are warm
    const st = session(fresh(7), 3, [60, 84, 86, 88], from);
    expect(pass(st).target).toBe(false);
  });

  it('days before the exercise first passed do not count', () => {
    const g = session(fresh(7), 0, [84, 86, 88], '2026-11-25');
    expect(pass(g).target).toBe(false);
  });
});
