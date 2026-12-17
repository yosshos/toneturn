// The piano canon, wave 2 (.claude/docs-src/canon-gap.md §2 D, §3 items 1–4 and 7; owner decisions 2026-12-07): new
// steps in the shared harmony ladder (harmLadder.ts) — 7th chords in all inversions (block, broken), open triads, drop
// 2&4 on every scale, shells, diatonic quartal, the owner's two-hand A / B, rootless A / B, block 9ths. The pitches on C
// major, a flat key and a minor key; the iii / vii 11 rule, the viiø shell, the quartal augmented 4th; every key playable;
// the wiring (tiers, rows, edges, open sources) and a session that does not bloat.

import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, specDrills } from '../src/engine/drills/plan';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { H_SCALES, ladderEvents, genHarmPiano, hMeter, isLadderStepKind, WAVE2_STEPS, type HEv, type HStep } from '../src/engine/drills/harmLadder';
import { SUB_SPEC_ROWS } from '../src/engine/offer/subSpecs';
import { keyLadderPicks, openKeyRungs, rungIdOf } from '../src/engine/drills/keyIndex';
import { topRungs, openUntil } from '../src/engine/drills/topLadder';
import { edgesInto } from '../src/engine/offer/graph';
import { contentTier } from '../src/engine/contentTier';
import { HARMONY_ORDER_TIER } from '../src/engine/harmonyOrder';
import { areaOf } from '../src/engine/drills/ladderAreas';
import type { DrillSpec } from '../src/engine/drills/types';
import type { LevelDef } from '../src/engine/drills/generate';
import { expectGateFloor } from './helpers/subGateFloor';

const fams = families('piano');
const sharm = fams.find((f) => f.id === 'k-sharm')!;
const lvl = (id: string) => sharm.levels.find((l) => l.id === id)!;
const NAME = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const nm = (p: number) => NAME[((p % 12) + 12) % 12];
const names = (ps: number[]) => ps.map(nm).join(' ');
const MAJ = H_SCALES[0];
const HARM = H_SCALES[7];
const SIX = H_SCALES[9];
/** The events of a step in a key (key = the tonic's pitch class; the tonic placed from C3). */
const evs = (step: HStep, key: number, sc = MAJ): HEv[] => ladderEvents(key, sc, step, 48 + key, 1);
/** The chords (block events) as note names, low → high. */
const chords = (step: HStep, key: number, sc = MAJ) => evs(step, key, sc).filter((e) => e.ps.length > 1).map((e) => names(e.ps));
const handsOf = (e: HEv) => ({ L: names(e.ps.slice(0, e.lh ?? 0)), R: names(e.ps.slice(e.lh ?? 0)) });

type Row = 'major' | 'minor';
/** [rung id (tag:id), rows, home tier] — every wave-2 rung, open for good. */
const WIRED: [string, Row[], number][] = [
  // (k-sharm-57 / -58 at Level 4 since CALIBRATION-PIANO-GRADES §5.2, 2026-12-12)
  ['k-sharm-57', ['major'], 4], ['k-sharm-58', ['minor'], 4],
  ['k-sharm-53', ['major'], 4], ['k-sharm-54', ['minor'], 4],
  ['k-sharm-49', ['major'], 5], ['k-sharm-50', ['minor'], 5], ['k-sharm-51', ['major'], 5], ['k-sharm-52', ['minor'], 5],
  ['k-sharm-62', ['major'], 5], ['k-sharm-59', ['major'], 5],
  ['harris:k-sharm-50', ['major', 'minor'], 6],
  ['k-sharm-55', ['major'], 6], ['k-sharm-56', ['minor'], 6], ['k-sharm-60', ['major'], 6], ['k-sharm-61', ['major'], 6],
  ['k-sharm-63', ['major'], 6], ['k-sharm-64', ['minor'], 6],
];
const at = (root: number, g: Row, t: number, rid: string) => openKeyRungs(fams, root, g, t).built.filter((b) => rungIdOf(b.rung) === rid);

