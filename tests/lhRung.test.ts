// SPEC-LH-COMP-AXIS v0.2 B1 (owner 2026-12-21): the comping hand's own ladder.
//   1. the rung a take serves (lhRungFor): every level, Q1 (no level: the stage's stands in), the frontier (never on a
//      round, a level-test take or a microphone take), the session step-down;
//   2. the stage keeps priority where its form fixes the LH (§3.2, stageLhPlan): the named stages;
//   3. the 63 stages keep their item ids (the fixture recorded before the change); `lhComp` is not in the id;
//   4. Q2: the comping hand never decides a stage take's verdict; the +60 two-hand share only on `twoHand` for stage takes;
//   5. the shared chord-set check grades the 3rd on top (V5), rootless A / B alternate (V4), shells voice-led (V3), no
//      doubled pitch class in a hit;
//   6. W1 / W2: the learner's own bass line keeps a split (lhFree), graded by lhAccomp as a line.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { STAGES, stagePlayLevel } from '../src/engine/improv/stageLadder';
import { chartStage, genImprovStage, improvStageFamily, lhCompTake, stageLhPlan } from '../src/engine/improv/stageGen';
import { defaultLhComp, lhBrief, lhRungFor, lhStepDown, LH_STEP_DOWN_AFTER, NO_LH_LEARNER, PIANO_LH, W_SPLIT, type LhComp, type LhLearner, type LhTakeCtx } from '../src/engine/improv/lhRung';
import { itemIdOf } from '../src/engine/drills/generate';
import { analyzeTake, expTimeMs, rhOnlyVerdict } from '../src/engine/drills/analyze';
import { drillDifficulty } from '../src/engine/drills/events';
import { isoLatin } from '../src/engine/drills/isoLatin';
import { IMPROV_LEVELS } from '../src/engine/charts';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';

const idx = (code: string) => STAGES.findIndex((s) => s.code === code);
const mod = (n: number) => ((n % 12) + 12) % 12;
const learner = (lv: Partial<Record<string, number>>, known: 'all' | 'none' | readonly string[] = 'all'): LhLearner => ({
  level: (sub) => lv[sub] ?? null,
  known: (id) => (known === 'all' ? true : known === 'none' ? false : known.includes(id)),
});
const TAKE: LhTakeCtx = { kind: 'take', solo: true };
const pick = (l: LhLearner, ctx: LhTakeCtx = TAKE, stageLevel = 4) => lhRungFor({ level: stageLevel }, ctx, l, PIANO_LH);
const specOf = (code: string, key = 0, extra: Partial<DrillSpec> = {}): DrillSpec => {
  const i = idx(code);
  const st = STAGES[i];
  return { family: 'k-istage', kind: 'is-stage', key, hands: st.lh === 'none' ? 'R' : 'RL', option: i, ...(st.mode === 'minor' ? { minor: true } : {}), ...(st.feel === 'swing' ? { swing: true } : {}), ...extra };
};
const comp = (v: string, r: LhComp['r'] = 'R0', lv = 4): LhComp => ({ v, r, lv });
const gen = (code: string, v?: string, key = 0, r: LhComp['r'] = 'R0') => genImprovStage(specOf(code, key, v ? { lhComp: comp(v, r) } : {}));
/** The LH hits of a take: its L notes grouped by onset. */
const hitsOf = (d: Drill) => {
  const L = d.notes.filter((n) => n.hand === 'L');
  return [...new Set(L.map((n) => n.beat))].sort((a, b) => a - b).map((b) => ({ beat: b, ps: L.filter((n) => n.beat === b).map((n) => n.pitch).sort((x, y) => x - y) }));
};
const chordAt = (d: Drill, b: number) => d.goal.stage!.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;

