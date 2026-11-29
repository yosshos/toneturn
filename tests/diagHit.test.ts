// SPEC-DIAGNOSTIC-FEEDBACK §10 diag-hit: every generated delta with e ≥ 0.25, played precisely (with timing noise),
// gives its own case on ≥ 85 % of takes and another case on none; every Phase 1 case is reachable on an HT 2-octave
// scale and on an HT arpeggio (motion included, S7), the one-hand cases on a one-hand item.

import { describe, expect, it } from 'vitest';
import { generate, rhBase } from '../src/engine/drills/generate';
import type { PlayedNote } from '../src/engine/drills/types';
import type { DrillSpec } from '../src/engine/drills/types';
import { diagnose, type CaseId } from '../src/engine/diagnose';
import { align, candidates, expClusters } from '../src/engine/diagnose/notes';
import { precise, verdictOf } from './diagGen';

const SEEDS = [1, 2, 3, 4, 5, 6];

function sweep(I: DrillSpec, prev: DrillSpec | null = null) {
  const Id = generate(I);
  const reached = new Set<CaseId>();
  const rows: { to: string; case: CaseId; right: number; wrong: number; n: number; e: number }[] = [];
  // every candidate the matcher would build for a take of this item (the key candidates follow the played notes: each
  // delta's own take builds its list)
  const probe = candidates(I, Id, { prevSpec: prev, playedPcs: Id.notes.map((n) => n.pitch) });
  for (const c of probe) {
    if (!c.drill) continue;
    const e = align(expClusters(Id), c.clusters).D;
    if (e < 0.25) continue;
    let right = 0;
    let wrong = 0;
    let n = 0;
    for (const seed of SEEDS) {
      const p = precise(c.drill, 80, { jitter: 25, seed });
      const m = verdictOf(Id, 80, p);
      if (m.verdict !== 'not') continue;
      n++;
      const r = diagnose({ capMs: Infinity, site: 'drill', drill: Id, played: p, verdict: m.verdict, src: 'midi', clickBpm: 80, timed: true, prevSpec: prev });
      if (r.diag?.case === c.case) {
        right++;
        reached.add(c.case);
      } else if (r.diag) wrong++;
    }
    rows.push({ to: c.drill.itemId, case: c.case, right, wrong, n, e });
  }
  return { rows, reached };
}

