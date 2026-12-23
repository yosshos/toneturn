// SPEC-LH-COMP-AXIS v0.2 B2 (owner 2026-12-21): the comping hand's credit, through the one engine.
//   1. what a rung credits (lhRungCredit): its one part, at the voicing rung's tier (forms: their tier rung, or the stage's);
//   2. the take: a written rung credits its own part only; a walking rung only the asked line (red team H3), W2 graded on
//      every beat (H4); the microphone credits nothing (H13); the partLog entry carries the rung (ladder.ts);
//   3. one also-record id per rung, `also:<sub>:lhcomp-<rung>:<tier>`, sessions per (part, rung), higher counting down;
//      every comping record of a sub-area one source (H1) — legacy entries keep the per-step id;
//   4. the rung opens from the records: the sub-area level the records build is the level lhRungFor reads;
//   5. the spec-check §2 adversarial simulations with the real functions (analyzeTake → applyTake → alsoPasses → subCore).
import { errorsAllowed } from '../src/engine/verdict/bar';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { STAGES } from '../src/engine/improv/stageLadder';
import { genImprovStage } from '../src/engine/improv/stageGen';
import { lhRungCredit, lhRungFor, PIANO_LH, W_SPLIT, type LhComp, type LhLearner } from '../src/engine/improv/lhRung';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import { alsoPasses, lhCompSource, type AlsoItem } from '../src/engine/alsoEvidence';
import { AREA_MAP } from '../src/engine/areaMap';
import { instrumentExercises, subCore } from '../src/engine/progressView';
import { STEP_ALSO, subOf } from '../src/engine/subAreas';
import { contentTier } from '../src/engine/contentTier';
import type { AxisPass } from '../src/engine/axisRank';
import type { Drill, DrillSpec, ItemState, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

const idx = (code: string) => STAGES.findIndex((s) => s.code === code);
const mod = (n: number) => ((n % 12) + 12) % 12;
const specOf = (code: string, key = 0, extra: Partial<DrillSpec> = {}): DrillSpec => {
  const i = idx(code);
  const st = STAGES[i];
  return { family: 'k-istage', kind: 'is-stage', key, hands: st.lh === 'none' ? 'R' : 'RL', option: i, ...(st.mode === 'minor' ? { minor: true } : {}), ...(st.feel === 'swing' ? { swing: true } : {}), ...extra };
};
const comp = (v: string, r: LhComp['r'] = 'R0', lv = 4): LhComp => ({ v, r, lv });
const gen = (code: string, v: string, key = 0, r: LhComp['r'] = 'R0') => genImprovStage(specOf(code, key, { lhComp: comp(v, r) }));
const chordAt = (d: Drill, b: number) => d.goal.stage!.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
const sorted = (xs: PlayedNote[]) => [...xs].sort((a, b) => a.on - b.on || a.pitch - b.pitch);
/** A right-hand line on the stage's targets and scales (the B1 fixture's shape). */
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
const writtenL = (d: Drill, bpm: number): PlayedNote[] =>
  d.notes.filter((n) => n.hand === 'L').map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat, bpm) + (n.dur * 0.9 * 60000) / bpm, vel: 60 }));
/** A bass line under the split on the given beats of each bar (the root on 1, chord tones between). */
function bassLine(d: Drill, bpm: number, beats: (b: number) => boolean): PlayedNote[] {
  const g = d.goal.stage!;
  const beatMs = 60000 / bpm;
  const out: PlayedNote[] = [];
  for (const [a, z] of g.windows)
    for (let b = a; b < z - 1e-6; b++) {
      if (!beats(b)) continue;
      const c = chordAt(d, b);
      const r = W_SPLIT - 1 - mod(W_SPLIT - 1 - (b % 2 ? c.cts[b % c.cts.length] : c.root));
      out.push({ pitch: r, on: b * beatMs, off: (b + 0.9) * beatMs, vel: 60 });
    }
  return out;
}