describe('1. the rung a take serves (lhRungFor, §3.1)', () => {
  it('every level 0–8 with its teaching steps learned: the level’s own rung (one ladder V0 … M)', () => {
    const want = ['V0', 'V1', 'V2', 'V3', 'V4', 'V5', 'W1', 'W2', 'M'];
    for (let L = 0; L <= 8; L++) {
      const r = pick(learner({ lhharmony: L, bass: L }), { kind: 'round' });
      expect(r.v, `L${L}`).toBe(want[L]);
      expect(r.r, `L${L}`).toBe(PIANO_LH.rhythms[L]);
      expect(r.by, `L${L}`).toBeDefined();
    }
  });
  it('a level without its teaching step stays on the last rung it learned; nothing learned → the root (V0)', () => {
    expect(pick(learner({ lhharmony: 8, bass: 8 }, 'none'), { kind: 'round' }).v).toBe('V0');
    // shells learned, rootless not: V3 at LH harmony 6
    expect(pick(learner({ lhharmony: 6, bass: 2 }, ['k-lh-19', 'k-lh-4', 'k-lh-3']), { kind: 'round' }).v).toBe('V3');
  });
  it('Q1: no level yet → the stage’s level stands in (and the Why line says so)', () => {
    const r = pick(learner({}), { kind: 'round' }, 3);
    expect(r.v).toBe('V3');
    expect(r.by).toBeUndefined();
    expect(r.r).toBe(PIANO_LH.rhythms[3]);
    expect(pick(NO_LH_LEARNER, { kind: 'round' }, 7).v).toBe('V0');
  });
  it('a spec without a rung serves the first rung on the stage level’s rhythm row', () => {
    expect(defaultLhComp(5, PIANO_LH)).toEqual({ v: 'V0', r: 'R2', lv: 5 });
  });
  it('the frontier: the next rung up when its step is known — on a take only, never a round, a test or the microphone', () => {
    const l = learner({ lhharmony: 3, bass: 3 });
    expect(pick(l, TAKE)).toMatchObject({ v: 'V4', frontier: true, tier: 4 });
    for (const ctx of [{ kind: 'round' }, { kind: 'test' }, { kind: 'take', mic: true }] as LhTakeCtx[]) expect(pick(l, ctx).v, JSON.stringify(ctx)).toBe('V3');
    // the microphone: the rung by level, marked (the brief says the left hand is not measured: H13)
    const mic = pick(l, { kind: 'take', mic: true });
    expect(mic.mic).toBe(true);
    expect(lhBrief({ ...mic, why: 'level' }, PIANO_LH)).toMatchObject({ frontier: null, unmeasured: { en: 'not measured', he: 'לא נמדדת' } });
    // the next rung's step not known: no frontier
    expect(pick(learner({ lhharmony: 3, bass: 3 }, ['k-lh-19', 'k-lh-4', 'k-lh-3']), TAKE).v).toBe('V3');
    // only the voicing rises: the rhythm is the level's
    expect(pick(l, TAKE).r).toBe(PIANO_LH.rhythms[3]);
  });
  it('the session step-down: after two LH parts not clean in a row, one rung lower (a frontier first falls back)', () => {
    expect(LH_STEP_DOWN_AFTER).toBe(2);
    expect(lhStepDown([false])).toBe(false);
    expect(lhStepDown([false, true, false])).toBe(false);
    expect(lhStepDown([false, null, false])).toBe(true);
    expect(lhStepDown([true, false, false])).toBe(true);
    const l = learner({ lhharmony: 4, bass: 4 });
    expect(pick(l, TAKE).v).toBe('V5');
    expect(pick(l, { kind: 'take', stepDown: true })).toMatchObject({ v: 'V4', down: true });
    expect(pick(l, { kind: 'round', stepDown: true })).toMatchObject({ v: 'V3', down: true });
    expect(pick(learner({}, 'none'), { kind: 'round', stepDown: true }, 0).v).toBe('V0');
  });
  it('M mixes the open written rungs from V3 up, one a chorus', () => {
    expect(pick(learner({ lhharmony: 8, bass: 8 }), { kind: 'round' }).mix).toEqual(['V3', 'V4', 'V5']);
  });
});