describe('diag-hit', () => {
  it('HT 2-octave A major scale: every delta with e ≥ 0.25 → its case ≥ 85 %, another case 0 %', { timeout: 120_000 }, () => {
    const prev = { family: 'scales', kind: 'scale', key: 2, hands: 'R', octaves: 1 } as DrillSpec; // a two-axis previous item
    const { rows, reached } = sweep({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', octaves: 2 }, prev);
    expect(rows.length).toBeGreaterThan(10);
    for (const r of rows) {
      expect(r.n, r.to).toBeGreaterThan(0);
      expect(r.wrong, `${r.to} wrong`).toBe(0);
      expect(r.right / r.n, `${r.to} ${r.case}`).toBeGreaterThanOrEqual(0.85);
    }
    for (const c of ['motion', 'apart', 'hands-missing', 'octaves-fewer', 'octaves-more', 'kind', 'key', 'relative', 'previous-item'] as CaseId[]) expect(reached.has(c), c).toBe(true);
  });

  it('HT 2-octave C minor arpeggio (contrary included, S7)', { timeout: 120_000 }, () => {
    const { rows, reached } = sweep({ family: 'arpeggios', kind: 'arp-triad', key: 0, hands: 'RL', octaves: 2, minor: true });
    for (const r of rows) {
      expect(r.wrong, `${r.to} wrong`).toBe(0);
      expect(r.right / r.n, `${r.to} ${r.case}`).toBeGreaterThanOrEqual(0.85);
    }
    for (const c of ['motion', 'hands-missing', 'octaves-fewer', 'octaves-more', 'kind', 'key', 'relative'] as CaseId[]) expect(reached.has(c), c).toBe(true);
  });

  it('one-hand items: hands-extra and hands-other; the harmonised ladder: block for broken', { timeout: 120_000 }, () => {
    const a = sweep({ family: 'scales', kind: 'scale', key: 3, hands: 'R', octaves: 2 });
    for (const r of a.rows) expect(r.wrong, r.to).toBe(0);
    expect(a.reached.has('hands-extra')).toBe(true);
    expect(a.reached.has('hands-other')).toBe(true);
    const b = sweep({ family: 'k-sharm', kind: 'hl-3b', key: 7, hands: 'R', octaves: 1, option: 0 });
    for (const r of b.rows) expect(r.wrong, r.to).toBe(0);
    expect(b.reached.has('broken-block')).toBe(true);
  });

  it('the pre-cap rules: up only (direction), the pitch-class rule (mode, scale type)', () => {
    const I = generate({ family: 'scales', kind: 'scale', key: 9, hands: 'R', octaves: 2 });
    // up only: the ascent and its top, then stop
    const top = Math.max(...I.notes.map((n) => n.pitch));
    const upTo = I.notes.findIndex((n) => n.pitch === top);
    const up = precise({ ...I, notes: I.notes.slice(0, upTo + 1) }, 80, { jitter: 20 });
    const mu = verdictOf(I, 80, up);
    const ru = diagnose({ capMs: Infinity, site: 'drill', drill: I, played: up, verdict: mu.verdict, src: 'midi', clickBpm: 80, timed: true });
    expect(ru.diag?.case).toBe('direction');
    expect(ru.diag?.cls).toBe('graded');
    // A natural minor played for A major: mode (graded + line)
    const nat = precise(generate({ family: 'scales', kind: 'scale', key: 9, hands: 'R', octaves: 2, minor: true, scale: 'natural' }), 80, { jitter: 20 });
    const rn = diagnose({ capMs: Infinity, site: 'drill', drill: I, played: nat, verdict: verdictOf(I, 80, nat).verdict, src: 'midi', clickBpm: 80, timed: true });
    expect(rn.diag?.case).toBe('mode');
    expect(rn.diag?.cls).toBe('graded');
    expect(rn.diag?.line.en).toBe('You played A minor. This one is A major.');
    // A natural minor played for A harmonic minor: scale type, "You played G. Harmonic minor has G♯."
    const H = generate({ family: 'scales', kind: 'scale', key: 9, hands: 'R', octaves: 2, minor: true, scale: 'harmonic' });
    const rh = diagnose({ capMs: Infinity, site: 'drill', drill: H, played: nat, verdict: verdictOf(H, 80, nat).verdict, src: 'midi', clickBpm: 80, timed: true });
    expect(rh.diag?.case).toBe('scale-type');
    expect(rh.diag?.cls).toBe('graded');
    expect(rh.diag?.line.en).toBe('You played G. Harmonic minor has G♯.');
  });
});

/** A hand-written take (not from the matcher's own generator call): a list of steps, each the pitches played together. */
function written(steps: number[][], bpm = 80): PlayedNote[] {
  const ms = 60000 / bpm / 2;
  return steps.flatMap((ps, i) => ps.map((pitch) => ({ pitch, on: i * ms + ((i * 7) % 5) - 2, off: i * ms + ms * 0.8, vel: 70 })));
}
const MAJ = [0, 2, 4, 5, 7, 9, 11];
const deg = (tonic: number, k: number) => tonic + 12 * Math.floor(k / 7) + MAJ[((k % 7) + 7) % 7];
const upDown = (n: number) => [...Array.from({ length: n + 1 }, (_, k) => k), ...Array.from({ length: n }, (_, k) => n - 1 - k)];

describe('diag-hit, hand-written deltas (beyond candidates())', () => {
  const t = rhBase(9);
  const run = (I: DrillSpec, p: PlayedNote[], prev: DrillSpec | null = null) => {
    const d = generate(I);
    const m = verdictOf(d, 80, p);
    expect(m.verdict).toBe('not');
    return diagnose({ capMs: Infinity, site: 'drill', drill: d, played: p, verdict: m.verdict, src: 'midi', clickBpm: 80, timed: true, prevSpec: prev });
  };
  it('contrary written out by hand for a parallel HT octave: motion', () => {
    const p = written(upDown(7).map((k) => [...new Set([deg(t, k), deg(t, -k)])]));
    expect(run({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', octaves: 1 }, p).diag?.case).toBe('motion');
  });
  it('the right hand alone, by hand, for HT: hands-missing', () => {
    const p = written(upDown(7).map((k) => [deg(t, k)]));
    expect(run({ family: 'scales', kind: 'scale', key: 9, hands: 'RL', octaves: 1 }, p).diag?.case).toBe('hands-missing');
  });
  it('two octaves by hand for one: octaves-more', () => {
    const p = written(upDown(14).map((k) => [deg(t, k)]));
    expect(run({ family: 'scales', kind: 'scale', key: 9, hands: 'R', octaves: 1 }, p).diag?.case).toBe('octaves-more');
  });
  it('E major by hand for A major (one hand, 2 octaves): key', () => {
    const e = rhBase(4);
    const p = written(upDown(14).map((k) => [deg(e, k)]));
    expect(run({ family: 'scales', kind: 'scale', key: 9, hands: 'R', octaves: 2 }, p).diag?.case).toBe('key');
  });
  it('an arpeggio previous item two axes away (RH, minor) played for the HT 2-octave major arpeggio: previous-item', () => {
    // (a 1-octave arpeggio has 7 notes, below G6's 8: the previous item here keeps two octaves)
    const prev = { family: 'arpeggios', kind: 'arp-triad', key: 0, hands: 'R', octaves: 2, minor: true } as DrillSpec;
    const r = run({ family: 'arpeggios', kind: 'arp-triad', key: 0, hands: 'RL', octaves: 2 }, precise(generate(prev), 80, { jitter: 15 }), prev);
    expect(r.diag?.case).toBe('previous-item');
    expect(r.diag?.cls).toBe('void');
  });
});
