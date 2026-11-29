// SPEC-DIAGNOSTIC-FEEDBACK §10: diag-low-conf, diag-neutral, diag-never-pass, diag-perf, diag-mic-limits, diag-lines.

import { beforeAll, describe, expect, it } from 'vitest';
import { analyzeTake } from '../src/engine/drills/analyze';
import { generate } from '../src/engine/drills/generate';
import { applyTake, newItem } from '../src/engine/drills/ladder';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { diagnose, withDiag, type DiagInput } from '../src/engine/diagnose';
import { detectable } from '../src/engine/diagnose/cases';
import { askOf, CATALOGUE, lineFor, type LineParams } from '../src/engine/diagnose/lines';
import { align, candidates, type Cluster } from '../src/engine/diagnose/notes';
import { withDiagTrace, withLabel, voidClass } from '../src/storage/takeTraces';
import type { TakeTrace } from '../src/engine/drills/tendency';
import { CAL, precise, verdictOf } from './diagGen';

const sc = (o: Partial<DrillSpec>): DrillSpec => ({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', octaves: 2, ...o }) as DrillSpec;
const base = (d: Drill, p: PlayedNote[], o: Partial<DiagInput> = {}): DiagInput => ({ capMs: Infinity, site: 'drill', drill: d, played: p, verdict: verdictOf(d, 80, p).verdict, src: 'midi', clickBpm: 80, timed: true, ...o });
function deepFreeze<T>(x: T): T {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.freeze(x);
    for (const v of Object.values(x as object)) deepFreeze(v);
  }
  return x;
}

describe('diag-low-conf', () => {
  // the first diagnosis in a process generates and compiles the siblings (past the 50 ms cap on a cold start)
  beforeAll(() => void diagnose(base(generate(sc({})), precise(generate(sc({ motion: 'contrary' })), 80))));
  it('a take half parallel, half contrary is graded normally: no diagnosis, a near miss logged with its gate', () => {
    const I = generate(sc({}));
    const C = generate(sc({ motion: 'contrary' }));
    const pp = precise(I, 80);
    const pc = precise(C, 80);
    const mid = pp[Math.floor(pp.length / 2)].on;
    const half = [...pp.filter((n) => n.on < mid), ...pc.filter((n) => n.on >= mid)];
    const r = diagnose(base(I, half, { prevSpec: C.spec }));
    expect(r.diag).toBeUndefined();
    expect(r.wv).toBeUndefined();
    if (r.wvN) expect(r.wvN.gate).toMatch(/^G[1-9]$/);
  });

  it('a sloppy contrary take far from both is below the gate (G2 / G3): a near miss at most', () => {
    const I = generate(sc({}));
    const C = generate(sc({ motion: 'contrary' }));
    const p = precise(C, 80).filter((_, i) => i % 3 !== 0).map((n, i) => (i % 4 === 0 ? { ...n, pitch: n.pitch + 1 } : n));
    const r = diagnose(base(I, p, { prevSpec: C.spec }));
    expect(r.diag).toBeUndefined();
    expect(r.wvN).toBeDefined();
    expect(['G2', 'G3', 'G4', 'G5']).toContain(r.wvN?.gate);
  });
});

describe('diag-neutral', () => {
  it('analyzeTake is identical with diagnosis on and off; the diagnosis changes none of its inputs', () => {
    for (const [I, P] of [
      [sc({}), sc({ motion: 'contrary' })],
      [sc({ octaves: 1 }), sc({ octaves: 1, hands: 'L' })],
      [sc({ hands: 'R' }), sc({ hands: 'R', key: 2 })],
    ] as const) {
      const d = generate(I);
      const p = precise(generate(P), 80, { jitter: 15 });
      const off = analyzeTake(d, 80, p, CAL);
      const snapshot = JSON.stringify({ d, p });
      const r = diagnose(base(deepFreeze(structuredClone(d)), deepFreeze(structuredClone(p)), { prevSpec: P }));
      expect(r.diag).toBeDefined();
      const on = analyzeTake(d, 80, p, CAL);
      expect(on).toEqual(off);
      expect(JSON.stringify({ d, p })).toBe(snapshot);
      // the metrics carry `diag` only: every other field is the same object value
      const md = withDiag(off, r);
      const { diag, ...rest } = md;
      expect(diag).toBe(r.diag);
      expect(rest).toEqual(off);
      // the ladder reads the same take the same way with and without `diag`
      const st = newItem(d);
      expect(applyTake(st, md, 80, '2026-11-29T10:00:00.000Z')).toEqual(applyTake(st, off, 80, '2026-11-29T10:00:00.000Z'));
    }
  });
});

describe('diag timeout (§3.5)', () => {
  it('past the hard cap the take is not diagnosed: a near miss with gate "timeout"', () => {
    const I = generate(sc({}));
    let t = 0;
    const r = diagnose(base(I, precise(generate(sc({ motion: 'contrary' })), 80), { capMs: 50, now: () => (t += 20), prevSpec: sc({ motion: 'contrary' }) }));
    expect(r.diag).toBeUndefined();
    expect(r.wvN?.gate).toBe('timeout');
  });
});

describe('diag-never-pass', () => {
  it('only a failed take is diagnosed; a diagnosis never changes the verdict', () => {
    const I = generate(sc({}));
    const clean = precise(I, 80);
    expect(verdictOf(I, 80, clean).verdict).toBe('clean');
    expect(diagnose(base(I, clean)).diag).toBeUndefined();
    const C = precise(generate(sc({ motion: 'contrary' })), 80);
    for (const v of ['clean', 'almost'] as const) {
      const r = diagnose(base(I, C, { verdict: v, prevSpec: sc({ motion: 'contrary' }) }));
      expect(r.diag).toBeUndefined();
      expect(r.wvN).toBeUndefined();
    }
    const m = verdictOf(I, 80, C);
    const r = diagnose(base(I, C, { prevSpec: sc({ motion: 'contrary' }) }));
    expect(withDiag(m, r).verdict).toBe('not');
  });
});

describe('diag-perf', () => {
  it('24 alignments at the budget size (120 × 120 clusters) < 15 ms; a full diagnosis of a 4-octave HT scale < 15 ms', () => {
    const I = generate(sc({ octaves: 4, perBeat: 4 }));
    const C = generate(sc({ octaves: 4, perBeat: 4, motion: 'contrary', key: 2 }));
    const p = precise(C, 80);
    const inp = base(I, p, { prevSpec: sc({ octaves: 4, perBeat: 4, motion: 'contrary' }), rotationKey: 4 });
    expect(candidates(I.spec, I, { prevSpec: inp.prevSpec, rotationKey: 4, playedPcs: p.map((x) => x.pitch) }).length).toBeGreaterThanOrEqual(15);
    diagnose(inp); // warm (generation cache)
    const ts: number[] = [];
    // the median of 21 takes (a loaded machine preempts single runs)
    for (let i = 0; i < 21; i++) ts.push(diagnose(inp).ms);
    ts.sort((a, b) => a - b);
    expect(ts[10]).toBeLessThan(15);
    const mk = (n: number, off: number): Cluster[] => Array.from({ length: n }, (_, i) => [48 + ((i * 2 + off) % 36), 60 + ((i * 2 + off) % 24)]);
    const E = mk(120, 0);
    const P = mk(120, 1);
    const runs: number[] = [];
    for (let k = 0; k < 11; k++) {
      const t0 = performance.now();
      for (let i = 0; i < 24; i++) align(E, P);
      runs.push(performance.now() - t0);
    }
    runs.sort((a, b) => a - b);
    expect(runs[5]).toBeLessThan(15);
  });
});

describe('diag-mic-limits', () => {
  const heard = (d: Drill, share: number) => {
    const end = (Math.max(...d.notes.map((n) => n.beat)) * 60000) / 80;
    return Array.from({ length: 200 }, (_, i) => ({ t: (i / 199) * end, hz: i / 200 < share ? 440 : 0 }));
  };
  const micOf = (p: PlayedNote[]) => p.map((n) => ({ ...n, off: null, vel: 64 }));

  it('a one-hand case fires on the mic with a heard share ≥ 60 % on a timed take; never below it, never untimed', () => {
    const I = generate(sc({ hands: 'R' }));
    const p = micOf(precise(generate(sc({ hands: 'R', key: 2 })), 80));
    const ok = diagnose(base(I, p, { src: 'mic', frames: heard(I, 0.9), rotationKey: 2 }));
    expect(ok.diag?.case).toBe('key');
    expect(ok.diag?.micShadow).toBeUndefined();
    expect(diagnose(base(I, p, { src: 'mic', frames: heard(I, 0.4), rotationKey: 2 })).diag).toBeUndefined();
    expect(diagnose(base(I, p, { src: 'mic', rotationKey: 2 })).diag).toBeUndefined();
    expect(diagnose(base(I, p, { src: 'mic', frames: heard(I, 0.9), timed: false, rotationKey: 2 })).diag).toBeUndefined();
  });

  it('parallel octaves are ✗ on the mic: one hand for hands together never fires hands-missing; HT contrary is shadow only', () => {
    const I = generate(sc({ octaves: 1 }));
    const lh = micOf(precise(generate(sc({ octaves: 1, hands: 'L' })), 80));
    const r = diagnose(base(I, lh, { src: 'mic', frames: heard(I, 0.95), prevSpec: sc({ octaves: 1, hands: 'L' }) }));
    expect(r.diag?.case ?? 'none').not.toMatch(/^hands-(missing|extra)$/);
    // the YIN stream of a contrary take: one pitch per onset (the top note heard)
    const I2 = generate(sc({}));
    const C = precise(generate(sc({ motion: 'contrary' })), 80);
    const top = C.filter((n, _i, a) => !a.some((m) => Math.abs(m.on - n.on) < 1 && m.pitch > n.pitch));
    const r2 = diagnose(base(I2, micOf(top), { src: 'mic', frames: heard(I2, 0.95), prevSpec: sc({ motion: 'contrary' }) }));
    if (r2.diag) expect(r2.diag.micShadow).toBe(true);
    // the table: hands-missing / hands-extra / broken-block ✗ on the mic, voicing / inversion ✗; HT motion shadow only
    for (const c of ['hands-missing', 'hands-extra', 'broken-block', 'voicing', 'inversion'] as const) expect(detectable(c, 'mic', false).ok, c).toBe(false);
    expect(detectable('motion', 'mic', true)).toEqual({ ok: true, shadowOnly: true });
    expect(detectable('apart', 'mic', true)).toEqual({ ok: true, shadowOnly: true });
    expect(detectable('hands-other', 'mic', false)).toEqual({ ok: true, shadowOnly: false });
  });
});

describe('diag-lines', () => {
  const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
  const EMOJI = /\p{Extended_Pictographic}/u;
  const latinOutside = (he: string) => /[A-Za-z]/.test(he.replace(/⁨[^⁩]*⁩/g, ''));
  const check = (en: string, he: string) => {
    expect(words(en), en).toBeLessThanOrEqual(12);
    expect(EMOJI.test(en) || EMOJI.test(he), en).toBe(false);
    expect(latinOutside(he), he).toBe(false);
    expect(he).not.toBe('');
  };

  it('the §6.2 catalogue: en ≤ 12 words, no emoji, Latin runs isolated in Hebrew', () => {
    expect(CATALOGUE.length).toBeGreaterThanOrEqual(50);
    for (const r of CATALOGUE) check(r.en, r.he);
  });

  it('every phase-1a line the matchers can build, and its label question', () => {
    const k = (name: string, minor: boolean) => ({ name, minor });
    const ps: LineParams[] = [
      { case: 'motion', played: 'contrary' },
      { case: 'motion', played: 'parallel' },
      { case: 'hands-missing', missing: 'L' },
      { case: 'hands-missing', missing: 'R' },
      { case: 'hands-extra', intended: 'R' },
      { case: 'hands-other', played: 'L' },
      ...[1, 2, 3, 4].flatMap((a) => [1, 2, 3, 4].filter((b) => b !== a).map((b) => ({ case: a < b ? 'octaves-fewer' : 'octaves-more', played: a, intended: b }) as LineParams)),
      { case: 'apart', played: 'octave', intended: 'tenth' },
      { case: 'apart', played: 'sixth', intended: 'octave' },
      { case: 'key', played: k('D♭', false), intended: k('F♯', true) },
      { case: 'relative', played: k('F♯', true), intended: k('A', false) },
      { case: 'mode', played: k('A', true), intended: k('A', false) },
      { case: 'scale-type', played: 'G', type: 'harmonic', has: 'G♯' },
      { case: 'kind', played: 'sevenths', intended: 'scale' },
      { case: 'previous-item', what: { en: 'contrary motion', he: 'תנועה נגדית' } },
      { case: 'direction' },
      { case: 'broken-block', what: 'triads', played: 'block' },
      { case: 'broken-block', what: 'sevenths', played: 'broken' },
      { case: 'subdivision-faster', played: 4, intended: 2 },
      { case: 'subdivision-slower', played: 1, intended: 3 },
      { case: 'swing', played: 'swung' },
      { case: 'swing', played: 'straight' },
      { case: 'beat-offset', beats: 1 },
      { case: 'beat-offset', beats: -1 },
      { case: 'beat-offset', beats: 0.5 },
    ];
    for (const p of ps) {
      const l = lineFor(p);
      check(l.en, l.he);
      const a = askOf(l);
      expect(a.en.endsWith('?')).toBe(true);
      expect(a.he.endsWith('?')).toBe(true);
    }
    expect(askOf(lineFor({ case: 'motion', played: 'contrary' })).en).toBe('You played contrary motion?');
  });
});

describe('diag telemetry (trace v5)', () => {
  it('a trace takes v5 with wv / wvN only when it carries one; the label lands on it; void-class traces stay out of the pools', () => {
    const t: TakeTrace = { v: 4 as const, id: 'x', fam: 'scales', at: '2026-11-29T00:00:00.000Z', bpm: 80, ioi: 375, src: 'midi' as const, kind: 'normal' as const, verdict: 'not' as const, lead: 0, drift: null };
    expect(withDiagTrace(t, {})).toBe(t);
    const wv = { c: 'motion' as const, cls: 'void' as const, to: 'y', dI: 0.6, dC: 0.03, e: 0.6, conf: 0.9, shown: false, src: 'midi' as const };
    const t5 = withDiagTrace(t, { wv });
    expect(t5.v).toBe(5);
    expect(voidClass(t5)).toBe(true);
    expect(withLabel(t5, 'right').wv?.label).toBe('right');
    const n5 = withDiagTrace(t, { wvN: { c: 'key', to: 'z', dI: 0.4, dC: 0.2, e: 0.4, gate: 'G2' } });
    expect(voidClass(n5)).toBe(false);
    expect(withLabel(n5, 'wrong').wvN?.label).toBe('wrong');
  });
});
