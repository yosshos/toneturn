// SPEC-BADGES §12.3 / §12.8: D09 Combinations and D10 Rule Plus, read from the one combination record engine (VAR / VL
// item records): conjunctive clean takes, fully measured only (A-VAR-B-2), mastery for IV (VL §5.4, cumulative), never
// a test / warm-up / "Slower" take (B12), Rule Plus III held back (Q-B14-1), and the same dates on every device (B10).
import { describe, expect, it } from 'vitest';
import { applyTake } from '../src/engine/drills/ladder';
import { NOT_MIC } from '../src/engine/drills/axisGrade';
import { STAGE_FAMILY } from '../src/engine/improv/stageLadder';
import { BADGE_BY_ID, CATALOGUE_VIEW, RULE_PLUS_III_OPEN } from '../src/engine/badgeCatalog';
import { evaluateBadges } from '../src/engine/badgeEngine';
import { NO_SOCIAL } from '../src/engine/badgeTypes';
import { BASE, S, NOW, V, cleanAt, combo, day, earnedOf, evalOf, item, keysOf, metrics, withItems } from './badgeV14Fixtures';

describe('D09 Combinations', () => {
  it('I–III on 2 / 3 / 4-axis clean takes, dated by the earliest qualifying first clean take', () => {
    const two = cleanAt(combo(V.stacc, V.cresc), day(2));
    const three = cleanAt(combo(V.stacc, V.cresc, V.swing), day(4));
    const four = cleanAt(combo(V.stacc, V.cresc, V.swing, V.pedal), day(6));
    expect(keysOf([two]).filter((k) => k.startsWith('D09'))).toEqual(['D09:keys#1']);
    const all = [two, three, four];
    expect(earnedOf(all, 'D09:keys#1')?.at).toBe(day(2));
    expect(earnedOf(all, 'D09:keys#2')?.at).toBe(day(4));
    expect(earnedOf(all, 'D09:keys#3')?.at).toBe(day(6));
    expect(earnedOf(all, 'D09:keys#3')?.fact.n).toBe(4);
    expect(earnedOf(all, 'D09:keys#3')?.ev).toBe(`item:${four.itemId}@${day(6)}`);
    // a 3-axis clean take crosses I and II at once
    expect(keysOf([three]).filter((k) => k.startsWith('D09'))).toEqual(['D09:keys#1', 'D09:keys#2']);
  });
  it('a single-axis item is no combination', () => {
    expect(keysOf([cleanAt(combo(V.stacc), day(2))]).some((k) => k.startsWith('D09'))).toBe(false);
  });
  it('conjunctive: a 3-axis take with one axis missed is not clean and gives nothing', () => {
    let st = item(combo(V.stacc, V.cresc, V.swing), { takes: 0 });
    const axes = [
      { axis: 'artic', value: 'staccato', ok: true, n: 1, sev: 0, line: { en: '', he: '' } },
      { axis: 'loud-shape', value: 'cresc', from: 'p', ok: false, n: 1, sev: 1, line: { en: '', he: '' } },
      { axis: 'swing', value: 'triplet', ok: true, n: 1, sev: 0, line: { en: '', he: '' } },
    ];
    st = applyTake(st, metrics({ verdict: 'retry', axes } as never), 60, day(3)).state;
    expect(st.firstClean).toBeUndefined();
    expect(keysOf([st]).some((k) => k.startsWith('D09'))).toBe(false);
  });
  it('A-VAR-B-2: a mic take with an unmeasured suffix axis writes no firstClean (its per-axis credit only)', () => {
    const axes = [
      { axis: 'loud-shape', value: 'cresc', from: 'p', ok: true, n: 1, sev: 0, line: { en: '', he: '' } },
      { axis: 'accent', value: 'every-4', ok: false, n: 0, sev: 0, line: NOT_MIC },
    ];
    const st = applyTake(item(combo(V.cresc, V.acc), { takes: 0 }), metrics({ axes } as never), 60, day(3)).state;
    expect(st.firstClean).toBeUndefined();
    expect(st.ax?.['x:lshape-cresc-p']).toBeDefined();
    // every graded axis measured: dated
    const full = applyTake(item(combo(V.cresc, V.acc), { takes: 0 }), metrics({ axes: axes.map((a) => ({ ...a, ok: true, n: 1 })) } as never), 60, day(3)).state;
    expect(full.firstClean?.at).toBe(day(3));
  });
  it('B12: a test take, a warm-up or a "Slower" take writes no firstClean, so it gives nothing', () => {
    const id = combo(V.stacc, V.cresc);
    for (const opts of [{ test: true as const }, { kind: 'warm' as const }, { own: 'slow' as const }]) {
      const st = applyTake(item(id, { takes: 0 }), metrics(), 60, day(3), undefined, opts).state;
      expect(st.firstClean, JSON.stringify(opts)).toBeUndefined();
      expect(keysOf([st]).some((k) => k.startsWith('D09'))).toBe(false);
    }
  });
  it('IV needs a mastered ≥ 3-axis combination (VL §5.4: ≥ 0.95 × the ceiling in 2 sessions ≥ 2 h apart) and III held', () => {
    const base = item(BASE, { cleanBpm: 100, history: [{ at: day(1, 8), bpm: 100, cv: 0 }, { at: day(1, 12), bpm: 100, cv: 0 }] });
    const mastered = cleanAt(combo(V.stacc, V.cresc, V.swing), day(3, 9), 60, { cleanBpm: 96, history: [{ at: day(3, 9), bpm: 60, cv: 0 }, { at: day(4, 9), bpm: 96, cv: 0 }, { at: day(5, 9), bpm: 96, cv: 0 }] });
    // mastered, but III (a 4-axis clean take) not held: no IV
    expect(keysOf([base, mastered]).filter((k) => k.startsWith('D09'))).toEqual(['D09:keys#1', 'D09:keys#2']);
    const four = cleanAt(combo(V.stacc, V.cresc, V.swing, V.pedal), day(2));
    expect(earnedOf([base, mastered, four], 'D09:keys#4')?.at).toBe(day(5, 9));
    // a combination clean at ≥ 0.95 × ceiling in only one session is not mastered
    const once = { ...mastered, history: mastered.history.slice(0, 2) };
    expect(keysOf([base, once, four])).not.toContain('D09:keys#4');
  });
  it("IV's date is never earlier than III's (cumulative)", () => {
    const base = item(BASE, { cleanBpm: 100, history: [{ at: day(1, 8), bpm: 100, cv: 0 }] });
    const mastered = cleanAt(combo(V.stacc, V.cresc, V.swing), day(3, 9), 96, { cleanBpm: 96, history: [{ at: day(3, 9), bpm: 96, cv: 0 }, { at: day(4, 9), bpm: 96, cv: 0 }] });
    const lateFour = cleanAt(combo(V.stacc, V.cresc, V.swing, V.pedal), day(9));
    const e = evalOf([base, mastered, lateFour]);
    expect(e.earned.find((x) => x.key === 'D09:keys#3')?.at).toBe(day(9));
    expect(e.earned.find((x) => x.key === 'D09:keys#4')?.at).toBe(day(9));
  });
  it('guitar and bass offer I · II only (their axis supply); B11 sees ordinal tiers within the supply', () => {
    const d09 = BADGE_BY_ID.get('D09')!;
    expect((d09.tiers as Record<string, number[]>).guitar).toEqual([1, 2]);
    expect((d09.tiers as Record<string, number[]>).bass).toEqual([1, 2]);
    for (const c of ['keys', 'drums', 'guitar', 'bass'] as const) expect(Math.max(...(d09.tiers as Record<string, number[]>)[c])).toBeLessThanOrEqual(d09.supply!(CATALOGUE_VIEW, c) as number);
  });
  it('Next up: shown once a combination of the next size was played, and never names a number bar', () => {
    const played = item(combo(V.stacc, V.cresc, V.swing), { takes: 2 });
    const two = cleanAt(combo(V.stacc, V.cresc), day(2));
    const n = evalOf([two, played]).next.find((x) => x.def.id === 'D09');
    expect(n?.tier).toBe(2);
    expect(n?.remains).toEqual({ n: 3, unit: 'together' });
    expect(n!.into).toBeLessThanOrEqual(0.92);
    // never played at that size: no row
    expect(evalOf([two]).next.find((x) => x.def.id === 'D09')).toBeUndefined();
  });
});

