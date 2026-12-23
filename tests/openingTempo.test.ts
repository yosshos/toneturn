// Owner 2026-12-22 (23:19 and 23:22): "triads on every degree", triplets, right hand (written start ♩50, target ♩90) opened at ♩30,
// 1.5 notes a second, was played clean, and opened at ♩30 again the next time — for a learner with Hanon No. 6 hands together
// at 4.6 notes a second in each hand and scales hands together at ♩133–160. Two holes in the one start rule (tempo/firstTempo.ts):
// the item had never been judged by what he plays elsewhere, and "a notch under the tempo reached" (0.9 × 30, the floor 30)
// met its own floor. The rules here:
//   O1 plain finger work opens where similar items say (notes a second over its complexity), never under its written start
//      when that evidence is well over it, never over FRESH_MAX_SHARE of its target;
//   O2 a clean take under the written start moves the next opening up;
//   O3 without such evidence nothing changes, and a missed item is never raised;
//   O4 the sweep: with his evidence no line exercise of Levels 0–3 opens under its written start (eased only by the accidentals
//      and thumb crossings met for the first time).
// OPENING_PRINT=1 prints the list.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import FX from './fixtures/fingersReplay1222.json';
import { families, firstSpecDrill, targetBpmOf } from '../src/engine/drills/plan';
import { contentTier } from '../src/engine/contentTier';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { newItem } from '../src/engine/drills/ladder';
import { lineWork, startBpm } from '../src/engine/tempo/firstTempo';
import { complexityOf } from '../src/engine/tempo/complexity';
import { FRESH_MAX_SHARE } from '../src/engine/tempo/start';
import type { Drill, ItemState, TakeMetrics } from '../src/engine/drills/types';
import { stepStart } from '../src/engine/drills/stepSession';
import { coachAfter, coachStart, coachTake } from '../src/engine/drills/coach';
import { subOf } from '../src/engine/subAreas';

const PRINT = !!process.env.OPENING_PRINT;
const HIS = (FX as unknown as { items: Record<string, ItemState> }).items;
const T = Date.parse('2026-12-22T21:19:00Z');
const P = families('piano');
const sharm = P.find((f) => f.id === 'k-sharm')!;
const ta = (() => {
  for (const l of sharm.levels)
    for (let i = 0; i < l.specs.length; i++) {
      const d = firstSpecDrill(l, i, 'fifths-up')!;
      if (d.itemId === 'k-sharm:hl-ta:0:R:op0') return { l, d };
    }
  throw new Error('hl-ta not found');
})();
const TGT = targetBpmOf(ta.l, ta.d);
/** The item as it stood: clean at ♩30 two days before. */
const at30: ItemState = { ...newItem(ta.d), takes: 4, cleanBpm: 30, last: '2026-12-20T09:33:24.469Z', history: [{ at: '2026-12-20T09:31:41.204Z', bpm: 30, cv: 0.03 }] };
const nps = (d: Drill, bpm: number) => (bpm * notesPerBeat(d)) / 60;