describe('7th chords in all four inversions (D5, approved item 1)', () => {
  it('C major: each degree root, 1st, 2nd, 3rd inversion; viiø too', () => {
    const c = chords('7i', 0);
    expect(c.slice(0, 4)).toEqual(['C E G B', 'E G B C', 'G B C E', 'B C E G']);
    expect(c.slice(24, 28)).toEqual(['B D F A', 'D F A B', 'F A B D', 'A B D F']);
    // up 8 degrees × 4, down 7 × 4
    expect(c.length).toBe(60);
  });
  it('a flat key (E♭) and a minor key (C harmonic minor)', () => {
    expect(chords('7i', 3).slice(4, 8)).toEqual(['F A♭ C E♭', 'A♭ C E♭ F', 'C E♭ F A♭', 'E♭ F A♭ C']);
    // i = CmMaj7, III+ = E♭maj7♯5, vii°7 = B D F A♭
    const h = chords('7i', 0, HARM);
    expect(h[0]).toBe('C E♭ G B');
    expect(h[8]).toBe('E♭ G B D');
    expect(h[24]).toBe('B D F A♭');
  });
  it('broken: the same four shapes as 16ths', () => {
    const b = evs('7ia', 0).slice(0, 16).map((e) => nm(e.ps[0]));
    expect(b.join(' ')).toBe('C E G B E G B C G B C E B C E G');
    expect(evs('7ia', 0).every((e) => e.ps.length === 1)).toBe(true);
  });
  it('Harris: the chord and the diminished of each degree inverted (C6, then B°7 on D)', () => {
    const h = chords('7i', 0, SIX);
    expect(h.slice(0, 4)).toEqual(['C E G A', 'E G A C', 'G A C E', 'A C E G']);
    expect(h.slice(4, 8)).toEqual(['D F A♭ B', 'F A♭ B D', 'A♭ B D F', 'B D F A♭']);
  });
});

describe('open triads (D3, approved item 2, owner Q4)', () => {
  it('C major: the drop 2 of root position, 1st and 2nd inversion; LH the bottom note', () => {
    const e = evs('ot', 0);
    expect(e.slice(0, 3).map(handsOf)).toEqual([{ L: 'E', R: 'C G' }, { L: 'G', R: 'E C' }, { L: 'C', R: 'G E' }]);
    // the root-position open triad spans a 10th, the 2nd-inversion one is 1-5-10
    expect(e[0].ps[2] - e[0].ps[0]).toBe(15);
    expect(e[2].ps[2] - e[2].ps[0]).toBe(16);
  });
  it('a flat key (B♭) and C harmonic minor', () => {
    expect(chords('ot', 10).slice(0, 3)).toEqual(['D B♭ F', 'F D B♭', 'B♭ F D']);
    expect(chords('ot', 0, HARM).slice(6, 9)).toEqual(['G E♭ B', 'B G E♭', 'E♭ B G']);
  });
  it('Harris: the skip-rule triad of each degree, drop 2 (C–E–G, D–F–G♯ …)', () => {
    expect(chords('ot', 0, SIX).slice(0, 3)).toEqual(['E C G', 'F D A♭', 'G E A']);
  });
});

describe('shells on every degree (D7, approved item 7, owner Q7)', () => {
  it('C major: 1-3-7 in the LH, then LH root / RH 7-3; viiø = 1-♭3-♭7', () => {
    const e = evs('sh', 0);
    expect(e.slice(0, 2).map(handsOf)).toEqual([{ L: 'C E B', R: '' }, { L: 'C', R: 'B E' }]);
    expect(e.slice(12, 14).map(handsOf)).toEqual([{ L: 'B D A', R: '' }, { L: 'B', R: 'A D' }]);
  });
  it('A♭ major (ii = B♭m7) and C harmonic minor (vii°7 = B D A♭)', () => {
    expect(handsOf(evs('sh', 8)[2])).toEqual({ L: 'B♭ D♭ A♭', R: '' });
    expect(handsOf(evs('sh', 0, HARM)[12])).toEqual({ L: 'B D A♭', R: '' });
  });
});

describe('diatonic quartal chords (D16, owner Q6)', () => {
  it('stacked scale 4ths on every degree, the augmented 4th where the scale has it (F–B in C)', () => {
    const c = chords('q3', 0);
    expect(c.slice(0, 7)).toEqual(['C F B', 'D G C', 'E A D', 'F B E', 'G C F', 'A D G', 'B E A']);
    const ivs = evs('q3', 0).flatMap((e) => [e.ps[1] - e.ps[0], e.ps[2] - e.ps[1]]);
    expect(new Set(ivs)).toEqual(new Set([5, 6]));
  });
  it('4 notes: LH the bottom note; in D♭', () => {
    const e = evs('q4', 1);
    expect(handsOf(e[0])).toEqual({ L: 'D♭', R: 'G♭ C F' });
  });
});