describe('D10 Rule Plus', () => {
  const stage = `${STAGE_FAMILY}:blues:0:RL`;
  it('rule + 1 / + 2, counted besides the main rule; a second rule counts, and so does an axis', () => {
    const plus1 = cleanAt(`${stage}:con-steps:con-density`, day(2));
    const plus2 = cleanAt(`${stage}:con-steps:con-density:x-swing-triplet`, day(4));
    const e = evalOf([plus1, plus2]);
    expect(e.earned.find((x) => x.key === 'D10:keys#1')?.at).toBe(day(2));
    expect(e.earned.find((x) => x.key === 'D10:keys#2')?.at).toBe(day(4));
    expect(e.earned.find((x) => x.key === 'D10:keys#1')?.fact.rule).toBe('steps');
    // the main rule alone is no Rule Plus
    expect(keysOf([cleanAt(`${stage}:con-steps`, day(2))]).some((k) => k.startsWith('D10'))).toBe(false);
  });
  it('a constraint item never counts toward Combinations', () => {
    expect(keysOf([cleanAt(`${stage}:con-steps:x-swing-triplet:x-artic-staccato`, day(2))]).some((k) => k.startsWith('D09'))).toBe(false);
  });
  it('III (rule + 3) is absent from the shelf, Next up and B11 while Q-B14-1 holds', () => {
    expect(RULE_PLUS_III_OPEN).toBe(false);
    const plus3 = cleanAt(`${stage}:con-steps:con-density:con-arpeggio:con-duty-chrom`, day(2));
    const e = evalOf([plus3]);
    expect(e.earned.filter((x) => x.def.id === 'D10').map((x) => x.key)).toEqual(['D10:keys#1', 'D10:keys#2']);
    expect(e.next.some((x) => x.def.id === 'D10' && x.tier === 3)).toBe(false);
    const d10 = BADGE_BY_ID.get('D10')!;
    expect(d10.tiers).toEqual([1, 2]);
    expect(d10.instances!({} as never)).toEqual(['keys', 'guitar', 'bass']);
    expect(d10.supply!(CATALOGUE_VIEW, 'keys')).toBe(2);
  });
});

describe('tier dates (B10)', () => {
  it('two devices with the same items give the same dates, whatever the order', () => {
    const items = [cleanAt(combo(V.stacc, V.cresc), day(2)), cleanAt(combo(V.stacc, V.cresc, V.swing), day(4)), cleanAt(`${STAGE_FAMILY}:blues:0:RL:con-steps:con-density`, day(5))];
    const a = evaluateBadges(withItems(items), S, NO_SOCIAL, NOW).earned.map((e) => [e.key, e.at] as const);
    const b = evaluateBadges(withItems([...items].reverse()), S, NO_SOCIAL, new Date('2027-01-03T08:00:00Z')).earned.map((e) => [e.key, e.at] as const);
    expect(new Map(b)).toEqual(new Map(a));
  });
});