describe('the owner’s triads on every degree', () => {
  it('O1: never played, it opens from his scales and Hanon, not at 1.5 notes a second', () => {
    const b = startBpm(HIS, ta.d, TGT, T, { level: 0 });
    if (PRINT) console.log(`hl-ta fresh: ♩${startBpm({}, ta.d, TGT, T, { level: 0 })} without evidence, ♩${b} with his (${nps(ta.d, b).toFixed(2)} notes a second)`);
    expect(b).toBeGreaterThanOrEqual(ta.d.startBpm);
    expect(b).toBeLessThanOrEqual(Math.round(FRESH_MAX_SHARE * TGT));
  });
  it('O1: the clean take at ♩30 does not hold it there', () => {
    const b = startBpm({ ...HIS, [ta.d.itemId]: at30 }, ta.d, TGT, T, { level: 0 });
    expect(b).toBeGreaterThanOrEqual(ta.d.startBpm);
  });
  it('O1: the gap named in the level bar opens the step’s own session at that tempo, and goes on from there', () => {
    const go = (items: Record<string, ItemState>) => {
      const s = stepStart(ta.l, { levelId: ta.l.id, key: 0, minor: false, hand: 'R', itemId: ta.d.itemId }, 'fifths-up')!;
      const c0 = coachStart(sharm, items, 'fifths-up', T, { skilled: true, gate: 'piano', spiral: true, startKey: s.key, startStep: s.levelId, startSpec: s.spec, subW: { [subOf(ta.l.id)!]: 0 } });
      const t = coachTake(sharm, c0, items, 'fifths-up');
      // (its warm-up first when it is known: the take after it is the opening)
      const w = t.warm ? coachTake(sharm, coachAfter(sharm, c0, t, { verdict: 'clean', bpm: t.bpm, nps: nps(t.drill, t.bpm), accuracy: 1, wrong: 0, missing: 0, hesitations: 0, timingSD: 15 } as unknown as TakeMetrics, items, 'fifths-up', T + 40_000).state, items, 'fifths-up') : t;
      return { t, w };
    };
    const known = go({ ...HIS, [ta.d.itemId]: at30 });
    expect(known.t.drill.itemId).toBe(ta.d.itemId);
    expect(known.w.drill.itemId).toBe(ta.d.itemId);
    if (PRINT) console.log(`gap hl-ta: ${known.t.warm ? `warm-up ♩${known.t.bpm}, then ` : ''}♩${known.w.bpm}`);
    expect(known.w.stage).toBeNull();
    expect(known.w.bpm).toBeGreaterThanOrEqual(ta.d.startBpm);
    // never played: its free take first (rubato, then tempo), planned at the same opening
    const fresh = go(HIS);
    expect(fresh.t.stage).toBe('free');
    expect(fresh.t.bpm).toBeGreaterThanOrEqual(ta.d.startBpm);
  });
  it('O2: with no evidence elsewhere, a clean first take at ♩30 opens the next session higher, and so on up to the written start', () => {
    let b = 30;
    for (let k = 0; k < 12; k++) {
      const at = new Date(T + k * 86_400_000).toISOString();
      const next = startBpm({ [ta.d.itemId]: { ...at30, cleanBpm: b, last: at, history: [{ at, bpm: b, cv: 0.03 }] } }, ta.d, TGT, T + k * 86_400_000 + 3_600_000, { level: 0 });
      if (b >= ta.d.startBpm - 0.5) break;
      expect(next, `after a clean ♩${b}`).toBeGreaterThan(b);
      b = next;
    }
    expect(b).toBeGreaterThanOrEqual(ta.d.startBpm - 0.5);
  });
  it('O3: a missed take, a goal lowered by misses: the notch under, whatever is played elsewhere', () => {
    const missed = { ...at30, fails: 1, failsAt: { day: '2026-12-22', bpm: 34 } } as ItemState;
    expect(startBpm({ ...HIS, [ta.d.itemId]: missed }, ta.d, TGT, T)).toBe(30);
    expect(startBpm({ ...HIS, [ta.d.itemId]: { ...at30, goalBpm: 36 } }, ta.d, TGT, T)).toBe(30);
  });
});

describe('O4: every piano item of Levels 0–3, opened with his evidence', () => {
  it('no line exercise opens under its written start; the ones under 2.5 notes a second are named with their target', () => {
    const under: string[] = [];
    const slow: string[] = [];
    let n = 0;
    let before = { under: 0, slow: 0 };
    for (const f of P)
      for (const l of f.levels) {
        const t = contentTier(l.id);
        if (t === null || t > 3) continue;
        l.specs.forEach((_, i) => {
          const d = firstSpecDrill(l, i, 'fifths-up');
          if (!d || d.untimed || d.rubatoOnly || HIS[d.itemId]) return;
          const tgt = targetBpmOf(l, d);
          n++;
          // (the level this material is offered at; the evidence raises it)
          const old = startBpm({}, d, tgt, T, { level: t });
          const now = startBpm(HIS, d, tgt, T, { level: t });
          if (old < d.startBpm - 0.5) before.under++;
          if (nps(d, old) < 2.5) before.slow++;
          expect(now, d.itemId).toBeGreaterThanOrEqual(old);
          const tag = `${d.itemId} (level ${t}) ♩${old} → ♩${now} (${nps(d, old).toFixed(2)} → ${nps(d, now).toFixed(2)} notes a second), written ♩${d.startBpm}, target ♩${tgt}${lineWork(d) ? '' : ', not a line'}`;
          const c = complexityOf(d, { newFingering: true });
          if (now < d.startBpm - 0.5) (lineWork(d) && now < Math.round(d.startBpm / Math.exp(c.acc + c.cross)) ? under.push(tag) : 0), PRINT && console.log(`UNDER ${tag}`);
          if (nps(d, now) < 2.5) slow.push(tag), PRINT && console.log(`SLOW ${tag}`);
        });
      }
    if (PRINT) console.log(`OPEN ${n} items: under the written start ${before.under} before, line exercises under it now ${under.length}; under 2.5 notes a second ${before.slow} → ${slow.length}`);
    expect(n).toBeGreaterThan(100);
    expect(under).toEqual([]);
    // plain finger work under 2.5 notes a second only when its own target is slow (FRESH_MAX_SHARE of it, or its written start)
    expect(slow.filter((x) => !x.includes('not a line')).filter((x) => { const m = /→ ♩(\d+) .*written ♩([\d.]+), target ♩(\d+)/.exec(x)!; return Number(m[1]) < Math.min(Number(m[2]), FRESH_MAX_SHARE * Number(m[3])) - 1; })).toEqual([]);
  }, 600_000);
});