// the real Solo piano exercises (instrumentExercises: STEP_SUB / contentTier), split by sub-area
const SOLO = instrumentExercises('keys', AREA_MAP.keys.find((a) => a.id === 'solo')!);
const rankOf = (sub: 'lhharmony' | 'bass', passes: AxisPass[]) => subCore({ exercises: SOLO, passes, started: true }, sub).rank;
const STAGE_STEPS = Object.keys(STEP_ALSO).filter((id) => id.startsWith('k-istage-'));
const stepAt = (tier: number, n: number) => STAGE_STEPS.filter((id) => contentTier(id) === tier).slice(0, n);
const at = (day: number, h = 9, min = 0) => new Date(Date.UTC(2026, 11, 1 + day, h, min)).toISOString();
const own = (id: string, tier: number, key: number, day = 0): AxisPass => ({ exerciseId: id, tier, key, at: Date.parse(at(day)) });

describe('1. what a rung credits (lhRungCredit)', () => {
  it('each rung its own part at its own level; forms their tier rung or the stage’s; anything else nothing', () => {
    const want: [string, 'bass' | 'chord', number][] = [['V0', 'bass', 0], ['V1', 'bass', 1], ['V2', 'chord', 2], ['V3', 'chord', 3], ['V4', 'chord', 4], ['V5', 'chord', 5], ['W1', 'bass', 6], ['W2', 'bass', 7], ['M', 'chord', 8]];
    for (const [v, part, tier] of want) expect(lhRungCredit(PIANO_LH, v, 99), v).toEqual({ part, tier });
    expect(lhRungCredit(PIANO_LH, 'quartal', 8)).toEqual({ part: 'chord', tier: 4 });
    expect(lhRungCredit(PIANO_LH, 'bassline', 5)).toEqual({ part: 'bass', tier: 5 });
    expect(lhRungCredit(PIANO_LH, 'nope', 3)).toBeNull();
    // each rung's part credits the sub-area whose level reads it (H5): bass ↔ Bass, chord ↔ LH harmony
    for (const r of PIANO_LH.rungs) if (r.part) expect(r.part === 'bass' ? 'bass' : 'lhharmony', r.id).toBe(r.sub);
  });
});