describe('the owner’s two-hand voicings A / B (D14b, approved item 4)', () => {
  it('C major: Cmaj7 A = LH E–B / RH D–G–C, B = LH B–E / RH A–D–G; G7 the same rule', () => {
    const e = evs('w2', 0);
    expect(handsOf(e[0])).toEqual({ L: 'E B', R: 'D G C' });
    expect(handsOf(e[1])).toEqual({ L: 'B E', R: 'A D G' });
    expect(handsOf(e[8])).toEqual({ L: 'B F', R: 'A D G' });
    expect(handsOf(e[9])).toEqual({ L: 'F B', R: 'E A D' });
  });
  it('iii and vii take the 11, never the ♭9 (Em7: A; Bø: E)', () => {
    const e = evs('w2', 0);
    expect(handsOf(e[4])).toEqual({ L: 'G D A', R: 'B E' });
    expect(handsOf(e[12])).toEqual({ L: 'D A E', R: 'F B' });
    // no F over E, no C over B in any A / B form of those degrees
    for (const i of [4, 5]) expect(e[i].ps.map(nm)).not.toContain('F');
    for (const i of [12, 13]) expect(e[i].ps.map(nm)).not.toContain('C');
  });
  it('F major (vi = Dm7 takes its diatonic 9th E)', () => {
    expect(handsOf(evs('w2', 5)[10])).toEqual({ L: 'F C E', R: 'A D' });
  });
  it('minor 7th and half-diminished degrees: their own A (LH 3-7-9 / RH 5-1) and B (LH 7-3-5 / RH 1-11), no 13 (owner 2026-12-07)', () => {
    const e = evs('w2', 0);
    // C major: Dm7, Em7 (the 11 for the ♭9), Am7, Bø7 (♭5 for the 5, the 11 for the ♭9)
    expect([2, 3, 4, 5, 10, 11, 12, 13].map((i) => handsOf(e[i]))).toEqual([
      { L: 'F C E', R: 'A D' }, { L: 'C F A', R: 'D G' },
      { L: 'G D A', R: 'B E' }, { L: 'D G B', R: 'E A' },
      { L: 'C G B', R: 'E A' }, { L: 'G C E', R: 'A D' },
      { L: 'D A E', R: 'F B' }, { L: 'A D F', R: 'B E' },
    ]);
    // B♭ major ii = Cm7, the owner's example: A = LH E♭-B♭-D / RH G-C, B = LH B♭-E♭-G / RH C-F
    const f = evs('w2', 10);
    expect([f[2], f[3]].map(handsOf)).toEqual([{ L: 'E♭ B♭ D', R: 'G C' }, { L: 'B♭ E♭ G', R: 'C F' }]);
    // the right hand sits above the left; the maj7 / dominant degrees keep LH 2 / RH 3, the m7 / ø7 ones LH 3 / RH 2
    for (let k = 0; k < 12; k++)
      for (const x of evs('w2', k)) {
        expect(x.ps[x.lh!]).toBeGreaterThan(x.ps[x.lh! - 1]);
        expect(x.ps.length).toBe(5);
      }
    expect(e.map((x) => x.lh).slice(0, 14)).toEqual([2, 2, 3, 3, 3, 3, 2, 2, 2, 2, 3, 3, 3, 3]);
  });
});