describe('2. the stage keeps priority where its form fixes the LH (§3.2)', () => {
  const at = (code: string) => STAGES[idx(code)];
  const v4 = comp('V4', 'R3', 6);
  it('lh none (1b, 2q, 3q) and a ladder chart take: no comping hand', () => {
    for (const c of ['1b', '2q', '3q']) expect(stageLhPlan(at(c), v4), c).toBeNull();
    expect(stageLhPlan(chartStage(IMPROV_LEVELS[0].n)!, v4)).toBeNull();
  });
  it('the written bass line (4q, 5q) whatever the rung', () => {
    for (const c of ['4q', '5q']) expect(stageLhPlan(at(c), v4)!.served, c).toMatchObject({ v: 'bassline', r: 'R1', why: 'form' });
  });
  it('quartal (8b) on the learner’s rhythm, its tier the rootless rung’s level', () => {
    expect(stageLhPlan(at('8b'), v4)!.served).toMatchObject({ v: 'quartal', r: 'R3', tier: 4, why: 'form' });
  });
  it('a ballad standard: the rung, the rhythm at most the ballad’s row', () => {
    expect(stageLhPlan(at('6f'), v4, { std: 'misty' })!.served).toMatchObject({ v: 'V4', r: 'R0' });
  });
  it('a tune role’s written LH pattern is the tune’s (no rung)', () => {
    expect(stageLhPlan(at('5b'), v4, { tuneLh: true })).toBeNull();
  });
  it('calls, a motif and trading: the rung capped at V3 (exact pitches in a free window, H11)', () => {
    for (const c of ['0b', '1c', '2c', '6d', '6c']) expect(stageLhPlan(at(c), v4)!.served, c).toMatchObject({ v: 'V3', why: 'form' });
    // under the cap the learner's own rung stands
    expect(stageLhPlan(at('1c'), comp('V1'))!.served.v).toBe('V1');
  });
  it('otherwise the learner’s rung, its Why from the level that chose it', () => {
    expect(stageLhPlan(at('3d'), { ...v4, by: { sub: 'lhharmony', level: 4 } })!.served).toMatchObject({ v: 'V4', why: 'level', by: { sub: 'lhharmony', level: 4 } });
    expect(stageLhPlan(at('3d'), v4)!.served.why).toBe('stage');
  });
  it('the brief names the rung, the rhythm and why (§6 items 1–3), one isolate a Latin name', () => {
    const b = lhBrief({ v: 'V4', r: 'R2', why: 'level', by: { sub: 'lhharmony', level: 4 }, frontier: true }, PIANO_LH);
    expect(b.line).toEqual({ en: 'rootless A/B · Charleston', he: 'בלי שורש A/B · צ׳רלסטון' });
    expect(b.why.en).toBe('Set by your Solo piano level (LH harmony L4), not by this stage.');
    expect(b.why.he).toBe('נקבע לפי הרמה שלך בסולו פסנתר (הרמוניה ביד שמאל, רמה 4), לא לפי השלב.');
    expect(b.frontier?.en).toBe('new for your left hand');
    expect(lhBrief({ v: 'V0', r: 'R0', why: 'stage' }, PIANO_LH).why.en).toBe("Set by this stage's level until you have a Solo piano level.");
    expect(lhBrief({ v: 'bassline', r: 'R1', why: 'form' }, PIANO_LH).why.en).toBe("Set by this stage's form.");
    expect(isoLatin(b.line.he)).toBe('בלי שורש ⁨A/B⁩ · צ׳רלסטון');
    // no word for "degree" in the Hebrew (level = רמה)
    expect(JSON.stringify(b)).not.toMatch(/דרגה/);
  });
});