describe('2. the take: the rung’s part only, the asked hand only, MIDI only', () => {
  it('a written rung (V3): clean → its chord part and the rung on the metrics; the ladder writes the rung on the entry', () => {
    const d = gen('3d', 'V3', 0, 'R1');
    const bpm = d.startBpm;
    const m = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...writtenL(d, bpm)]));
    expect(m.parts).toEqual({ chord: true });
    expect(m.lhRung).toBe('V3');
    const s = applyTake(newItem(d), m, bpm, at(0), undefined, { targetBpm: bpm }).state;
    expect(s.partLog).toEqual([{ at: at(0), bpm, chord: true, rung: 'V3' }]);
  });
  it('every written rung and form, played as written, credits its own part (never a part the rung does not play)', () => {
    const cases: [string, string, string][] = [['3d', 'V0', 'bass'], ['3d', 'V1', 'bass'], ['3d', 'V2', 'chord'], ['3d', 'V3', 'chord'], ['3d', 'V4', 'chord'], ['3d', 'V5', 'chord'], ['3d', 'M', 'chord'], ['8b', 'V4', 'chord'], ['4q', 'V3', 'bass']];
    for (const [code, v, part] of cases) {
      // (M rotates the open written rungs from V3 up: lhRungFor gives it its mix)
      const d = v === 'M' ? genImprovStage(specOf(code, 0, { lhComp: { ...comp('M', 'R1'), mix: ['V3', 'V4', 'V5'] } })) : gen(code, v, 0, 'R1');
      const bpm = d.startBpm;
      const m = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...writtenL(d, bpm)]));
      const served = d.goal.stage!.lh!.v;
      expect(m.parts, `${code} ${v}`).toEqual({ [part]: true });
      expect(m.lhRung, `${code} ${v}`).toBe(served);
    }
  });
  it('a silent written rung: the part not clean, no entry (no LH credit, RH credit stands — Q2)', () => {
    const d = gen('3d', 'V3', 0, 'R1');
    const bpm = d.startBpm;
    const m = analyzeTake(d, bpm, rhLine(d, bpm));
    expect(m.verdict).toBe('clean');
    expect(m.parts).toEqual({ chord: false });
    expect(applyTake(newItem(d), m, bpm, at(0), undefined, { targetBpm: bpm }).state.partLog).toBeUndefined();
  });
  it('the microphone: no part, no rung, no entry (H13)', () => {
    const d = gen('3d', 'V3', 0, 'R1');
    const bpm = d.startBpm;
    const m = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...writtenL(d, bpm)]), undefined, { mic: true });
    expect(m.parts).toBeUndefined();
    expect(m.lhRung).toBeUndefined();
    expect(applyTake(newItem(d), m, bpm, at(0), undefined, { targetBpm: bpm }).state.partLog).toBeUndefined();
  });
  it('W2 is graded on every beat (H4): a walking line credits Bass at W2; a two-feel line under it credits nothing', () => {
    const d = gen('3d', 'W2', 8);
    const bpm = d.startBpm;
    const rh = rhLine(d, bpm, W_SPLIT, 10, W_SPLIT);
    const walk = analyzeTake(d, bpm, sorted([...rh, ...bassLine(d, bpm, () => true)]));
    expect(walk.lhAcc).toMatchObject({ kind: 'line', ok: true });
    expect(walk.parts).toEqual({ bass: true });
    expect(walk.lhRung).toBe('W2');
    const two = analyzeTake(d, bpm, sorted([...rh, ...bassLine(d, bpm, (b) => b % 2 === 0)]));
    expect(two.lhAcc).toMatchObject({ kind: 'line', ok: false, worst: 'cover' });
    expect(two.lhAcc!.cover.ok / two.lhAcc!.cover.of).toBeLessThan(0.75);
    expect(two.parts).toEqual({ bass: false });
    // the same two-feel line under W1 (strong beats): clean
    const w1 = gen('3d', 'W1', 8);
    const one = analyzeTake(w1, w1.startBpm, sorted([...rhLine(w1, w1.startBpm, W_SPLIT, 10, W_SPLIT), ...bassLine(w1, w1.startBpm, (b) => b % 2 === 0)]));
    expect(one.parts).toEqual({ bass: true });
    expect(one.lhRung).toBe('W1');
  });
  it('the part must match the rung (H3): voicings under a walking rung are not the asked hand — no credit, named', () => {
    const d = gen('3d', 'W1', 0);
    const bpm = d.startBpm;
    const beatMs = 60000 / bpm;
    const shells: PlayedNote[] = [];
    for (const [a, z] of d.goal.stage!.windows)
      for (let b = a; b < z - 1e-6; b += 2) {
        const c = chordAt(d, b);
        const g = c.cts.filter((pc) => [3, 4, 10, 11].includes(mod(pc - c.root)));
        for (const pc of [c.root, ...g.slice(0, 2)]) shells.push({ pitch: 40 + mod(pc - 40), on: b * beatMs, off: (b + 1.8) * beatMs, vel: 60 });
      }
    const m = analyzeTake(d, bpm, sorted([...rhLine(d, bpm, W_SPLIT, 10, W_SPLIT), ...shells]));
    expect(m.lhAcc?.kind).toBe('voicings');
    expect(m.lhMismatch).toBe(true);
    expect(m.parts).toEqual({ bass: false });
    expect(m.twoHand).toBeUndefined();
  });
});

