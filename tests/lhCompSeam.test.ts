// SPEC-LH-COMP-AXIS v0.2 §5 (the instrument seam): the comping ladder is one engine with the instrument in a profile. A
// stub guitar profile (two rungs: root–5th dyads at level 0, 3–7 shells at level 2; its own rhythm row R0–R2) runs
// through the same lhRungFor (the rung by the stub's level, the frontier by the stub's known steps) and the same hit
// planner (stageGen lhHits) and stage priority (stageLhPlan) as the piano. And lhRung.ts's shared part holds no piano
// literal: everything the piano knows sits in PIANO_LH. B2: the stub's rung credits through the same partLog → alsoPasses
// path, one record per rung, `also:<sub>:lhcomp-<rung>:<tier>`, one source.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { STAGES } from '../src/engine/improv/stageLadder';
import { lhHits, stageLhPlan } from '../src/engine/improv/stageGen';
import { lhBrief, lhRungFor, RHYTHM_PATTERN, type LhCompProfile, type LhLearner, type LhVoiced } from '../src/engine/improv/lhRung';
import { alsoPasses, lhCompSource } from '../src/engine/alsoEvidence';
import { STEP_ALSO } from '../src/engine/subAreas';

const mod = (n: number) => ((n % 12) + 12) % 12;
const T = (en: string) => ({ en, he: en });
const GUITAR: LhCompProfile = {
  inst: 'guitar',
  compRole: 'whole-under-line',
  rungs: [
    { id: 'G0', level: 0, sub: 'gcomp', part: 'chord', teaches: [], kind: 'written', name: T('root and 5th') },
    { id: 'G2', level: 2, sub: 'gcomp', part: 'chord', teaches: ['g-shell-1'], kind: 'written', name: T('3–7 shells') },
  ],
  rhythms: ['R0', 'R0', 'R1', 'R1', 'R2', 'R2', 'R2', 'R2', 'R2'],
  rhythmSub: 'gcomp',
  freeCap: 'G2',
  mixFrom: 0,
  forms: {},
  subName: { gcomp: T('Comping') },
  areaName: T('Guitar'),
  voice: (id, ctx): LhVoiced[] =>
    ctx.hits.map((h) => {
      const s = ctx.spans[h.k];
      const r = 40 + mod(s.root - 4);
      const third = s.iv.find((x) => x === 3 || x === 4) ?? 4;
      const sev = s.iv.find((x) => x === 10 || x === 11) ?? 10;
      return { ps: id === 'G0' ? [r, r + 7] : [r + third, r + sev] };
    }),
  split: () => undefined,
};
const learner = (lv: number | null, known: string[] = []): LhLearner => ({ level: (sub) => (sub === 'gcomp' ? lv : null), known: (id) => known.includes(id) });
const C7 = { at: 0, beats: 8, root: 0, iv: [0, 4, 7, 10], sym: 'C7' };
const F7 = { at: 8, beats: 8, root: 5, iv: [0, 4, 7, 10], sym: 'F7' };

describe('the seam: a stub guitar profile through the same engine', () => {
  it('the rung by the stub’s level; Q1 (no level) the stage’s', () => {
    expect(lhRungFor({ level: 4 }, { kind: 'round' }, learner(0, ['g-shell-1']), GUITAR).v).toBe('G0');
    expect(lhRungFor({ level: 0 }, { kind: 'round' }, learner(2, ['g-shell-1']), GUITAR)).toMatchObject({ v: 'G2', by: { sub: 'gcomp', level: 2 } });
    expect(lhRungFor({ level: 3 }, { kind: 'round' }, learner(null, ['g-shell-1']), GUITAR)).toMatchObject({ v: 'G2', r: 'R1' });
    // the shells' step not learned: the dyads, whatever the level
    expect(lhRungFor({ level: 3 }, { kind: 'round' }, learner(6), GUITAR).v).toBe('G0');
  });
  it('the frontier by the stub’s known steps (a take only)', () => {
    expect(lhRungFor({ level: 0 }, { kind: 'take' }, learner(0, ['g-shell-1']), GUITAR)).toMatchObject({ v: 'G2', frontier: true });
    expect(lhRungFor({ level: 0 }, { kind: 'take' }, learner(0), GUITAR).v).toBe('G0');
    expect(lhRungFor({ level: 0 }, { kind: 'take', mic: true }, learner(0, ['g-shell-1']), GUITAR).v).toBe('G0');
  });
  it('the hits follow the stub’s rhythm rung through the shared hit planner, voiced by the stub', () => {
    const st = STAGES.find((s) => s.code === '3d')!;
    for (const [lv, n] of [[0, 2], [2, 8]] as const) {
      const comp = lhRungFor({ level: lv }, { kind: 'round' }, learner(lv, ['g-shell-1']), GUITAR);
      const plan = stageLhPlan(st, comp, { profile: GUITAR })!;
      expect(plan.pattern).toBe(RHYTHM_PATTERN[GUITAR.rhythms[lv]]);
      const hits = lhHits(plan, [C7, F7], 4, 16, 0);
      // one hit a chord (R0), half notes (R1: beats 1 and 3)
      expect(hits.length, `level ${lv}`).toBe(n);
      const v = GUITAR.voice(comp.v, { spans: [C7, F7], hits, meter: 4, keyPcs: [0, 2, 4, 5, 7, 9, 10] });
      expect(v.map((x) => x.ps.map(mod))).toEqual(lv === 0 ? [[0, 7], [5, 0]] : [...Array(4).fill([4, 10]), ...Array(4).fill([9, 3])]);
    }
  });
  it('the credit: the stub’s rung through the same partLog → alsoPasses path, one record per rung at its level, one source', () => {
    const step = Object.keys(STEP_ALSO).find((id) => id.startsWith('k-istage-'))!;
    const at = (d: number) => new Date(Date.UTC(2026, 11, 1 + d, 9)).toISOString();
    const log = [0, 1].map((d) => ({ at: at(d), bpm: 100, chord: true as const, rung: 'G2' }));
    const ps = alsoPasses([0, 7].map((key) => ({ levelId: step, tier: 6, key, partLog: log })), GUITAR);
    expect(ps.map((p) => [p.exerciseId, p.tier, p.key, p.srcKey])).toEqual([
      ['also:lhharmony:lhcomp-G2:2', 2, 0, lhCompSource('lhharmony')],
      ['also:lhharmony:lhcomp-G2:2', 2, 7, lhCompSource('lhharmony')],
    ]);
  });
  it('the brief reads the stub’s names', () => {
    expect(lhBrief({ v: 'G2', r: 'R1', why: 'level', by: { sub: 'gcomp', level: 2 } }, GUITAR).why.en).toBe('Set by your Guitar level (Comping L2), not by this stage.');
  });
});

describe('no piano literal in lhRung.ts outside PIANO_LH', () => {
  it('the shared part (before the PIANO_LH marker, comments stripped) names no rung, sub-area, step, register or instrument', () => {
    const src = readFileSync('src/engine/improv/lhRung.ts', 'utf8');
    const cut = src.indexOf('// ───────────────────────────── PIANO_LH');
    expect(cut).toBeGreaterThan(0);
    const shared = src
      .slice(0, cut)
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(shared).not.toMatch(/piano/i);
    expect(shared).not.toMatch(/'(V[0-5]|W[12]|M)'/);
    expect(shared).not.toMatch(/lhharmony|'bass'|k-lh-|voicings-|accomp-/);
    // no MIDI register number (middle C, the walking split, a root's octave)
    expect(shared).not.toMatch(/\b(2[89]|[3-9]\d)\b/);
  });
});