describe('3. the 63 stages keep their item ids; the rung is not in the id', () => {
  const fixture = JSON.parse(readFileSync('tests/fixtures/stageItemIds.json', 'utf8')) as Record<string, string[]>;
  it('every stage × template × key: the id recorded before the change, with and without a rung', () => {
    const fam = improvStageFamily();
    expect(fam.levels.length).toBe(63);
    let n = 0;
    fam.levels.forEach((lv, i) => {
      const ids = lv.specs.flatMap((t) => Array.from({ length: 12 }, (_, key) => ({ ...t, key }) as DrillSpec));
      expect(ids.map(itemIdOf), STAGES[i].code).toEqual(fixture[STAGES[i].code]);
      expect(ids.map((s) => itemIdOf({ ...s, lhComp: comp('V5', 'R3', 7) })), STAGES[i].code).toEqual(fixture[STAGES[i].code]);
      n += ids.length;
    });
    expect(n).toBe(Object.values(fixture).flat().length);
  });
  it('lhCompTake keeps the id, the title and a round’s constraints; replaces only the comping hand', () => {
    const d = genImprovStage(specOf('3d', 2));
    const t = lhCompTake(d, learner({ lhharmony: 4, bass: 4 }), { kind: 'round', solo: true });
    expect(t.itemId).toBe(d.itemId);
    expect(t.title).toEqual(d.title);
    expect(t.spec.lhComp).toMatchObject({ v: 'V4' });
    expect(t.notes.filter((n) => n.hand !== 'L')).toEqual(d.notes.filter((n) => n.hand !== 'L'));
    expect(t.goal.stage!.lh).toMatchObject({ v: 'V4', why: 'level' });
    // a take serves the frontier, marked for the brief
    const f = lhCompTake(d, learner({ lhharmony: 4, bass: 4 }), TAKE);
    expect(f.spec.lhComp).toMatchObject({ v: 'V5', frontier: true });
    expect(f.goal.stage!.lh).toMatchObject({ v: 'V5', frontier: true });
    expect(lhBrief(f.goal.stage!.lh!, PIANO_LH).frontier?.en).toBe('new for your left hand');
    // the same rung again: the same drill (no regeneration)
    expect(lhCompTake(t, learner({ lhharmony: 4, bass: 4 }), { kind: 'round', solo: true })).toBe(t);
    // a hand rule's take keeps the rule's left hand; a stage with none, a tune's written LH: as they were
    const rule = { ...d, goal: { ...d.goal, stage: { ...d.goal.stage!, constraints: [{ id: 'hands-8ve', card: 'hands-8ve' }] } } } as Drill;
    expect(lhCompTake(rule, learner({ lhharmony: 4 }), TAKE)).toBe(rule);
    const none = genImprovStage(specOf('2q'));
    expect(lhCompTake(none, learner({ lhharmony: 4 }), TAKE)).toBe(none);
  });
});

/** The stage's line of the shadow sweep: a chord tone on every beat, a scale tone between, from D4 up. */
function rhLine(d: Drill, bpm: number, lo = 62, span = 22, start = lo + 10): PlayedNote[] {
  const g = d.goal.stage!;
  const beatMs = 60000 / bpm;
  const out: PlayedNote[] = [];
  let prev = start;
  const near = (pcs: number[], p0: number) => {
    let best = p0, dist = 99;
    for (let p = lo; p <= lo + span; p++) if (pcs.includes(mod(p)) && Math.abs(p - p0) < dist && p !== p0) (best = p), (dist = Math.abs(p - p0));
    return best;
  };
  for (const [a, z] of g.windows)
    for (let b = a; b < z - 1e-6; b += 1) {
      const sc = chordAt(d, b);
      const p1 = near(g.targets?.find((t) => Math.abs(t.at - b) < 1e-6)?.pcs ?? sc.cts, prev);
      const p2 = near(sc.pcs, p1);
      prev = p2;
      out.push({ pitch: p1, on: b * beatMs, off: b * beatMs + beatMs * 0.45, vel: 70 });
      out.push({ pitch: p2, on: (b + (g.feel === 'swing' ? 2 / 3 : 0.5)) * beatMs, off: (b + 0.8) * beatMs, vel: 64 });
    }
  return out;
}
const writtenL = (d: Drill, bpm: number, f: (n: Drill['notes'][number]) => boolean = (n) => n.hand === 'L'): PlayedNote[] =>
  d.notes.filter(f).map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat, bpm) + (n.dur * 0.9 * 60000) / bpm, vel: 60 }));
const sorted = (xs: PlayedNote[]) => [...xs].sort((a, b) => a.on - b.on || a.pitch - b.pitch);

