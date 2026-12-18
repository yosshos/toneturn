// Owner 2026-12-18 (D-flat major scale, piano, by key): the first take of the scale today ♩78 eighths, "timing, again" -
// the next take ♩60 quarters (62 % slower, the note value changed, maybe the passage shorter). The frozen tempo rule says a
// timing-only miss (every note right) costs one step at most - one mark, never over 5 % - in the note value it was played in.
// Cause: the key session's probe (a transfer probe on a scale known in another key) answered a miss with the right hand
// alone, then with the FRESH start (♩60 quarters); and three more places asked for a pulse of their own after a miss without
// the rule's floor - the cold check after a missed warm-up (back to the warm-up's miss, ♩60 -> ♩46), the warm-up redo and a
// variation's retake (both snapped DOWN a mark instead of "at or above"). One floor now stands under every pulse after a
// gentle miss (keyCoach.ts setPulse, KsState.guard), and the probe's retake is the same probe at the one drop.
// The real ladder, coach and a hand-made timing-only miss (right notes, a take far off the click) - as keySessionBMajor1206.
import { beforeEach, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { coachAfter, coachStart, coachTake, type CoachState, type CoachTake } from '../src/engine/drills/coach';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { bandOfBpm, setGradeTier, thresholds } from '../src/engine/drills/analyze';
import { DEFAULT_DRILL_SETTINGS, type ItemState, type TakeMetrics } from '../src/engine/drills/types';
import { keySessionLadder } from '../src/engine/drills/stages';
import type { FamilyDef } from '../src/engine/drills/generate';
import { missDrop } from '../src/engine/drills/keyCoach';
import { MISS_MAX } from '../src/engine/tempo/step';

const fams = families('piano');
const KEY = 1; // D-flat
const T0 = Date.parse('2026-12-18T08:00:00');
const yest = '2026-12-17T08:00:00.000Z';
const st = (itemId: string, bpm: number, stages: string[], last = yest): ItemState =>
  ({ ...newItem({ itemId, spec: { family: itemId.split(':')[0], kind: itemId.split(':')[1], key: Number(itemId.split(':')[2]), hands: itemId.split(':')[3] } } as never), itemId, cleanBpm: bpm, goalBpm: bpm, takes: 5, last, history: bpm ? [{ at: last, bpm, cv: 0.05 }] : [], stages }) as unknown as ItemState;
const book = (xs: ItemState[]): Record<string, ItemState> => Object.fromEntries(xs.map((x) => [x.itemId, x]));
/** The owner's scale: known in E (all of block A passed there, the probe passed), nothing yet in D-flat - the transfer probe. */
const transfer = () => book([st('scales:scale:4:R:o1', 120, ['A-1']), st('scales:scale:4:L:o1', 120, ['A-2']), st('scales:scale:4:RL:o1', 120, ['A-3']), st('scales:scale:4:RL:o2', 100, ['A-4'])]);
/** A learner whose scale in D-flat is done and whose broken thirds' speed stage stood at ♩`reached` yesterday: a warm-up first. */
const known = (reached: number) =>
  book([
    st(`scales:scale:${KEY}:R:o1`, 200, ['A-1']), st(`scales:scale:${KEY}:L:o1`, 200, ['A-2']), st(`scales:scale:${KEY}:RL:o1`, 200, ['A-3']),
    st(`scales:scale:${KEY}:RL:o2`, 200, ['A-4', 'A-6']), st(`scales:scale:${KEY}:RL:contrary:o2`, 200, ['A-5']), st(`scales:scale:${KEY}:RL:contrary:o1`, 200, ['A-5']),
    st(`k-sharm:hl-3b:${KEY}:R:o1:op0`, 120, ['B-1']), st(`k-sharm:hl-3b:${KEY}:L:o1:op0`, 120, ['B-2']),
    st(`k-sharm:hl-3b:${KEY}:R:op0`, reached, ['B-3']), st(`k-sharm:hl-3b:${KEY}:L:op0`, reached, ['B-4']), st(`k-sharm:hl-3b:${KEY}:RL:op0`, reached, ['B-HT']),
    st(`k-sharm:hl-3t:${KEY}:R:o1:op0`, reached, ['B-5']), st(`k-sharm:hl-3t:${KEY}:L:o1:op0`, reached, ['B-5']),
  ]);

const cleanM = (t: CoachTake): TakeMetrics => {
  const th = thresholds(bandOfBpm(t.drill, t.bpm));
  return { verdict: 'clean', bpm: t.bpm, nps: t.nps ?? 0, accuracy: 1, wrong: 0, missing: 0, timingMean: 0, timingSD: t.stage === 'free' ? null : 0.7 * th.sd, cvR: null, cvL: null, handsMean: null, handsAbs: null, chordSpread: null, velSD: null, velMean: null, bandHit: null, slope: null, r2: null, accentGap: null, hesitations: 0 } as unknown as TakeMetrics;
};
/** Timing only: every note right, the take far off the click ("timing not good"). */
const timingM = (t: CoachTake): TakeMetrics => ({ ...cleanM(t), verdict: 'not', worst: 2.2, timingSD: 3 * thresholds(bandOfBpm(t.drill, t.bpm)).sd, why: { en: 'timing', he: 'timing' } }) as unknown as TakeMetrics;
/** Real wrong notes: 60 % right. */
const wrongM = (t: CoachTake): TakeMetrics => ({ ...cleanM(t), verdict: 'not', accuracy: 0.6, wrong: 6, missing: 6 }) as unknown as TakeMetrics;

type Row = { item: string; code: string; per: number | null; bpm: number | null; nps: number; warm: boolean; cold: boolean; probe: boolean; vary: boolean; line: string; kind: 'clean' | 'timing' | 'wrong'; guardLeft: boolean };
/** One key session in D-flat: take n is graded by `kinds[n]` (default clean); a free-time take is always clean. */
function session(items: Record<string, ItemState>, kinds: ((n: number, t: CoachTake, rows: Row[]) => 'clean' | 'timing' | 'wrong') | Record<number, 'timing' | 'wrong'>, o: { tier?: number; noProbe?: boolean; max?: number } = {}): Row[] {
  const fam = keySessionLadder(fams, KEY, 'major', o.tier ?? 3, items, { instrument: 'piano', now: T0 }) as FamilyDef;
  let now = T0;
  let c: CoachState = coachStart(fam, items, 'fifths-up', now, o.noProbe ? { noProbe: true } : {});
  const rows: Row[] = [];
  for (let n = 0; n < (o.max ?? 14); n++) {
    const t = coachTake(fam, c, items, 'fifths-up', () => true);
    const kind = t.stage === 'free' ? 'clean' : typeof kinds === 'function' ? kinds(n, t, rows) : kinds[n] ?? 'clean';
    const m = kind === 'timing' ? timingM(t) : kind === 'wrong' ? wrongM(t) : cleanM(t);
    const d = t.drill;
    const s0 = items[d.itemId] ?? newItem(d);
    items[d.itemId] = t.stage === 'free' ? withStageTake(s0, 'free', m) : applyTake(s0, m, t.bpm, new Date(now).toISOString(), DEFAULT_DRILL_SETTINGS, { targetBpm: itemTargetBpm(d) }).state;
    now += 25_000;
    const nx = coachAfter(fam, c, t, m, items, 'fifths-up', now, () => true);
    for (const x of nx.items ?? []) items[x.itemId] = { ...(items[x.itemId] ?? x), stages: x.stages } as ItemState;
    rows.push({ item: d.itemId, code: t.stageInfo?.code ?? '', per: t.stage === 'free' ? null : (t.play?.per ?? null), bpm: t.stage === 'free' ? null : (t.play?.bpm ?? t.bpm), nps: t.nps ?? 0, warm: !!t.warm, cold: !!t.coldCheck, probe: !!t.probe, vary: !!t.variation, line: nx.line.en, kind, guardLeft: !!nx.state.ks?.guard });
    c = nx.state;
    if (nx.end) break;
  }
  return rows;
}
/** The one rule's lowest ♩ after a miss at `r`: the mark at or above the 5 % drop, in the take's note value. */
const oneDrop = (r: Row): number => Math.round((missDrop(r.nps, r.per ?? 1) * 60) / (r.per ?? 1));

beforeEach(() => setGradeTier(-1));

describe('the owner\'s replay: the transfer probe of the D-flat scale missed on timing alone', () => {
  it('the probe is taken again, the same exercise at one drop (before: the right hand alone)', () => {
    const rows = session(transfer(), { 0: 'timing' });
    const [a, b] = rows;
    expect(a).toMatchObject({ code: 'A-3', probe: true, per: 2 });
    // before: A-1 (the right hand alone) at the same ♩; now: the same probe, both hands, one octave, one mark under
    expect(b.item).toBe(a.item);
    expect(b.probe).toBe(true);
    expect(b.per).toBe(a.per);
    expect(b.bpm!).toBeLessThan(a.bpm!);
    expect(b.bpm!).toBeGreaterThanOrEqual(oneDrop(a));
    expect(a.bpm! - b.bpm!).toBeLessThanOrEqual(Math.ceil(a.bpm! * MISS_MAX) + 1);
  });
  it('a second timing miss: the right hand alone (the repeat), still the same note value and no lower than two drops', () => {
    const rows = session(transfer(), { 0: 'timing', 1: 'timing' });
    const [a, , c] = rows;
    expect(c.code).toBe('A-1');
    expect(c.per).toBe(a.per);
    expect(c.nps).toBeGreaterThanOrEqual(missDrop(missDrop(a.nps, 2), 2) - 1e-9);
  });
  it('three and four timing misses in a row: the first stage starts a notch under the last take, never ♩60 quarters (the fresh start)', () => {
    for (const ms of [[0, 1, 2], [0, 1, 2, 3]]) {
      const rows = session(transfer(), Object.fromEntries(ms.map((k) => [k, 'timing'])) as Record<number, 'timing'>);
      const first = rows[0];
      for (const r of rows.slice(0, ms.length + 2)) {
        expect(r.per, `${r.code} ♩${r.bpm}`).toBe(first.per);
        // (the whole chain of timing misses stays within three drops of the take it began at)
        expect(r.nps).toBeGreaterThanOrEqual(first.nps * (1 - MISS_MAX) ** 4 - 1e-6);
      }
    }
  });
  it('wrong notes keep their own bigger drop: two probe takes at 60 % right still restart from the fresh start', () => {
    const rows = session(transfer(), { 0: 'wrong', 1: 'wrong' });
    // (the right hand alone once, then the first stage at the fresh start: ♩60 quarters = 1.0 notes a second)
    expect(rows[1].code).toBe('A-1');
    expect(rows[1].nps).toBeCloseTo(rows[0].nps, 6);
    expect(rows[2].code).toBe('A-1');
    expect(rows[2].nps).toBeLessThanOrEqual(1.0 + 1e-9);
    expect(rows[2].per).toBe(1);
  });
});

describe('the warm-up, the cold check and a variation never drop more than the one rule\'s drop', () => {
  it('a missed warm-up take is redone on the mark at or above the 5 % drop (before: a mark lower)', () => {
    let at = -1;
    const rows = session(known(140), (n, t) => {
      if (at < 0 && t.warm) at = n;
      return n === at ? 'timing' : 'clean';
    }, { tier: 1, noProbe: true, max: 20 });
    expect(at).toBeGreaterThanOrEqual(0);
    const a = rows[at];
    const b = rows[at + 1];
    expect(a.warm).toBe(true);
    expect(b.item).toBe(a.item);
    expect(b.bpm!).toBeGreaterThanOrEqual(oneDrop(a));
    expect(b.bpm!).toBeLessThan(a.bpm!);
  });
  it('the take at last time\'s tempo missed after two missed warm-ups: one drop from it, not back to the warm-up\'s miss (before ♩60 -> ♩46)', () => {
    const rows = session(known(60), { 0: 'timing', 1: 'timing', 2: 'timing' }, { tier: 1 });
    const [w1, w2, cold, next] = rows;
    expect(w1.warm && w2.warm).toBe(true);
    expect(cold.cold).toBe(true);
    expect(cold.bpm!).toBeGreaterThan(w2.bpm!);
    expect(next.item).toBe(cold.item);
    expect(next.bpm!).toBeGreaterThanOrEqual(oneDrop(cold));
  });
  it('a missed variation take is retaken at the one drop (before: two marks under)', () => {
    let at = -1;
    const rows = session(transfer(), (n, t) => {
      if (at < 0 && t.variation) at = n;
      return n === at ? 'timing' : 'clean';
    }, { max: 12 });
    expect(at).toBeGreaterThan(0);
    const a = rows[at];
    const b = rows[at + 1];
    expect(a.vary).toBe(true);
    // (a variation's retake may move on to the plain item after its tries; it never plays slower than the one drop)
    expect(b.bpm).not.toBeNull();
    expect(b.nps).toBeGreaterThanOrEqual(missDrop(a.nps, a.per ?? 1) - 1e-9);
  });
});

describe('every first timing miss, wherever it falls in the session', () => {
  const FIX: [string, () => Record<string, ItemState>, boolean][] = [
    ['the transfer probe', transfer, false],
    ['a speed stage at ♩60', () => known(60), true],
    ['a speed stage at ♩98', () => known(98), true],
    ['a speed stage at ♩140', () => known(140), true],
  ];
  for (const [name, fx, noProbe] of FIX)
    for (const tier of [1, 3, 5])
      it(`${name}, Level ${tier}: the next take is the same exercise, no more than one drop under, the same note value`, () => {
        let checked = 0;
        for (let k = 0; k < 14; k++) {
          const rows = session(fx(), { [k]: 'timing' }, { tier, noProbe });
          const a = rows[k];
          const b = rows[k + 1];
          if (!a || !b || a.bpm === null) continue;
          checked++;
          const why = `miss at take ${k}: ${a.code} ${a.item} ♩${a.bpm}/${a.per} -> ${b.item} ♩${b.bpm}/${b.per} (${a.line})`;
          expect(b.item, why).toBe(a.item);
          expect(b.bpm, why).not.toBeNull();
          // (the note value: eighths stay eighths; the one swap is the triplet feel and back, at the same speed)
          expect(a.per === b.per || (a.per! >= 2 && b.per! >= 2), why).toBe(true);
          expect(b.nps, why).toBeGreaterThanOrEqual(a.nps * (1 - MISS_MAX) - 0.02);
          // (the floor is read inside the one take only: it is never stored)
          expect(a.guardLeft, why).toBe(false);
        }
        expect(checked).toBeGreaterThan(5);
      }, 120_000);
});

describe('real wrong notes still drop more', () => {
  it('a plain stage take at 60 % right: two marks, under the gentle floor', () => {
    const items = known(98);
    const base = session(structuredClone(items), {}, { tier: 1, noProbe: true });
    const k = base.findIndex((r) => !r.warm && !r.cold && !r.probe && !r.vary && r.bpm !== null);
    expect(k).toBeGreaterThanOrEqual(0);
    const rows = session(structuredClone(items), { [k]: 'wrong' }, { tier: 1, noProbe: true });
    const a = rows[k];
    const b = rows[k + 1];
    expect(a.kind).toBe('wrong');
    expect(b.item).toBe(a.item);
    expect(b.bpm!).toBeLessThan(oneDrop(a));
  });
});
