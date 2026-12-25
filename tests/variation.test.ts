// Owner 2026-12-06 (the variation layer, variation.ts): the rules of pickVariation, the shape → lick table, the
// expression values a drill takes (expr.ts), the first tempo of a variation (through tempoRule), and the demo playing the dynamics it asks for.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { newItem } from '../src/engine/drills/ladder';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { exprCandidates, materialOf, withExpr, type ExprValue } from '../src/engine/drills/expr';
import { VARY_SHARE, varyNps } from '../src/engine/tempo/step';
import { demoTimeline, DEMO_LEGATO, DEMO_STACCATO } from '../src/engine/demoTimeline';
import { gradeAxes } from '../src/engine/drills/axisGrade';
import { lickDrill, lickStepsFor, LICK_STEPS, nextLickStep, firstSwingAt, pickVariation, swingFirst, VARY_GAP, varyAcquired, varyFirst, varyHash, varyMark, varyNote, type VaryCtx } from '../src/engine/drills/variation';
import type { Drill, DrillSpec, ItemState } from '../src/engine/drills/types';

const gen = (s: Partial<DrillSpec>): Drill => generate({ key: 8, tempo: 60, ...s } as DrillSpec);
const thirds = gen({ family: 'k-sharm', kind: 'hl-3b', hands: 'R', option: 0 } as Partial<DrillSpec>);
const triads = gen({ family: 'k-sharm', kind: 'hl-ta', hands: 'R', option: 0 } as Partial<DrillSpec>);
const sevenths = gen({ family: 'k-sharm', kind: 'hl-7a', hands: 'R', option: 7, minor: true } as Partial<DrillSpec>);
const scale = gen({ family: 'scales', kind: 'scale', hands: 'RL', octaves: 2 } as Partial<DrillSpec>);
const blockTriads = gen({ family: 'k-sharm', kind: 'hl-tb', hands: 'R', option: 0 } as Partial<DrillSpec>);

const take = { kind: 'main' as const, stage: null, stageInfo: { kind: 'speed' as const } };
const X = (d: Drill, v: ExprValue): Drill => withExpr(d, [v], materialOf(d))!;
const base: VaryCtx = { itemId: thirds.itemId, hist: ['straight'], had: { expr: 0, lick: 0 }, seed: 1, expr: [{ axis: 'loud-shape', value: 'hairpin', from: 'p' }, { axis: 'loud', value: 'p' }, { axis: 'artic', value: 'staccato' }], lick: LICK_STEPS['3'].main![0], take, acquired: true };

describe('the shape → lick table', () => {
  it('3rds, triads, 7ths (major / harmonic minor): lick 1, 2, 3 into that shape', () => {
    expect(lickStepsFor(thirds).map((s) => [s.level, s.n])).toEqual([['k-keylick-2', 1], ['k-keylick-6', 2], ['k-keylick-10', 3]]);
    expect(lickStepsFor(triads).map((s) => s.level)).toEqual(['k-keylick-3', 'k-keylick-7', 'k-keylick-11']);
    expect(lickStepsFor(sevenths).map((s) => s.level)).toEqual(['k-keylick-4', 'k-keylick-8', 'k-keylick-12']);
  });
  it('the Aeolian, the modes, melodic minor have their own rows; the Harris scales, block shapes and other hands none', () => {
    expect(lickStepsFor(gen({ family: 'k-sharm', kind: 'hl-ta', hands: 'R', option: 5 } as Partial<DrillSpec>)).map((s) => s.level)).toEqual(['k-keylick-16', 'k-keylick-17', 'k-keylick-18']);
    expect(lickStepsFor(gen({ family: 'k-sharm', kind: 'hl-7a', hands: 'R', option: 1 } as Partial<DrillSpec>)).map((s) => s.level)).toEqual(['k-keylick-19']);
    expect(lickStepsFor(gen({ family: 'k-sharm', kind: 'hl-3b', hands: 'R', option: 1 } as Partial<DrillSpec>))).toEqual([]);
    expect(lickStepsFor(gen({ family: 'k-sharm', kind: 'hl-ta', hands: 'R', option: 8 } as Partial<DrillSpec>)).map((s) => s.n)).toEqual([1, 2]);
    expect(lickStepsFor(gen({ family: 'k-sharm', kind: 'hl-7a', hands: 'R', option: 9 } as Partial<DrillSpec>))).toEqual([]);
    expect(lickStepsFor(blockTriads)).toEqual([]);
    expect(lickStepsFor(scale)).toEqual([]);
  });
  it('every step of the table builds a real k-keylick item in the same key and scale, both directions', () => {
    for (const d of [thirds, triads, sevenths])
      for (const st of lickStepsFor(d))
        for (const dir of ['up', 'down'] as const) {
          const x = lickDrill(d, st, dir);
          expect(x, `${d.itemId} ${st.level} ${dir}`).toBeDefined();
          expect(x!.drill.spec.family).toBe('k-keylick');
          expect(x!.drill.spec.key).toBe(8);
          expect((x!.drill.spec.option ?? 0) % 100).toBe((d.spec.option ?? 0) % 100);
          expect(x!.drill.spec.kind.endsWith(`-${dir}`)).toBe(true);
          expect(x!.level.id).toBe(st.level);
        }
  });
  it('A♭ major triads, lick 1 up: a half step below each root, then the triad (the owner\'s rule)', () => {
    const x = lickDrill(triads, LICK_STEPS.t.main![0], 'up')!;
    const ps = x.drill.notes.slice(0, 8).map((n) => n.pitch);
    // G - A♭ C E♭, A - B♭ D♭ F (B♭ minor)
    expect(ps.map((p, i) => (i % 4 === 0 ? ps[i + 1] - p : 0)).filter((_, i) => i % 4 === 0)).toEqual([1, 1]);
    expect([ps[2] - ps[1], ps[3] - ps[2]]).toEqual([4, 3]);
    expect([ps[6] - ps[5], ps[7] - ps[6]]).toEqual([3, 4]);
  });
  it('lick 1 first, then 2, then 3 as each is played clean', () => {
    const items: Record<string, ItemState> = {};
    expect(nextLickStep(thirds, items)!.n).toBe(1);
    const l1 = lickDrill(thirds, LICK_STEPS['3'].main![0], 'down')!.drill;
    items[l1.itemId] = { ...newItem(l1), cleanBpm: 60 };
    expect(nextLickStep(thirds, items)!.n).toBe(2);
    const l2 = lickDrill(thirds, LICK_STEPS['3'].main![1], 'up', 1)!.drill;
    items[l2.itemId] = { ...newItem(l2), cleanBpm: 60 };
    expect(nextLickStep(thirds, items)!.n).toBe(3);
  });
});