describe('4. Q2: the comping hand never decides a stage take’s verdict; +60 only on twoHand', () => {
  const d = gen('3d', 'V3', 0, 'R1');
  const bpm = d.startBpm;
  it('a clean right hand over a silent left hand: clean, the chord part not clean, no two-hand take', () => {
    expect(rhOnlyVerdict(d)).toBe(true);
    const m = analyzeTake(d, bpm, rhLine(d, bpm));
    expect(m.verdict).toBe('clean');
    expect(m.parts).toEqual({ chord: false });
    expect(m.twoHand).toBeUndefined();
    expect(drillDifficulty(d, m)).toBe(drillDifficulty(d, { ...m, twoHand: true }) - 60);
  });
  it('the same right hand over the written left hand: clean, the chord part clean, a two-hand take (+60)', () => {
    const m = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...writtenL(d, bpm)]));
    expect(m.verdict).toBe('clean');
    expect(m.parts).toEqual({ chord: true });
    expect(m.twoHand).toBe(true);
    expect(drillDifficulty(d, m)).toBe(drillDifficulty(d, { ...m, twoHand: undefined }) + 60);
  });
  it('a wrong comping chord is the left hand’s, never the verdict’s (a not-clean part, the take still clean)', () => {
    const bad = writtenL(d, bpm).map((p, k) => (k % 2 ? { ...p, pitch: p.pitch + 1 } : p));
    const m = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...bad]));
    expect(m.verdict).toBe('clean');
    expect(m.wrong).toBe(0);
    expect(m.parts).toEqual({ chord: false });
  });
  it('a microphone stage take: the left hand not measured (no part, no credit)', () => {
    const m = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...writtenL(d, bpm)]), undefined, { mic: true });
    expect(m.parts).toBeUndefined();
    expect(m.twoHand).toBeUndefined();
  });
  it('a non-stage drill with hands RL keeps its +60', () => {
    const scale = { ...d, goal: { ...d.goal, stage: undefined }, spec: { ...d.spec, family: 'scales', kind: 'scale', hands: 'RL' } } as unknown as Drill;
    const m = analyzeTake(d, bpm, rhLine(d, bpm));
    expect(drillDifficulty(scale, { ...m, twoHand: undefined })).toBe(drillDifficulty({ ...scale, spec: { ...scale.spec, hands: 'R' } }, { ...m, twoHand: undefined }) + 60);
  });
  it('a tune’s Solo-piano role and a ladder chart keep their own verdicts (the LH is the role’s skill / the block’s)', () => {
    expect(rhOnlyVerdict({ ...d, spec: { ...d.spec, tune: { id: 'x', lh: 'stride' } } } as unknown as Drill)).toBe(false);
    expect(rhOnlyVerdict({ ...d, goal: { ...d.goal, stage: { ...d.goal.stage!, block: { n: 1 } } } } as unknown as Drill)).toBe(false);
  });
});

describe('5. the shared chord-set check and the voicings', () => {
  it('V5: the 3rd on top is graded — the written shape clean, the 3rd under the 7th not', () => {
    const d = gen('3d', 'V5', 5, 'R1');
    const bpm = d.startBpm;
    expect(d.goal.chordSets!.every((s) => s.top !== undefined)).toBe(true);
    const ok = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...writtenL(d, bpm)]));
    expect(ok.parts).toEqual({ chord: true });
    // every hit's top note dropped an octave below the others: the 3rd is no longer on top
    const low = hitsOf(d).flatMap((h) => h.ps.map((p, k) => ({ pitch: k === h.ps.length - 1 ? p - 12 : p, on: expTimeMs(d, h.beat, bpm), off: expTimeMs(d, h.beat, bpm) + 500, vel: 60 })));
    const m = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...low]));
    expect(m.parts).toEqual({ chord: false });
    // (SPEC-TAKE-VERDICT §1: a chord is counted note by note: its top note is the one error of each)
    const byChord = new Map<number, boolean[]>();
    for (const r of m.perNote!) if (r.exp.hand === 'L') byChord.set(r.exp.chordId!, [...(byChord.get(r.exp.chordId!) ?? []), r.ok]);
    expect([...byChord.values()].every((oks) => oks.filter((x) => !x).length === 1)).toBe(true);
    expect(m.verdict).toBe('clean');
  });
  it('V5 voices root, 7th and the 3rd an octave up, under middle C', () => {
    for (let key = 0; key < 12; key++)
      for (const h of hitsOf(gen('3d', 'V5', key))) {
        const c = chordAt(gen('3d', 'V5', key), h.beat);
        expect(mod(h.ps[h.ps.length - 1] - c.root), `key ${key}`).toBeOneOf([3, 4]);
        expect(h.ps[h.ps.length - 1]).toBeLessThan(60);
      }
  });
  it('V4: rootless A and B alternate on 4th motion (the lowest voice 3rd ↔ 7th)', () => {
    let n = 0;
    for (let key = 0; key < 12; key++) {
      const d = gen('3d', 'V4', key);
      const hs = hitsOf(d);
      for (let k = 1; k < hs.length; k++) {
        const a = chordAt(d, hs[k - 1].beat), b = chordAt(d, hs[k].beat);
        if (mod(b.root - a.root) !== 5) continue;
        const lowIs3 = (h: { ps: number[] }, c: typeof a) => [3, 4].includes(mod(h.ps[0] - c.root));
        expect(lowIs3(hs[k], b), `key ${key} beat ${hs[k].beat}`).toBe(!lowIs3(hs[k - 1], a));
        n++;
      }
    }
    expect(n).toBeGreaterThan(20);
  });
  it('V3: shells voice-led (the guide tone moves a whole step at most between chords)', () => {
    let n = 0;
    for (let key = 0; key < 12; key++) {
      const hs = hitsOf(gen('3d', 'V3', key));
      for (let k = 1; k < hs.length; k++) {
        expect(Math.abs(hs[k].ps[1] - hs[k - 1].ps[1]), `key ${key}`).toBeLessThanOrEqual(2);
        n++;
      }
    }
    expect(n).toBeGreaterThan(30);
  });
  it('no hit doubles a pitch class (every rung, quartal, all keys)', () => {
    for (const v of ['V0', 'V1', 'V2', 'V3', 'V4', 'V5'])
      for (let key = 0; key < 12; key++)
        for (const h of hitsOf(gen('4d', v, key))) expect(new Set(h.ps.map(mod)).size, `${v} key ${key}`).toBe(h.ps.length);
    for (let key = 0; key < 12; key++) for (const h of hitsOf(gen('8b', undefined, key))) expect(new Set(h.ps.map(mod)).size).toBe(h.ps.length);
  });
});