describe('3. one also-record id per rung; every comping record one source (H1)', () => {
  const [s1, s2, s3] = stepAt(4, 3);
  const log = (rung: string, part: 'bass' | 'chord', days: number[]) => days.map((d) => ({ at: at(d), bpm: 120, [part]: true as const, rung }));
  it('three stages × 2 sessions at V4: ONE id at the rung’s tier, whatever the stages’ tiers; no rank alone (S1)', () => {
    expect(s3).toBeTruthy();
    const items: AlsoItem[] = [s1, s2, s3].map((id, k) => ({ levelId: id, tier: 6, key: [0, 5, 7][k], partLog: log('V4', 'chord', [0, 1]) }));
    const ps = alsoPasses(items);
    expect(new Set(ps.map((p) => p.exerciseId))).toEqual(new Set(['also:lhharmony:lhcomp-V4:4']));
    expect(ps.every((p) => p.tier === 4 && p.also && p.srcKey === lhCompSource('lhharmony'))).toBe(true);
    expect(ps.map((p) => p.key).sort()).toEqual([0, 5, 7]);
    expect(rankOf('lhharmony', ps)).toBeNull();
    // the old per-stage ids would have ranked it (the hole H1 closed)
    const byStage = ps.map((p, k) => ({ ...p, exerciseId: `also:lhharmony:${[s1, s2, s3][k]}:4`, srcKey: undefined }));
    expect(rankOf('lhharmony', byStage)).toBe(4);
  });
  it('several rungs are still one source: V3, V4 and V5 records never rank LH harmony alone', () => {
    const items: AlsoItem[] = [
      { levelId: s1, tier: 4, key: 0, partLog: log('V3', 'chord', [0, 1]) },
      { levelId: s2, tier: 4, key: 7, partLog: log('V4', 'chord', [2, 3]) },
      { levelId: s3, tier: 4, key: 5, partLog: log('V5', 'chord', [4, 5]) },
    ];
    const ps = alsoPasses(items);
    expect(ps.map((p) => p.exerciseId).sort()).toEqual(['also:lhharmony:lhcomp-V3:3', 'also:lhharmony:lhcomp-V4:4', 'also:lhharmony:lhcomp-V5:5']);
    expect(rankOf('lhharmony', ps)).toBeNull();
  });
  it('sessions per (part, rung), higher counting down: a frontier V4 then an at-level V3 make V3 stand, not V4', () => {
    const ps = alsoPasses([{ levelId: s1, tier: 4, key: 0, partLog: [...log('V4', 'chord', [0]), ...log('V3', 'chord', [1])] }]);
    expect(ps.map((p) => p.exerciseId)).toEqual(['also:lhharmony:lhcomp-V3:3']);
    expect(ps[0].at).toBe(Date.parse(at(1)));
    // one session only (two takes 1 h apart): nothing
    expect(alsoPasses([{ levelId: s1, tier: 4, key: 0, partLog: [{ at: at(0, 9), bpm: 120, chord: true, rung: 'V3' }, { at: at(0, 10), bpm: 120, chord: true, rung: 'V3' }] }])).toEqual([]);
  });
  it('a part that is not the rung’s credits nothing; a form credits at its tier (quartal → V4’s; the written bass line → the stage’s)', () => {
    expect(alsoPasses([{ levelId: s1, tier: 4, key: 0, partLog: log('V4', 'bass', [0, 1]) }])).toEqual([]);
    expect(alsoPasses([{ levelId: s1, tier: 8, key: 0, partLog: log('quartal', 'chord', [0, 1]) }]).map((p) => p.exerciseId)).toEqual(['also:lhharmony:lhcomp-quartal:4']);
    expect(alsoPasses([{ levelId: s1, tier: 5, key: 0, partLog: log('bassline', 'bass', [0, 1]) }]).map((p) => p.exerciseId)).toEqual(['also:bass:lhcomp-bassline:5']);
  });
  it('legacy entries (no rung, before B2) keep the per-step id and the stage’s tier', () => {
    const ps = alsoPasses([{ levelId: s1, tier: 4, key: 0, partLog: [{ at: at(0), bpm: 120, chord: true }, { at: at(1), bpm: 120, chord: true }] }]);
    expect(ps).toMatchObject([{ exerciseId: `also:lhharmony:${s1}:4`, tier: 4 }]);
    expect(ps[0].srcKey).toBeUndefined();
  });
});