describe('rootless A / B in the LH (D9b, owner Q8)', () => {
  it('C major: maj7 / m7 A = 3-5-7-9, B = 7-9-3-5; the dominant 3-13-7-9 / 7-9-3-13', () => {
    const e = evs('rl', 0).map((x) => names(x.ps));
    expect(e.slice(0, 4)).toEqual(['E G B D', 'B D E G', 'F A C E', 'C E F A']);
    expect(e.slice(8, 10)).toEqual(['B E F A', 'F A B E']);
    expect(evs('rl', 0).every((x) => x.lh === 4)).toBe(true);
  });
  it('Em7 in C uses A (the 11), not F♯ or F; Bø uses E', () => {
    const e = evs('rl', 0).map((x) => names(x.ps));
    expect(e.slice(4, 6)).toEqual(['G A B D', 'D G A B']);
    expect(e.slice(12, 14)).toEqual(['D E F A', 'A D E F']);
  });
  it('B♭ major: the V (F7) as 3-13-7-9 = A D E♭ G', () => {
    expect(names(evs('rl', 10)[8].ps)).toBe('A D E♭ G');
  });
  it('every form inside one fixed LH range (top <= G4, bottom >= C3, A2 at the lowest), whatever tonic register, in all 12 keys and every mode', () => {
    let low = 0;
    let all = 0;
    for (let k = 0; k < 12; k++)
      for (const sc of H_SCALES.slice(0, 7))
        for (const tonic of [36 + k, 48 + k, 60 + k]) for (const x of ladderEvents(k, sc, 'rl', tonic, 1)) {
          const span = x.ps[x.ps.length - 1] - x.ps[0];
          expect(span).toBeLessThanOrEqual(12);
          expect(x.ps[0], `${k}`).toBeGreaterThanOrEqual(45);
          expect(x.ps[x.ps.length - 1], `${k}`).toBeLessThanOrEqual(67);
          all++;
          if (x.ps[0] < 48) low++;
        }
    expect(low / all).toBeLessThan(0.2);
  });
  it('A and B of a degree, and one degree to the next, never jump an octave (the voices move by at most a 6th)', () => {
    // Cmaj7: A = E3 G3 B3 D4, B = B3 D4 E4 G4 (B and D held, E and G up); every move keeps the range above
    expect(evs('rl', 0).slice(0, 2).map((x) => x.ps)).toEqual([[52, 55, 59, 62], [59, 62, 64, 67]]);
    for (let k = 0; k < 12; k++) {
      const e = evs('rl', k);
      for (let i = 1; i < e.length; i++) {
        const mid = (ps: number[]) => ps.reduce((a, p) => a + p, 0) / ps.length;
        expect(Math.abs(mid(e[i].ps) - mid(e[i - 1].ps)), `key ${k} #${i}`).toBeLessThanOrEqual(9);
      }
    }
  });
});