describe('the expression values a drill takes', () => {
  it('single-line material: the scale, broken 3rds and arpeggiated triads take a shape; an accent every 4th never on a 3-group', () => {
    const at = (d: Drill, w = 8) => exprCandidates(d, { W: () => w }).map((v) => `${v.axis}:${v.value}`);
    expect(at(scale).length).toBeGreaterThanOrEqual(4);
    expect(at(thirds)).toContain('loud-shape:cresc');
    expect(at(triads)).toContain('loud:p');
    // a cross-accent (every 4th on a 3-group) never below L7 (the audit, owner 2026-12-14)
    expect(at(triads, 6)).not.toContain('accent:every-4');
  });
  it('a combination is its own item, with its axes as the goal', () => {
    const d = X(thirds, { axis: 'loud-shape', value: 'cresc', from: 'p' });
    expect(d.itemId).toBe(`${thirds.itemId}:x-lshape-cresc-p`);
    expect(d.goal.expr?.[0].value).toBe('cresc');
  });
});

describe('pickVariation', () => {
  it('never after an ineligible take: coordination stage, free time, warm-up, cold check, challenge, probe, closing, off, not acquired', () => {
    expect(pickVariation(base)).not.toBeNull();
    const bad: Partial<VaryCtx>[] = [
      { take: { ...take, stageInfo: { kind: 'coord' } } },
      { take: { ...take, stage: 'free' } },
      { take: { ...take, warm: true } },
      { take: { ...take, loose: true } },
      { take: { ...take, coldCheck: true } },
      { take: { ...take, challenge: true } },
      { take: { ...take, probe: true } },
      { take: { ...take, kind: 'warmup' } },
      { take: { ...take, kind: 'lead' } },
      { take: { ...take, stageInfo: { kind: 'speed', closing: true } } },
      { take: { ...take, variation: true } },
      { off: true },
      { acquired: false },
    ];
    for (const b of bad) expect(pickVariation({ ...base, ...b }), JSON.stringify(b)).toBeNull();
  });
  it("an item's first visit is straight; two varied visits in a row → straight; at least VARY_GAP plain takes between variations", () => {
    expect(pickVariation({ ...base, hist: [] })).toBeNull();
    expect(pickVariation({ ...base, hist: ['straight', 'x:lshape-cresc-p', 'lick:k-keylick-2:1'] })).toBeNull();
    expect(pickVariation({ ...base, since: VARY_GAP - 1 })).toBeNull();
    expect(pickVariation({ ...base, since: VARY_GAP })).not.toBeNull();
  });
  it('the session meets the lick first, then dynamics; never the same variation twice in a row', () => {
    expect(pickVariation(base)).toMatchObject({ kind: 'lick' });
    expect(pickVariation({ ...base, had: { expr: 0, lick: 1 } })).toMatchObject({ kind: 'expr' });
    expect(pickVariation({ ...base, lick: null })).toMatchObject({ kind: 'expr' });
    // the lick just played: the next visit is an expression take (not had yet)
    expect(pickVariation({ ...base, hist: ['straight', 'lick:k-keylick-2:1'] })).toMatchObject({ kind: 'expr' });
    for (let seed = 0; seed < 40; seed++) {
      const v = pickVariation({ ...base, seed, hist: ['straight', 'x:lshape-hairpin-p'], had: { expr: 1, lick: 1 } });
      expect(varyMark(v)).not.toBe('x:lshape-hairpin-p');
    }
  });
  it('after the first of each: a draw from straight, an expression take and the lick — deterministic, all three reached', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 60; seed++) {
      const ctx = { ...base, seed, hist: ['straight', 'straight'], had: { expr: 1, lick: 1 } };
      const v = pickVariation(ctx);
      expect(varyMark(pickVariation(ctx))).toBe(varyMark(v));
      seen.add(v ? v.kind : 'straight');
    }
    expect([...seen].sort()).toEqual(['expr', 'lick', 'straight']);
    expect(varyHash('a')).toBe(varyHash('a'));
  });
  it('no expression value and no lick for the item: always straight', () => {
    expect(pickVariation({ ...base, expr: [], lick: null })).toBeNull();
  });
});