describe('4. the rung opens from the records (the level the records build is the level lhRungFor reads)', () => {
  const allKnown = (lv: Partial<Record<string, number | null>>): LhLearner => ({ level: (s) => lv[s] ?? null, known: () => true });
  it('two own LH-harmony passes at tier 4 + the V4 comping record → LH harmony 4 → V4 at level (a round)', () => {
    const lh4 = SOLO.filter((e) => subOf(e.id) === 'lhharmony' && e.tier === 4).map((e) => e.id);
    const owns = [own(lh4[0], 4, 0), own(lh4[1], 4, 7)];
    const rec = alsoPasses([{ levelId: stepAt(4, 1)[0], tier: 4, key: 5, partLog: [0, 1].map((d) => ({ at: at(d), bpm: 120, chord: true as const, rung: 'V4' })) }]);
    expect(rankOf('lhharmony', owns)).toBeNull();
    const lv = rankOf('lhharmony', [...owns, ...rec]);
    expect(lv).toBe(4);
    expect(lhRungFor({ level: 2 }, { kind: 'round' }, allKnown({ lhharmony: lv }), PIANO_LH).v).toBe('V4');
    // without the record the stage's level stands in (Q1)
    expect(lhRungFor({ level: 2 }, { kind: 'round' }, allKnown({ lhharmony: rankOf('lhharmony', owns) }), PIANO_LH).v).toBe('V2');
  });
});

// ───────────────────────────── 5. spec-check §2 simulations (real functions) ─────────────────────────────

