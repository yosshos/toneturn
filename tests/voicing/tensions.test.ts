import { describe, expect, it } from 'vitest';
import { chordScales, fits, holds, rolesByInterval, tensionsOf, vchord, type Role, type VChord, type VCtx } from '../../src/engine/voicing';
import { CT_Q, type CtQ } from '../../src/engine/commonTone';
import { RB_ALL, RB_Q } from '../../src/engine/reharmRules';
import type { ModeId } from '../../src/engine/modes';

// ── fixtures: the deleted tables, exactly as they were at 0.215.0 (SPEC-VOICING-ENGINE T1 / T2) ──
const MELODY_OK = {
  '7': [0, 1, 2, 3, 4, 6, 7, 8, 9, 10],
  maj7: [0, 2, 4, 6, 7, 9, 11],
  m7: [0, 2, 3, 5, 7, 9, 10],
  dim7: [0, 2, 3, 5, 6, 8, 9, 11],
  m6: [0, 2, 3, 5, 7, 9, 11],
  mmaj7: [0, 2, 3, 5, 7, 9, 11],
  m7b5: [0, 2, 3, 5, 6, 8, 10],
};
const RQ_TONES = { '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], dim7: [0, 3, 6, 9], m6: [0, 3, 7, 9], mmaj7: [0, 3, 7, 11], m7b5: [0, 3, 6, 10] };
const RB_OK: Record<string, number[]> = { M: [2], m: [2], dim: [], aug: [], maj7: MELODY_OK.maj7, m7: MELODY_OK.m7, '7': MELODY_OK['7'], m7b5: MELODY_OK.m7b5, dim7: MELODY_OK.dim7, '6': MELODY_OK.maj7, m6: MELODY_OK.m6, '7sus4': [2, 9], mMaj7: MELODY_OK.mmaj7, 'maj7#5': [2, 6] };
const RQ_OF: Partial<Record<CtQ, keyof typeof MELODY_OK>> = { maj7: 'maj7', '6': 'maj7', m7: 'm7', '7': '7', '9': '7', '13': '7', '7b9': '7', '7#9': '7', '7#11': '7', '7b13': '7', m7b5: 'm7b5', m6: 'm6', dim7: 'dim7' };
const mod12 = (n: number) => ((n % 12) + 12) % 12;
function oldHoldsNote(root: number, q: CtQ, notePc: number): boolean {
  const i = mod12(notePc - root);
  if (CT_Q[q].ints.some((x) => mod12(x) === i)) return true;
  const rq = RQ_OF[q];
  if (rq) return MELODY_OK[rq].includes(i);
  if (q === 'M' || q === 'm') return i === 2;
  if (q === '7sus4') return [2, 9].includes(i);
  if (q === 'maj7#5') return [2, 6].includes(i);
  return false;
}
function oldAutoScale(iv: number[]): ModeId {
  const has = (x: number) => iv.includes(x);
  if (has(3) && has(6) && has(9)) return 'diminished';
  if (has(3) && has(6)) return 'locrian';
  if (has(3) && has(11)) return 'melodic-minor';
  if (has(3)) return 'dorian';
  if (has(11) && has(18)) return 'lydian';
  if (has(4) && has(8) && has(10)) return 'whole-tone';
  if (has(5) && has(10) && has(13)) return 'phrygian';
  // the one change since the old table (owner 2026-12-08 / 2026-12-21, memory dominant-tensions): a dominant with a natural 5th whose
  // only tensions are b9 and b13 (the dominant to a minor target, 7b9b13) is Phrygian dominant, no longer the altered scale
  if (has(4) && has(7) && has(10) && has(13) && has(20) && !has(15) && !has(18)) return 'phrygian-dominant';
  if (has(4) && has(10) && (has(13) || has(15) || has(20))) return 'altered';
  if (has(4) && has(10) && has(18)) return 'lydian-dominant';
  if (has(4) && has(10)) return 'mixolydian';
  if (has(5) && has(10)) return 'mixolydian';
  if (has(4) && has(8)) return 'whole-tone';
  return 'ionian';
}

const C = (root: number, iv: number[]) => vchord(root, iv);
const fitsAt = (c: VChord, i: number, ctx: VCtx = {}) => fits(rolesByInterval(c, ctx)[i]);
const roleAt = (c: VChord, i: number, ctx: VCtx = {}): Role => rolesByInterval(c, ctx)[i];

describe('T1 unknown context = the old melody tables exactly', () => {
  it('MELODY_OK: every quality, root and pc', () => {
    for (const q of Object.keys(MELODY_OK) as (keyof typeof MELODY_OK)[])
      for (let r = 0; r < 12; r++)
        for (let p = 0; p < 12; p++) expect(holds(C(r, RQ_TONES[q]), p), `${q} ${r} ${p}`).toBe(MELODY_OK[q].includes(mod12(p - r)));
  });
  it('RB_Q.ok: every reharm quality (core tone or tension)', () => {
    for (const q of RB_ALL)
      for (let r = 0; r < 12; r++)
        for (let p = 0; p < 12; p++) {
          const i = mod12(p - r);
          expect(holds(C(r, RB_Q[q].ints), p) || RB_Q[q].ints.includes(i), `${q} ${r} ${p}`).toBe(RB_Q[q].ints.includes(i) || RB_OK[q].includes(i));
        }
  });
  it('holdsNote: every ladder quality (maj7♯11 now takes the 9 and 13 of its family — the one listed difference)', () => {
    for (const q of Object.keys(CT_Q) as CtQ[]) {
      if (q === 'maj7#11') continue;
      for (let r = 0; r < 12; r++) for (let p = 0; p < 12; p++) expect(holds(C(r, CT_Q[q].ints), p), `${q} ${r} ${p}`).toBe(oldHoldsNote(r, q, p));
    }
  });
});

describe('T1 the table by family and context (§4.2), all 12 keys', () => {
  for (let k = 0; k < 12; k++) {
    const G7 = C(k + 7, [0, 4, 7, 10]);
    const Cm = C(k, [0, 3, 7, 10]);
    const Cmaj = C(k, [0, 4, 7, 11]);
    it(`key ${k}: G7 → Cm takes ♭9 ♭13 as the default color; ♮11 avoid; maj7 outside`, () => {
      const ctx = { next: Cm };
      expect(roleAt(G7, 1, ctx)).toBe('available');
      expect(roleAt(G7, 8, ctx)).toBe('available');
      expect(roleAt(G7, 2, ctx)).toBe('altered');
      expect(roleAt(G7, 5, ctx)).toBe('avoid');
      expect(roleAt(G7, 11, ctx)).toBe('outside');
    });
    it(`key ${k}: G7 → C takes 9 13; altered color never wrong (Q2)`, () => {
      const ctx = { next: Cmaj };
      expect(roleAt(G7, 2, ctx)).toBe('available');
      expect(roleAt(G7, 9, ctx)).toBe('available');
      for (const i of [1, 3, 6, 8]) expect(roleAt(G7, i, ctx)).toBe('altered');
    });
    it(`key ${k}: A7 → Dm (V/ii), E7 → Am (♯9 color)`, () => {
      const A7 = C(k + 9, [0, 4, 7, 10]);
      const E7 = C(k + 4, [0, 4, 7, 10]);
      expect(roleAt(A7, 1, { next: C(k + 2, [0, 3, 7, 10]) })).toBe('available');
      expect(fitsAt(E7, 3, { next: C(k + 9, [0, 3, 7, 10]) })).toBe(true);
    });
    it(`key ${k}: D♭7 → C and B♭7 → C take ♯11 (lydian dominant)`, () => {
      expect(roleAt(C(k + 1, [0, 4, 7, 10]), 6, { next: Cmaj })).toBe('available');
      expect(roleAt(C(k + 10, [0, 4, 7, 10]), 6, { next: Cmaj })).toBe('available');
    });
    it(`key ${k}: Cmaj7 F avoid; Dm7 G and B available; Em7 in C F avoid; Bø C avoid; G7sus4 B avoid; C°7 whole-step tensions`, () => {
      expect(roleAt(Cmaj, 5)).toBe('avoid');
      const Dm7 = C(k + 2, [0, 3, 7, 10]);
      expect(roleAt(Dm7, 5)).toBe('available');
      expect(roleAt(Dm7, 9)).toBe('available');
      expect(roleAt(C(k + 4, [0, 3, 7, 10]), 1, { key: { tonic: k, minor: false } })).toBe('avoid');
      expect(roleAt(C(k + 11, [0, 3, 6, 10]), 1)).toBe('avoid');
      expect(roleAt(C(k + 7, [0, 5, 7, 10]), 4)).toBe('avoid');
      const dim = C(k, [0, 3, 6, 9]);
      for (const i of [2, 5, 8, 11]) expect(roleAt(dim, i)).toBe('available');
      for (const i of [1, 4, 7, 10]) expect(roleAt(dim, i)).toBe('outside');
    });
  }
  it('tensionsOf gives absolute pcs; written tensions are chord tones', () => {
    const t = tensionsOf(C(7, [0, 4, 7, 10, 13]));
    expect(t[8]).toBe('chord');
    expect(t[0]).toBe('avoid');
    expect(t[11]).toBe('guide');
  });
  it('a jazz major triad reads as maj7 / 6; a classical one takes only the 9th', () => {
    expect(fitsAt(C(0, [0, 4, 7]), 9, { style: 'jazz' })).toBe(true);
    expect(fitsAt(C(0, [0, 4, 7]), 9, { style: 'classical' })).toBe(false);
    expect(roleAt(C(0, [0, 4, 7]), 5, { style: 'jazz' })).toBe('avoid');
  });
});

describe('T2 chordScales(c, {})[0] equals the old autoScale', () => {
  it('every interval list the chart parser and the quality tables produce', async () => {
    const { parseChart } = await import('../../src/engine/charts');
    const syms = ['C', 'Cm', 'C7', 'Cmaj7', 'Cm7', 'Cm7b5', 'Cdim7', 'C6', 'Cm6', 'C9', 'C13', 'C7b9', 'C7#9', 'C7#11', 'C7b13', 'C7alt', 'Cmaj7#11', 'Cmaj7#5', 'C+', 'C7#5', 'C7sus4', 'C9sus4', 'Csus4', 'Cm(maj7)', 'Cm9', 'Cm11', 'Cmaj9', 'C69', 'Co', 'C7b9b13', 'C13b9', 'Cadd9'];
    const ivs: number[][] = [];
    for (const s of syms) {
      const p = parseChart(s);
      if (p.chords[0]) ivs.push(p.chords[0].iv);
    }
    for (const q of Object.values(CT_Q)) ivs.push(q.ints);
    for (const q of Object.values(RB_Q)) ivs.push(q.ints);
    expect(ivs.length).toBeGreaterThan(40);
    for (const iv of ivs) {
      expect(chordScales(iv)[0], iv.join(',')).toBe(oldAutoScale(iv));
      expect(chordScales(vchord(0, iv), {})[0], iv.join(',')).toBe(oldAutoScale(iv));
    }
  });
  it('7b9b13 (natural 5th, b9 and b13 only) leads with Phrygian dominant; any other altered tension keeps the altered scale', () => {
    expect(chordScales([0, 4, 7, 10, 13, 20])[0]).toBe('phrygian-dominant');
    expect(chordScales([0, 4, 7, 10, 13])[0]).toBe('altered'); // 7b9
    expect(chordScales([0, 4, 7, 10, 20])[0]).toBe('altered'); // 7b13
    expect(chordScales([0, 4, 7, 10, 13, 15, 20])[0]).toBe('altered'); // b9 #9 b13
    expect(chordScales([0, 4, 6, 10, 13, 20])[0]).toBe('altered'); // b5 as well
  });
  it('with a context the dominant leads with its default colour (§4.3)', () => {
    const G7 = vchord(7, [0, 4, 7, 10]);
    expect(chordScales(G7, { next: vchord(0, [0, 3, 7, 10]) })[0]).toBe('phrygian-dominant');
    expect(chordScales(G7, { next: vchord(0, [0, 4, 7, 11]) })[0]).toBe('mixolydian');
    expect(chordScales(vchord(1, [0, 4, 7, 10]), { next: vchord(0, [0, 4, 7, 11]) })[0]).toBe('lydian-dominant');
  });
});
