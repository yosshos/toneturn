import { LESSONS } from '../src/content/mini/earMelody';
// Classical Melody by ear, Levels 4, 5, 7 and 8 (docs/AUDIT-BY-EAR.md §4.4; content/earExcerpts.ts): every excerpt is a copy of
// a public-domain library score, note for note; every level 0-8 of the classical track holds a melody-by-ear step.
import { describe, expect, it } from 'vitest';
import { LIBRARY, loadLibraryPiece } from '../src/content/classicalLibrary';
import { EAR_EXCERPTS, extractEarExcerpt, earExcerptsOfLevel } from '../src/content/earExcerpts';
import { catalog, generate } from '../src/engine/drills/generate';
import { callSize, chunkedFor } from '../src/engine/drills/earChunks';
import { stepsOfSub } from '../src/engine/subAreaLevels';
import { stepInTracks } from '../src/engine/tracks';
import { contentTierOf } from '../src/engine/contentTier';
import { EAR_PREREQ } from '../src/engine/practice/freshSlot';

const STEPS = [30, 31, 32, 33].map((n) => `k-ear-${n}`);
const LEVEL_OF: Record<string, number> = { 'k-ear-30': 4, 'k-ear-31': 5, 'k-ear-32': 7, 'k-ear-33': 8 };

describe('every excerpt is a note-for-note copy of a public-domain library score', () => {
  it('the ids are pinned (new excerpts are appended, an id is never renumbered)', () => {
    expect(EAR_EXCERPTS.map((x) => x.id)).toEqual([
      'ee-anh120-a', 'ee-anh119-a', 'ee-anh121-a', 'ee-anh120-b', 'ee-ricercar-a', 'ee-schumann68-16',
      'ee-anh515-bass', 'ee-anh113-bass', 'ee-anh116-bass', 'ee-anh114-b', 'ee-clementi361', 'ee-k7-minuet',
    ]);
  });
  it.each(EAR_EXCERPTS.map((x) => [x.id, x] as const))('%s', async (_id, x) => {
    const lib = LIBRARY.find((l) => l.id === x.lib);
    expect(lib, `library record ${x.lib}`).toBeTruthy();
    expect(lib!.instrument).toBe('piano');
    // US law: published before 1929 (and the file's licence says public domain or CC0)
    expect(lib!.published, 'published').toBeLessThan(1929);
    expect(lib!.licence).toMatch(/^(Public Domain|CC0)/);
    const p = await loadLibraryPiece(lib!);
    // the notes are the score's, re-read now
    const again = extractEarExcerpt(p, x);
    expect(again.length).toBeGreaterThan(0);
    expect(x.notes).toEqual(again);
    // the declared bar length and anacrusis are the score's
    const barLen = (i: number) => p.bars[i + 1].start - p.bars[i].start;
    const full = x.bars[0] + (x.pickup > 0 ? 1 : 0);
    expect(barLen(full)).toBeCloseTo(x.meter, 3);
    if (x.pickup > 0) expect(barLen(x.bars[0])).toBeCloseTo(x.pickup, 3);
    // the hand asked is the one the notes name; a lower part has the other hand above it in the call
    expect(x.notes.some((n) => n[3] === x.ask)).toBe(true);
    if (x.ask === 'L') expect(x.notes.some((n) => n[3] === 'R')).toBe(true);
    // the tonic: the excerpt's own key signature (relative minor read from the declared mode)
    const home = ((p.fifths * 7) % 12 + 12) % 12;
    expect(x.minor ? (x.tonic + 3) % 12 : x.tonic, 'tonic against the key signature').toBe(home);
    // a notes-per-bar sanity check: the length asked of the level (AUDIT-BY-EAR §4.4)
    const asked = x.notes.filter((n) => n[3] === x.ask).length;
    expect(asked).toBeGreaterThanOrEqual(8);
  });
});