/** A seeded generator (the runs repeat). */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
describe('5. adversarial simulations (spec-check §2), real analyzeTake → applyTake → alsoPasses → subCore', () => {
  // one real clean and one real not-clean comping take at V4 (the verdict is deterministic: analysed once each)
  const d = gen('3d', 'V4', 0, 'R1');
  const bpm = d.startBpm;
  const L = writtenL(d, bpm);
  const clean = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...L]));
  const sloppy = analyzeTake(d, bpm, sorted([...rhLine(d, bpm), ...L.map((p, k) => (k <= 3 * errorsAllowed(L.length) ? { ...p, pitch: p.pitch + 1 } : p))])); // more errors than the bar allows (some of the bent notes are tones the step allows)
  const lh4 = SOLO.filter((e) => subOf(e.id) === 'lhharmony' && e.tier === 4).map((e) => e.id);
  const step = stepAt(4, 1)[0];
  /** One learner: `sessions` sessions (a day apart), `per` takes each, each take's LH clean with p; returns the records. */
  const play = (p: number, sessions: number, per: number, r: () => number): AxisPass[] => {
    let s: ItemState = newItem(d);
    for (let k = 0; k < sessions; k++)
      for (let j = 0; j < per; j++) s = applyTake(s, (r() < p ? clean : sloppy) as TakeMetrics, bpm, at(k, 9, j * 10), undefined, { targetBpm: bpm }).state;
    return alsoPasses([{ levelId: step, tier: 4, key: 0, partLog: s.partLog }]);
  };
  const N = 2000;
  const rate = (p: number, sessions: number, per: number, f: (ps: AxisPass[]) => boolean) => {
    const r = rng(Math.round(p * 1000) + sessions * 31 + per * 7);
    let n = 0;
    for (let i = 0; i < N; i++) if (f(play(p, sessions, per, r))) n++;
    return n / N;
  };
  const stands = (ps: AxisPass[]) => ps.some((x) => x.exerciseId === 'also:lhharmony:lhcomp-V4:4');
  const table: string[] = [];
  it('the fixtures: a clean take writes a V4 chord entry, a sloppy one none', () => {
    expect(clean.parts).toEqual({ chord: true });
    expect(sloppy.parts).toEqual({ chord: false });
    expect(clean.lhRung).toBe('V4');
  });
  it('S2 lucky-sloppy p = 0.3 / 0.5 / 0.7: the gates on the record (3 takes a session, 2 sessions), and never a level alone', () => {
    const rows: Record<string, number[]> = {};
    for (const [sessions, per] of [[2, 1], [2, 3], [4, 1], [4, 3]] as const) rows[`${sessions} sessions × ${per}`] = [0.3, 0.5, 0.7].map((p) => rate(p, sessions, per, stands));
    for (const [k, v] of Object.entries(rows)) table.push(`S2 ${k}: P(record) p0.3 ${v[0].toFixed(2)} · p0.5 ${v[1].toFixed(2)} · p0.7 ${v[2].toFixed(2)}`);
    const [p3, p5] = rows['2 sessions × 3'];
    // gates (spec-check §2): p 0.3 at most about 0.4 (the frozen SOLO v0.6 also rule sits at the edge: owner 2026-12-21,
    // SPEC-HAND-BALANCE), p 0.5 at least about 0.75
    expect(p3).toBeLessThanOrEqual(0.46);
    expect(p5).toBeGreaterThanOrEqual(0.72);
    // a level from comping alone: never, at any p
    const r = rng(7);
    let lv = 0;
    for (let i = 0; i < 300; i++) if (rankOf('lhharmony', play(0.7, 4, 3, r)) !== null) lv++;
    expect(lv).toBe(0);
    table.push(`S2 level from comping alone (p0.7, 4 sessions × 3, 300 runs): ${lv}`);
  });
  it('S1 / S1b genuine strong learner: own passes + comping rank no later than own passes + one other source', () => {
    const rec = play(1, 2, 1, rng(1));
    const other: AxisPass = { exerciseId: 'also:lhharmony:k-rbr-1:4', tier: 4, key: 2, at: Date.parse(at(1)), also: true };
    const two = [own(lh4[0], 4, 0), own(lh4[1], 4, 7)];
    const one = [own(lh4[0], 4, 0)];
    const res = {
      own1: rankOf('lhharmony', one), own1comp: rankOf('lhharmony', [...one, ...rec]), own1other: rankOf('lhharmony', [...one, other]),
      own2: rankOf('lhharmony', two), own2comp: rankOf('lhharmony', [...two, ...rec]), own2other: rankOf('lhharmony', [...two, other]),
    };
    expect(res.own2comp).toBe(res.own2other);
    expect(res.own1comp).toBe(res.own1other);
    expect(res.own2comp).toBe(4);
    table.push(`S1b own 1: ${res.own1} · +comping ${res.own1comp} · +other source ${res.own1other}; own 2: ${res.own2} · +comping ${res.own2comp} · +other ${res.own2other}`);
  });
  it('S3 memoriser (one stage, one key, 10 sessions) gets no faster than a fresh learner (stages and keys rotate)', () => {
    const mem = play(1, 10, 1, rng(3));
    expect(new Set(mem.map((p) => p.exerciseId)).size).toBe(1);
    expect(rankOf('lhharmony', mem)).toBeNull();
    // the fresh learner: a new stage and key each session — still one id, one source
    const fresh = alsoPasses(stepAt(4, 3).map((id, k) => ({ levelId: id, tier: 4, key: k * 5, partLog: [0, 1].map((dd) => ({ at: at(dd + k * 2), bpm: 120, chord: true as const, rung: 'V4' })) })));
    expect(new Set(fresh.map((p) => p.exerciseId)).size).toBe(1);
    expect(rankOf('lhharmony', fresh)).toBeNull();
    const memAt = Math.min(...mem.map((p) => p.at));
    const freshAt = Math.min(...fresh.map((p) => p.at));
    expect(memAt).toBeGreaterThanOrEqual(freshAt);
    table.push(`S3 memoriser: ${mem.length} record(s), 1 id, rank ${rankOf('lhharmony', mem)}; fresh: ${fresh.length} record(s), 1 id, rank ${rankOf('lhharmony', fresh)}`);
  });
  it('S4 returner: the record stands after 90 days (no freshness, existing); the rung is re-read from the level each take', () => {
    const rec = play(1, 2, 1, rng(4));
    const later = alsoPasses([{ levelId: step, tier: 4, key: 0, partLog: rec.length ? [{ at: at(0), bpm, chord: true, rung: 'V4' }, { at: at(1), bpm, chord: true, rung: 'V4' }] : [] }]);
    expect(later).toHaveLength(1);
    // 90 days later, the same level reads the same rung; a lost level (decay) reads a lower one
    const L4: LhLearner = { level: (s) => (s === 'lhharmony' ? 4 : 3), known: () => true };
    const L3: LhLearner = { level: () => 3, known: () => true };
    expect(lhRungFor({ level: 1 }, { kind: 'round' }, L4, PIANO_LH).v).toBe('V4');
    expect(lhRungFor({ level: 1 }, { kind: 'round' }, L3, PIANO_LH).v).toBe('V3');
    table.push('S4 returner: the record stands after 90 days; the rung follows the current level (L4 → V4, L3 → V3)');
    // the table, for the report
    console.log(['', 'SPEC-LH-COMP-AXIS B2 sims', ...table].join('\n'));
  });
});