describe('block 9ths and drop 2&4 on every scale (D6, D12)', () => {
  it('C major: LH root, RH 3-5-7-9; the diatonic 9th as the arpeggios have it', () => {
    const e = evs('9b', 0);
    expect(handsOf(e[0])).toEqual({ L: 'C', R: 'E G B D' });
    expect(handsOf(e[2])).toEqual({ L: 'E', R: 'G B D F' });
  });
  it('drop 2&4 runs on the major, the modes and harmonic / melodic minor (k-sharm-55 / -56)', () => {
    expect(lvl('k-sharm-55').specs.map((s) => (s as { option?: number }).option)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(lvl('k-sharm-56').specs.map((s) => (s as { option?: number }).option)).toEqual([7, 8]);
    // C major, the melody on the tonic (Dm7 under C, as the ladder's drop forms walk the melody): D and A in the LH, F and C in the RH
    const d = genHarmPiano({ family: 'k-sharm', kind: 'hl-d24', hands: 'RL', option: 0, key: 0 } as DrillSpec);
    const first = d.notes.filter((n) => n.beat === 0).sort((a, b) => a.pitch - b.pitch);
    expect(first.map((n) => `${n.hand}${nm(n.pitch)}`)).toEqual(['LD', 'LA', 'RF', 'RC']);
  });
  it('the guitar runs drop 2&4 on the seven-note scales, every chord placed on both string sets', () => {
    const g = (guitarCatalog() as { id: string; levels: LevelDef[] }[]).find((f) => f.id === 'g-harm')!.levels.find((l) => l.id === 'g-harm-17')!;
    g.specs.forEach((_, k) => {
      for (const d of specDrills(g, k, 'fifths-up')) expect(new Set(d.notes.map((n) => n.chordId)).size, d.itemId).toBe(15);
    });
  });
});

describe('every new level: 12 keys, playable, spelled, titled', () => {
  const NEW = Array.from({ length: 16 }, (_, i) => `k-sharm-${49 + i}`);
  it('notes in range, hand spans sane, chord sets graded, titles in both languages', () => {
    for (const id of NEW) {
      const l = lvl(id);
      expect(l.title.en.length > 0 && l.title.he.length > 0, id).toBe(true);
      expect(/[֐-׿]/.test(l.title.he), id).toBe(true);
      l.specs.forEach((_, k) => {
        for (const d of specDrills(l, k, 'fifths-up')) {
          expect(d.notes.length).toBeGreaterThan(0);
          expect(d.title.en.length > 0 && /[֐-׿]/.test(d.title.he), d.itemId).toBe(true);
          for (const n of d.notes) expect(n.pitch >= 28 && n.pitch <= 96, `${d.itemId} ${n.pitch}`).toBe(true);
          // per onset and hand: one hand within an octave; the owner's two-hand m7 A on iii / vii (LH 3-7-11, Em7 = G-D-A)
          // is a 9th (14 semitones), so the two-hand step allows that
          const by = new Map<string, number[]>();
          for (const n of d.notes) by.set(`${n.beat}|${n.hand}`, [...(by.get(`${n.beat}|${n.hand}`) ?? []), n.pitch]);
          const lim = d.spec.kind === 'hl-w2' ? 14 : 12;
          for (const [k2, ps] of by) expect(Math.max(...ps) - Math.min(...ps), `${d.itemId} ${k2}`).toBeLessThanOrEqual(lim);
          if (d.goal.chordSets) expect(d.goal.chordSets.length).toBeGreaterThan(0);
        }
      });
    }
  });
  it('the seven-note forms are spelled by the key (F♯ in D, C♭ in G♭)', () => {
    const d = genHarmPiano({ family: 'k-sharm', kind: 'hl-sh', hands: 'RL', option: 0, key: 2 } as DrillSpec);
    expect(d.notes.some((n) => (n as { spell?: string }).spell === 'F♯')).toBe(true);
    const g = genHarmPiano({ family: 'k-sharm', kind: 'hl-7i', hands: 'R', option: 0, key: 6 } as DrillSpec);
    expect(g.notes.some((n) => (n as { spell?: string }).spell === 'C♭')).toBe(true);
  });
  it('the new item ids are new (no existing level keeps a changed id): the k-sharm-1…48 specs are unchanged', () => {
    expect(sharm.levels.slice(0, 48).map((l) => l.id)).toEqual(Array.from({ length: 48 }, (_, i) => `k-sharm-${i + 1}`));
    expect(lvl('k-sharm-35').specs.map((s) => (s as { option?: number }).option)).toEqual([9, 10, 11, 12]);
  });
  it('every new kind has an area (harmony)', () => {
    for (const k of ['7i', '7ia', 'ot', 'sh', 'q3', 'q4', 'w2', 'rl', '9b', 'd24']) expect(areaOf('k-sharm', `hl-${k}`), k).toBe('harmony');
  });
});

describe('the wiring: tiers, rows, edges', () => {
  it('each rung at its home tier on its rows, absent below, open for good', () => {
    for (const [rid, rows, min] of WIRED)
      for (const g of rows) {
        // B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): present from the sub-area gate's reach (home − 1, the stretch), absent below
        expectGateFloor(at, g, min, rid);
        expect(at(0, g, 8, rid).length, `${rid} ${g} T8`).toBe(1);
      }
    for (const [rid, rows] of WIRED) for (const g of (['major', 'minor'] as Row[]).filter((x) => !rows.includes(x))) expect(at(0, g, 8, rid).length, `${rid} ${g}`).toBe(0);
  });
  it('the rows pick the key’s own scale: major option 0, minor option 7; Harris 9–12', () => {
    for (const [rid, rows] of WIRED)
      for (const g of rows) {
        const os = at(0, g, 8, rid)[0].lvl.specs.map((s) => (s as { option?: number }).option ?? 0);
        if (rid.startsWith('harris:')) expect(os.every((o) => o >= 9), rid).toBe(true);
        else expect(os, `${rid} ${g}`).toEqual([g === 'major' ? 0 : 7]);
      }
  });
  it('the content tier is the rung home tier', () => {
    for (const [rid, , min] of WIRED) {
      if (rid.includes(':')) continue;
      // SPEC-HARMONY-ORDER §3 (owner 2026-12-18): the order sets the level of the steps it moves (k-sharm-49 / -50 L5 → L4); the rung home
      // stays where the key ladder opens it, and never before the step's own level
      const ordered = HARMONY_ORDER_TIER.find(([x]) => x === rid)?.[1];
      expect(contentTier(rid), rid).toBe(ordered ?? min);
      if (ordered !== undefined) expect(min, rid).toBeGreaterThanOrEqual(ordered);
    }
  });
  it('each step waits for its source on the same scale', () => {
    const src = (id: string, o: number) => edgesInto(`tech:${id}`, { option: o }).filter((e) => e.source === 'canon').flatMap((e) => e.from.map((f) => `${f.node.replace('tech:', '')}~${f.pick}`));
    expect(src('k-sharm-49', 0)).toEqual(['k-sharm-13~^hl-7b#o0$', 'k-sharm-43~^hl-ti#o0$']);
    expect(src('k-sharm-49', 3)).toEqual(['k-sharm-13~^hl-7b#o3$', 'k-sharm-43~^hl-ti#o3$']);
    expect(src('k-sharm-50', 7)).toEqual(['k-sharm-14~^hl-7b#o7$', 'k-sharm-44~^hl-ti#o7$']);
    expect(src('k-sharm-50', 9)).toEqual(['k-sharm-14~^hl-7b#o9$']);
    expect(src('k-sharm-51', 0)).toEqual(['k-sharm-49~^hl-7i#o0$']);
    expect(src('k-sharm-53', 0)).toEqual(['k-sharm-43~^hl-ti#o0$']);
    expect(src('k-sharm-54', 9)).toEqual(['k-sharm-10~^hl-tb#o9$']);
    expect(src('k-sharm-55', 0)).toEqual(['k-sharm-17~^hl-d3#o0$']);
    expect(src('k-sharm-56', 7)).toEqual(['k-sharm-18~^hl-d3#o7$']);
    expect(src('k-sharm-57', 0)).toEqual(['k-sharm-11~^hl-7a#o0$']);
    expect(src('k-sharm-58', 7)).toEqual(['k-sharm-12~^hl-7a#o7$']);
    expect(src('k-sharm-60', 0)).toEqual(['k-sharm-59~^hl-q3#o0$']);
    expect(src('k-sharm-61', 0)).toEqual(['k-sharm-57~^hl-sh#o0$']);
    expect(src('k-sharm-62', 0)).toEqual(['k-sharm-57~^hl-sh#o0$', 'k-sharm-13~^hl-7b#o0$']);
    expect(src('k-sharm-63', 0)).toEqual(['k-sharm-47~^hl-9a#o0$']);
    expect(src('k-sharm-64', 7)).toEqual(['k-sharm-48~^hl-9a#o7$']);
    expect(src('g-harm-17', 0)).toEqual(['g-harm-9~^hl-d3#o0$']);
    // the Harris 7th inversions also wait for their scale, as the other Harris rows do
    expect(edgesInto('tech:k-sharm-50', { option: 9, tag: 'harris' }).filter((e) => e.source === 'harris').map((e) => e.from[0].node)).toEqual(['tech:harris-1']);
  });
  it('every wave-2 source is a rung open on the target’s row at every tier the target is (no wait on a closed rung)', () => {
    const rungs = topRungs('piano');
    for (const [rid, rows, min] of WIRED) {
      const id = rid.replace(/^[^:]+:/, '');
      for (const g of rows) {
        const os = at(0, g, 8, rid)[0].lvl.specs.map((s) => (s as { option?: number }).option ?? 0);
        for (const o of os)
          for (const e of edgesInto(`tech:${id}`, { group: g, option: o }).filter((x) => x.source === 'canon'))
            for (const f of e.from) {
              const sid = f.node.replace('tech:', '');
              for (let t = min; t <= 8; t++) {
                const open = rungs.some((r) => r.id === sid && r.min <= t && (openUntil(r) ?? 99) >= t);
                expect(open, `${rid} ${g} T${t} <- ${sid}`).toBe(true);
              }
              // and the source rung on this row picks the option the edge names
              const s = at(0, g, 8, sid).concat(at(0, g, 8, `harris:${sid}`));
              expect(s.some((b) => b.lvl.specs.some((sp) => ((sp as { option?: number }).option ?? 0) === o)), `${rid} ${g} <- ${sid} o${o}`).toBe(true);
            }
      }
    }
  });
  it('a new learner is offered none of the gated wave-2 rungs; the session still builds', () => {
    for (const g of ['major', 'minor'] as Row[]) {
      const p = keyLadderPicks(fams, 0, g, 8, {}, { now: '2026-12-07T10:00:00Z' })!;
      const ids = p.all.map((x) => rungIdOf(x.rung));
      // (the 3-note quartal chords have no prerequisite rung: open by tier)
      for (const [rid] of WIRED.filter(([r]) => r !== 'k-sharm-59')) expect(ids, `${g} ${rid}`).not.toContain(rid);
      expect(p.chosenR.length).toBeGreaterThan(3);
    }
  });
});

describe('Harris oblique motion on the minor rows; oblique motion over a held bass (coordinator 2026-12-07)', () => {
  const MINOR_BW: [string, number, number[]][] = [
    ['k-sharm-20', 6, [10, 13]], ['k-sharm-21', 7, [10, 11, 12]], ['k-sharm-22', 7, [10]], ['k-sharm-23', 7, [10]],
    ['k-sharm-24', 7, [10]], ['k-sharm-25', 7, [10]], ['k-sharm-38', 7, [10]],
  ];
  const optsOf = (b: { lvl: LevelDef }) => b.lvl.specs.map((s) => (s as { option?: number }).option ?? 0);
  it('the minor rows carry the minor 6th-diminished borrowing options only, from their tier, in all 12 keys', () => {
    for (const [id, t, os] of MINOR_BW) {
      expectGateFloor(at, 'minor', t, id);
      for (let root = 0; root < 12; root++) {
        const b = at(root, 'minor', t, id);
        expect(b.length, `${id} ${root}`).toBe(1);
        expect([...new Set(optsOf(b[0]))].sort((a, c) => a - c), id).toEqual(os);
        for (let k = 0; k < b[0].lvl.specs.length; k++)
          for (const d of specDrills(b[0].lvl, k, 'fifths-up')) {
            expect(d.notes.length).toBeGreaterThan(0);
            expect(/minor 6th/.test(d.title.en) && /[֐-׿]/.test(d.title.he), d.title.en).toBe(true);
          }
      }
      // the major rows keep their own (no minor option on a major row)
      for (const b of at(0, 'major', 8, id)) expect(optsOf(b).some((o) => Math.floor(o / 10) === 1), `${id} major`).toBe(false);
    }
    // k-sharm-19 has no minor option: not on the minor rows; the minor ii–V–i borrowing is the minor context rung
    expect(at(0, 'minor', 8, 'k-sharm-19').length).toBe(0);
    expect(at(0, 'minor', 8, 'ctx:k-sharm-23')[0].lvl.specs.map((s) => `${(s as { kind: string }).kind}#${(s as { option?: number }).option}`)).toEqual(['bw-iivi#1']);
  });
  it('each minor borrowing option waits for the minor 6th-dim scale of chords (k-sharm-14 option 10), a source open for good on the minor row', () => {
    for (const [id, , os] of MINOR_BW)
      for (const o of os) expect(edgesInto(`tech:${id}`, { group: 'minor', option: o }).filter((e) => e.source === 'canon').flatMap((e) => e.from.map((f) => `${f.node}~${f.pick}`)), `${id} o${o}`).toEqual(['tech:k-sharm-14~^hl-7b#o10$']);
    const src = at(0, 'minor', 6, 'harris:k-sharm-14')[0];
    expect(optsOf(src)).toContain(10);
    expect(topRungs('piano').some((r) => r.id === 'k-sharm-14' && r.tag === 'harris' && r.min <= 6 && openUntil(r) === undefined)).toBe(true);
  });
  it('k-sixdim-3 sits at T6 on the major rows only, in all 12 keys, waiting for k-sharm-19 or k-sixdim-1', () => {
    expectGateFloor(at, 'major', 6, 'k-sixdim-3');
    expect(at(0, 'minor', 8, 'k-sixdim-3').length).toBe(0);
    for (let root = 0; root < 12; root++) {
      const b = at(root, 'major', 6, 'k-sixdim-3')[0];
      expect(b, `${root}`).toBeTruthy();
      for (let k = 0; k < b.lvl.specs.length; k++) for (const d of specDrills(b.lvl, k, 'fifths-up')) expect(((d.spec.key % 12) + 12) % 12, `${root}`).toBe(root);
    }
    expect(contentTier('k-sixdim-3')).toBe(6);
    expect(edgesInto('tech:k-sixdim-3', { group: 'major' }).filter((e) => e.source === 'canon').flatMap((e) => e.from.map((f) => f.node))).toEqual(['tech:k-sharm-19', 'tech:k-sixdim-1']);
    expect(areaOf('k-sixdim', 'sd-oblique')).toBe('harmony');
  });
  it('a new learner is not offered them (each waits for its source)', () => {
    const now = { now: '2026-12-07T10:00:00Z' };
    const ids = (g: Row, items: Record<string, import('../src/engine/drills/types').ItemState>) => keyLadderPicks(fams, 0, g, 7, items, now)!.all.map((x) => rungIdOf(x.rung));
    expect(ids('major', {})).not.toContain('k-sixdim-3');
    for (const [id] of MINOR_BW) expect(ids('minor', {}), id).not.toContain(id);
  });
});

describe('the session does not bloat', () => {
  // B3 (SPEC-PRACTICE-BY-SUBAREA §3.3): no block quotas any more — one candidate per sub-area (the spine aside), so the
  // new rungs never add picks: at most one per sub-area, and the session's candidates stay bounded by the sub-areas
  it('per sub-area the picks stay within one candidate (the spine aside) at T3–T8, major and minor', () => {
    for (const g of ['major', 'minor'] as Row[])
      for (const t of [3, 5, 6, 8]) {
        const p = keyLadderPicks(fams, 2, g, t, {}, { now: '2026-12-07T10:00:00Z' })!;
        const by: Record<string, number> = {};
        for (const x of p.chosenR) if (!(x.rung.block === 'S' && !x.rung.mode)) by[x.sub] = (by[x.sub] ?? 0) + 1;
        for (const [sub, n] of Object.entries(by)) expect(n, `${g} T${t} ${sub}`).toBe(1);
        expect(p.chosenR.length, `${g} T${t}`).toBeLessThanOrEqual(25);
      }
  });
});

describe('review fixes (2026-12-07): full bars, the two-hand B colour, the sub-spec scan', () => {
  it('every new step ends on a barline (the last chord held), in all 12 keys, every scale it runs on, both forms', () => {
    for (const step of WAVE2_STEPS)
      for (const sc of H_SCALES)
        for (let k = 0; k < 12; k++)
          for (const octs of [1, 2]) {
            const e = ladderEvents(k, sc, step, 48 + k, octs, octs === 1);
            const last = e[e.length - 1];
            const end = Math.round((last.beat + last.dur) * 1e6) / 1e6;
            expect(end % hMeter(step, sc), `${step} ${sc.name.en} ${k} ${octs}`).toBe(0);
            expect(last.dur).toBeGreaterThanOrEqual(1);
          }
    // the drills the catalogue builds: the same, by their own meter
    for (const l of sharm.levels.filter((x) => Number(x.id.slice(8)) >= 49))
      for (let i = 0; i < l.specs.length; i++) {
        // d24 (k-sharm-55 / 56) is the older drop step shared with d2 / d3: its bars are those steps' own (not wave 2's)
        if (!WAVE2_STEPS.has(String((l.specs[i] as { kind: string }).kind).slice(3) as HStep)) continue;
        for (const d of specDrills(l, i, 'fifths-up').slice(0, 3)) {
          const end = Math.max(...d.notes.map((x) => x.beat + x.dur));
          expect(Math.round(end * 1e6) % Math.round(d.meter * 1e6), `${l.id} ${d.title.en}`).toBe(0);
        }
      }
  });
  it('two-hand B: a 13 only on the maj7 / dominant degrees (I, IV, V), always the natural 13 (no ♭13 anywhere), 12 keys', () => {
    const ints = [0, 2, 4, 5, 7, 9, 11];
    for (let k = 0; k < 12; k++) {
      const e = evs('w2', k);
      for (let j = 0; j < 7; j++) {
        const b = e[2 * j + 1];
        const rh = b.ps.slice(b.lh);
        if ([0, 3, 4].includes(j)) expect((rh[0] - (k + ints[j]) + 120) % 12, `${k} ${j}`).toBe(9);
        else expect(rh.map((p) => (p - (k + ints[j]) + 120) % 12), `${k} ${j}`).toEqual([0, 5]);
      }
    }
  });
  it('the diatonic ladder steps are no substitution material (no k-sharm / g-harm hl- step row in the sub-spec data)', () => {
    for (const k of WAVE2_STEPS) expect(isLadderStepKind(`hl-${k}`)).toBe(true);
    expect(isLadderStepKind('hl-outline')).toBe(false);
    expect(SUB_SPEC_ROWS.filter(([, kind]) => isLadderStepKind(kind))).toEqual([]);
  });
});