describe('6. W1 / W2: the learner’s own bass line keeps a split (H2)', () => {
  it('a walking rung writes no LH notes, sets the split and lhFree', () => {
    for (const [v, free] of [['W1', 'line'], ['W2', 'line4']] as const) {
      const d = gen('3d', v);
      expect(d.notes.some((n) => n.hand === 'L'), v).toBe(false);
      expect(d.goal.stage!.split, v).toBe(W_SPLIT);
      expect(d.goal.stage!.lhFree, v).toBe(free);
      expect(d.goal.stage!.lh).toMatchObject({ v });
    }
  });
  it('a walking line under a right hand a 4th above it: the RH feeds the rules, the LH is graded as a bass line', () => {
    const d = gen('3d', 'W2', 8);
    const g = d.goal.stage!;
    const bpm = d.startBpm;
    const beatMs = 60000 / bpm;
    // (A♭: the line's targets G / A♭ sit just over the split) the bass: the root on 1 and 3, a chord tone between, under G3;
    // the line from G3, a 4th or less above the bass's top: only the split tells the hands apart
    const bass: PlayedNote[] = [];
    for (const [a, z] of g.windows) for (let b = a; b < z - 1e-6; b++) {
      const c = chordAt(d, b);
      const r = W_SPLIT - 1 - mod(W_SPLIT - 1 - (b % 2 ? c.cts[b % c.cts.length] : c.root));
      bass.push({ pitch: r, on: b * beatMs, off: (b + 0.9) * beatMs, vel: 60 });
    }
    const rh = rhLine(d, bpm, W_SPLIT, 10, W_SPLIT);
    expect(Math.min(...rh.map((p) => p.pitch)) - Math.max(...bass.map((p) => p.pitch))).toBeLessThanOrEqual(5);
    const m = analyzeTake(d, bpm, sorted([...rh, ...bass]));
    expect(m.lhAcc).toMatchObject({ kind: 'line', part: 'bass', ok: true });
    expect(m.parts).toEqual({ bass: true });
    expect(m.twoHand).toBe(true);
    expect(m.verdict).toBe('clean');
    // the right hand alone: the same verdict, no bass part
    const one = analyzeTake(d, bpm, rh);
    expect(one.verdict).toBe('clean');
    expect(one.twoHand).toBeUndefined();
  });
  it('the stage play level of every stage stands in for Q1 (0–8)', () => {
    for (const st of STAGES) expect(stagePlayLevel(st)).toBeLessThanOrEqual(8);
  });
});