describe('the memory and the first tempo', () => {
  it('a take of another item opens a new visit (straight until decided); clean pulsed takes count', () => {
    let m = varyNote(undefined, 'a', true);
    m = varyNote(m, 'a', true);
    m = varyNote(m, 'b', false);
    m = varyNote(m, 'a', true);
    expect(m.items.a.hist).toEqual(['straight', 'straight']);
    expect(m.items.a.clean).toBe(3);
    expect(m.items.b.hist).toEqual(['straight']);
  });
  it('acquired: a clean day before today, or 2 clean pulsed takes this session', () => {
    const now = Date.parse('2026-12-07T08:00:00');
    expect(varyAcquired(undefined, 1, now)).toBe(false);
    expect(varyAcquired(undefined, 2, now)).toBe(true);
    expect(varyAcquired({ ...newItem(thirds), history: [{ at: '2026-12-06T10:00:00Z', bpm: 80, cv: 0 }] }, 0, now)).toBe(true);
    expect(varyAcquired({ ...newItem(thirds), history: [{ at: '2026-12-06T10:00:00Z', bpm: 80, cv: 0, kind: 'warm' }] }, 0, now)).toBe(false);
  });
  it('a lick or an organisation axis: min(0.85 × the straight speed, the re-entry speed); a fresh lick at its own start', () => {
    expect(VARY_SHARE).toBe(0.85);
    expect(varyNps(4, 3)).toBe(3);
    expect(varyNps(4)).toBeCloseTo(3.4, 9);
    const st = LICK_STEPS['3'].main![0];
    const lick = lickDrill(thirds, st, 'up')!.drill;
    expect(varyFirst(lick, { kind: 'lick', step: st }, 6, {})).toBeCloseTo((lick.startBpm * notesPerBeat(lick)) / 60, 9);
    // (an expression combination starts by the load model: loadModel.test.ts)
    void newItem;
  });
});

describe('the demo plays written levels and the top voice', () => {
  it('a terraced zone plays its mark; voicing lets the top note sing', async () => {
    const { demoVelocity } = await import('../src/engine/demoTimeline');
    const n = (beat: number, pitch: number, extra = {}) => ({ beat, dur: 1, pitch, hand: 'R' as const, ...extra });
    const terr = demoVelocity({ notes: [n(0, 60, { dynMark: 'p' }), n(1, 72, { dynMark: 'f' })], goal: { dynamics: 'terraced' }, spec: {} } as never);
    expect(terr(n(0, 60, { dynMark: 'p' }) as never)).toBeLessThan(0.45);
    expect(terr(n(1, 72, { dynMark: 'f' }) as never)).toBeGreaterThan(0.8);
    const chord = [n(0, 60), n(0, 64), n(0, 67)];
    const voi = demoVelocity({ notes: chord, goal: { dynamics: 'voicing' }, spec: {} } as never);
    expect(voi(chord[2] as never)).toBeGreaterThan(voi(chord[0] as never) + 0.2);
  });
});