describe('the classical track has a melody-by-ear step at every level 0-8', () => {
  it('stepsOfSub(melodic) seen by a classical-only learner: at least one step per level, with at least two items', () => {
    const cat = new Map(catalog().flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
    for (let lv = 0; lv <= 8; lv++) {
      const ids = stepsOfSub('melodic', lv).filter((id) => stepInTracks(id, ['classical']));
      expect(ids.length, `L${lv}`).toBeGreaterThan(0);
      const items = ids.reduce((n, id) => n + cat.get(id)!.specs.length, 0);
      expect(items, `L${lv} items`).toBeGreaterThanOrEqual(2);
    }
  });
  it('the new steps are at their level, in the classical track only, with three excerpts at L4 / L5 / L7 / L8', () => {
    const cat = new Map(catalog().flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
    for (const id of STEPS) {
      expect(contentTierOf(id)?.tier, id).toBe(LEVEL_OF[id]);
      expect(stepInTracks(id, ['classical']), id).toBe(true);
      expect(stepInTracks(id, ['jazz']), id).toBe(false);
      expect(cat.get(id)!.specs.length, id).toBe(earExcerptsOfLevel(LEVEL_OF[id]).length);
      expect(cat.get(id)!.specs.length, id).toBeGreaterThanOrEqual(3);
      expect(EAR_PREREQ[id], id).toBeTruthy();
    }
  });
});

describe('the drill plays the excerpt as the call and asks it back', () => {
  const cat = new Map(catalog().flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
  for (const id of STEPS) {
    it(`${id}: every item generates in every key of its step`, () => {
      const lv = cat.get(id)!;
      for (const spec of lv.specs) {
        for (const key of lv.keys as number[]) {
          const d = generate({ ...spec, key } as never);
          const ex = EAR_EXCERPTS.find((x) => `echo-${x.id}` === spec.kind)!;
          expect(d.modes).toEqual(['ear']);
          expect(d.listen!.notes.length).toBeGreaterThan(ex.notes.length); // + the key
          // the answer is the asked hand's notes, in the item's key (pitch classes shift by the same amount)
          const want = ex.notes.filter((n) => n[3] === ex.ask).map((n) => (((n[2] + (key - ex.tonic)) % 12) + 12) % 12);
          const got = [...d.notes].sort((a, b) => a.beat - b.beat).map((n) => ((n.pitch % 12) + 12) % 12);
          expect(got).toEqual(want);
          expect(d.notes.every((n) => n.hand === ex.ask)).toBe(true);
          // the call ends before the answer starts
          const callEnd = Math.max(...d.listen!.notes.map((n) => n.beat + n.dur));
          expect(callEnd).toBeLessThanOrEqual(Math.min(...d.notes.map((n) => n.beat)) + 1e-6);
          expect(Math.min(...d.notes.map((n) => n.pitch))).toBeGreaterThanOrEqual(30);
          expect(Math.max(...d.notes.map((n) => n.pitch))).toBeLessThanOrEqual(100);
        }
      }
    });
  }
  it('a melody call grows in chunks (the two-part call stays whole)', () => {
    const lv = cat.get('k-ear-33')!;
    const d = generate({ ...lv.specs[0], key: 7 } as never);
    expect(callSize(d)).toBe(earExcerptsOfLevel(8)[0].notes.length);
    const c = chunkedFor(d, undefined);
    expect(c.chunk!.len).toBeLessThan(c.chunk!.of);
    const two = generate({ ...cat.get('k-ear-32')!.specs[0], key: 2 } as never);
    expect(callSize(two)).toBeNull();
  });
});

describe('the lessons before k-ear-30 / -31', () => {
  it('quote only excerpt notes; every other tune is a three-note rhythm figure', () => {
    const lines = EAR_EXCERPTS.map((x) => x.notes.filter((n) => n[3] === x.ask).map((n) => n[2]).join(' '));
    for (const l of LESSONS)
      for (const p of [...l.steps, ...(l.more ?? [])].flatMap((s) => s.play ?? []))
        if (p.kind === 'melody' && p.midis.length > 3) expect(lines.some((x) => ` ${x} `.includes(` ${p.midis.join(' ')} `)), `${l.id}: ${p.midis}`).toBe(true);
  });
});
