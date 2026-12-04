// SPEC-VOICE-2 §4.2 (§7 stage 5): sparse levels get repeats in another key (`withRepeats`), and the beginner pacing on
// the voice path (V2-PATH-1).
import { describe, expect, it } from 'vitest';
import { eligible, stepCatalogue, PACE_ABOVE_MEDIAN, PACE_BELOW } from '../src/engine/path';
import { SPARSE_LEVELS, SPARSE_LISTED, sparsePassOk, vocalLevelByRef, withRepeats } from '../src/engine/voiceFamilies';
import { VOICE_TOP_FAMILIES } from '../src/engine/voiceTop';
import { courseBase, walkPath } from './helpers/flowWalk';

describe('sparse levels (§4.2, AUD F1.4)', () => {
  it('every listed level and every two-item STAGE C level has at least 3 items; the base ids are unchanged and first', () => {
    for (const n of SPARSE_LISTED) expect(SPARSE_LEVELS.has(n)).toBe(true);
    for (const f of VOICE_TOP_FAMILIES) for (const n of f.refs) if (vocalLevelByRef(n)?.items.filter((x) => !x.id.includes('~')).length === 2) expect(SPARSE_LEVELS.has(n), String(n)).toBe(true);
    for (const n of SPARSE_LEVELS) {
      const items = vocalLevelByRef(n)!.items;
      expect(items.length, String(n)).toBeGreaterThanOrEqual(3);
      const base = items.filter((x) => !x.id.includes('~'));
      expect(base.length, String(n)).toBeLessThanOrEqual(2);
      for (const r of items.filter((x) => x.id.includes('~'))) {
        expect(r.id).toMatch(/~k[23]$/);
        expect(base.map((b) => b.id)).toContain(r.id.replace(/~k[23]$/, ''));
      }
    }
  });
  it('the spec examples: vf604-1~k2, v4-1~k2; ~k2 is 0.12 higher, ~k3 0.12 lower, clamped', () => {
    expect(vocalLevelByRef(604)!.items.map((x) => x.id)).toEqual(['vf604-1', 'vf604-1~k2', 'vf604-1~k3']);
    expect(vocalLevelByRef(604)!.items.map((x) => x.at)).toEqual([0.35, 0.47, 0.23]);
    expect(vocalLevelByRef(4)!.items.map((x) => x.id)).toEqual(['v4-1', 'v4-1~k2', 'v4-1~k3']);
    expect(vocalLevelByRef(4)!.items[1].at).toEqual([0.12, 0.37, 0.62, 0.87, 1]);
    // a fixed song (no `at`) sits in the middle of the range: its repeats go above and below it
    expect(vocalLevelByRef(1308)!.items.map((x) => x.at)).toEqual([undefined, 0.62, 0.38]);
    const two = { level: 1, pass: 0.7, kind: ['hold' as const], items: [{ id: 'a', at: 0.5 }, { id: 'b', at: 0.95 }] } as unknown as Parameters<typeof withRepeats>[0];
    expect(withRepeats(two).items.map((x) => [x.id, x.at])).toEqual([['a', 0.5], ['b', 0.95], ['a~k2', 0.62]]);
  });
  it('a sparse level passes only with two different items clean (a repeat is a second item); others are unchanged', () => {
    expect(sparsePassOk(604, ['vf604-1'])).toBe(false);
    expect(sparsePassOk(604, ['vf604-1', 'vf604-1'])).toBe(false);
    expect(sparsePassOk(604, ['vf604-1', 'vf604-1~k2'])).toBe(true);
    expect(sparsePassOk(1308, ['vf1308-1~k2', 'vf1308-1~k3'])).toBe(true);
    expect(sparsePassOk(601, ['vf601-1'])).toBe(true);
  });
});

describe('V2-PATH-1: beginner pacing on the voice path (§4.2, AUD F1.2)', () => {
  const byId = new Map(stepCatalogue().map((s) => [s.id, s] as const));
  for (const track of ['explorer', 'hobby', 'student'] as const)
    it(`${track}: v-breath / v-scale below ${PACE_BELOW} bring a new level at most every other unit; a far-above vocal step waits once`, () => {
      const w = walkPath('voice', track, 'steady', 30);
      expect(w.units.length).toBeGreaterThan(10);
      for (const fam of ['v-breath', 'v-scale']) {
        const at = w.units.map((u, i) => (u.ids.some((id) => byId.get(id)?.ladder?.family === fam && byId.get(id)!.difficulty < PACE_BELOW) ? i : -1)).filter((i) => i >= 0);
        for (let k = 1; k < at.length; k++) expect(at[k] - at[k - 1], `${fam} units ${at.join(',')}`).toBeGreaterThanOrEqual(2);
        for (const u of w.units) expect(u.ids.filter((id) => byId.get(id)?.ladder?.family === fam && byId.get(id)!.difficulty < PACE_BELOW).length).toBeLessThanOrEqual(1);
      }
      // a vocal step 200+ above the median of its unit's ladder steps waits one unit (only once: never a dead end), so
      // such a step is rare on the walk — at most one in a unit
      for (const u of w.units) {
        const ladder = u.ids.map((id) => byId.get(id)!).filter((s) => s?.ladder);
        if (ladder.length < 2) continue;
        const d = ladder.map((s) => s.difficulty).sort((a, b) => a - b);
        const med = d[Math.floor(d.length / 2)];
        expect(ladder.filter((s) => s.kind === 'vocal' && s.difficulty >= med + PACE_ABOVE_MEDIAN).length).toBeLessThanOrEqual(1);
      }
    });

  // A far-above step: a singer who already passed a family's levels below 1200 (its next level ≈ 1350–1430) beside
  // beginner families (≈ 900). The walk rebuilds the path after every freeze.
  const cat = stepCatalogue().filter((s) => eligible(s, courseBase('voice', 'hobby')));
  for (const [fam, id] of [
    ['v-scale', 'vocal:106'],
    ['v-sight', 'vocal:1901'],
    ['v-ear', 'vocal:1207'],
    ['v-time', 'vocal:1105'],
  ] as const)
    it(`a far-above step waits one unit only, across rebuilds, and its ladder slot is refilled (${fam})`, () => {
      const done = cat.filter((s) => s.ladder?.family === fam && s.difficulty < 1200).map((s) => s.id);
      const w = walkPath('voice', 'hobby', 'steady', 8, { done });
      // it waits: some build projects it into the next unit rather than placing it now ...
      const k = w.units.findIndex((u) => u.next?.includes(id));
      expect(k, `${id} projected`).toBeGreaterThanOrEqual(0);
      expect(w.units[k].ids).not.toContain(id);
      // ... and after the freeze the rebuilt unit holds it (never held back a second time)
      expect(w.units[k + 1].ids, `${id} in the unit after the wait`).toContain(id);
      // every unit built after a freeze holds as many ladder steps as the build before projected for it (a held-back
      // step's slot goes to another family; it is not left empty)
      const ladderN = (ids: readonly string[]) => ids.filter((x) => byId.get(x)?.ladder).length;
      for (let i = 0; i + 1 < w.units.length; i++) if (w.units[i].next) expect(ladderN(w.units[i + 1].ids), `unit ${i + 1}`).toBe(ladderN(w.units[i].next!));
    });
});