describe('the demo plays the dynamics', () => {
  it('a crescendo rises to the top note and falls back; even piano is soft, even forte loud; staccato short', () => {
    // owner 2026-12-08: no goal is no longer one flat 0.60 — a musical default (rises to the top note, settles after it,
    // the downbeat leans), inside 0.46–0.74
    const plain = demoTimeline(scale, 80).notes;
    const vs = plain.map((n) => n.velocity);
    expect(new Set(vs).size).toBeGreaterThan(2);
    expect(Math.min(...vs)).toBeGreaterThanOrEqual(0.46);
    expect(Math.max(...vs)).toBeLessThanOrEqual(0.74);
    const ptop = plain.reduce((k, n, i) => (n.midi > plain[k].midi ? i : k), 0);
    expect(plain[ptop].velocity).toBeGreaterThan(plain[plain.length - 1].velocity);
    const cr = demoTimeline(X(scale, { axis: 'loud-shape', value: 'hairpin', from: 'p', lv: 4 }), 80).notes;
    const top = cr.reduce((k, n, i) => (n.midi > cr[k].midi ? i : k), 0);
    expect(cr[top].velocity).toBeGreaterThan(cr[0].velocity + 0.3);
    expect(cr[top].velocity).toBeGreaterThan(cr[cr.length - 1].velocity + 0.3);
    expect(Math.max(...demoTimeline(X(scale, { axis: 'loud', value: 'p' }), 80).notes.map((n) => n.velocity))).toBeLessThan(0.5);
    expect(Math.min(...demoTimeline(X(scale, { axis: 'loud', value: 'f' }), 80).notes.map((n) => n.velocity))).toBeGreaterThan(0.75);
    const st = demoTimeline(X(thirds, { axis: 'artic', value: 'staccato' }), 80).notes;
    const lg = demoTimeline(thirds, 80).notes;
    expect(st[0].duration).toBeCloseTo((lg[0].duration / DEMO_LEGATO) * DEMO_STACCATO, 6);
  });
});

describe('the first swing (owner 2026-12-24): the triplet, as the band and the licks', () => {
  const line = gen({ family: 'scales', kind: 'scale', hands: 'R', octaves: 2 } as Partial<DrillSpec>);
  const swings = (bpm: number, items: Record<string, ItemState> = {}) => swingFirst(exprCandidates(line, { W: () => 8, bpm }), items).filter((v) => v.axis === 'swing').map((v) => v.value);
  const played = (value: string): Record<string, ItemState> => {
    const d = X(line, { axis: 'swing', value });
    return { [d.itemId]: { ...newItem(d), takes: 1 } };
  };
  it('alone until it was played on some item, then all three; the other values are never held back', () => {
    expect(swings(100)).toEqual(['triplet']);
    expect(swings(100, played('light'))).toEqual(['triplet']);
    expect(swings(100, played('triplet'))).toEqual(['triplet', 'light', 'heavy']);
    const all = exprCandidates(line, { W: () => 8, bpm: 100 });
    expect(swingFirst(all, {}).filter((v) => v.axis !== 'swing')).toEqual(all.filter((v) => v.axis !== 'swing'));
  });
  it('above the triplet\'s fastest tempo (160) a fast item still gets one: the light swing', () => {
    expect([swings(160), swings(161), swings(240)]).toEqual([['triplet'], ['light'], ['light']]);
  });
  it('a fast item whose variation starts at 160 or slower: the triplet is asked there, until it was met; above 160 the light one stays', () => {
    const light = { kind: 'expr' as const, c: [{ axis: 'loud', value: 'p' }, { axis: 'swing', value: 'light' }] as ExprValue[] };
    const at = (bpm: number, items: Record<string, ItemState> = {}) => (firstSwingAt(light, bpm, items) as typeof light).c.map((x) => x.value);
    expect([at(110), at(160), at(161)]).toEqual([['p', 'triplet'], ['p', 'triplet'], ['p', 'light']]);
    expect(at(110, played('triplet'))).toEqual(['p', 'light']);
    expect(at(110, played('light'))).toEqual(['p', 'triplet']);
  });
  it('exact triplets under it are right, never "too heavy"; the values, their ids and their ranges are as they were', () => {
    const d = X(line, { axis: 'swing', value: 'triplet' });
    expect(d.itemId).toBe(`${line.itemId}:x-swing-triplet`);
    const at = (value: string, ratio: number) => gradeAxes(X(line, { axis: 'swing', value }), [], undefined, { bpm: 100, swing: { ratio, sd: 0.01 } })[0];
    expect(at('triplet', 2 / 3).ok).toBe(true);
    expect(at('triplet', 0.6).line?.en).toMatch(/almost even/);
    expect([at('light', 2 / 3).ok, at('light', 0.6).ok, at('heavy', 0.72).ok]).toEqual([false, true, true]);
  });
});
