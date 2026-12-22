// The passages of Touch · Balance, Levels 5-7 (content/touchExcerpts.ts): each one is a copy of a public-domain library score, note for
// note, with the melody read from the notes and the composer's own dynamic and hairpin where the passage carries one.
import { describe, expect, it } from 'vitest';
import { LIBRARY, loadLibraryPiece } from '../src/content/classicalLibrary';
import { TOUCH_EXCERPTS, extractTouchExcerpt } from '../src/content/touchExcerpts';

describe('every passage is a note-for-note copy of a public-domain library score', () => {
  it('the ids are pinned (a new passage is appended: the drill option is the index)', () => {
    expect(TOUCH_EXCERPTS.map((x) => x.id)).toEqual(['tx-k545', 'tx-kuhlau201', 'tx-chopin2820-b', 'tx-d935', 'tx-chopin2820-c']);
  });
  it.each(TOUCH_EXCERPTS.map((x) => [x.id, x] as const))('%s', async (_id, x) => {
    const lib = LIBRARY.find((l) => l.id === x.lib)!;
    expect(lib, x.lib).toBeTruthy();
    expect(lib.instrument).toBe('piano');
    expect(lib.published, 'published').toBeLessThan(1929); // US law
    expect(lib.licence).toMatch(/^(Public Domain|CC0)/);
    const p = await loadLibraryPiece(lib);
    const again = extractTouchExcerpt(p, x);
    if (process.env.DUMP_TOUCH) console.log(`@@  '${x.id}': ${JSON.stringify(again)},`);
    expect(again.length).toBeGreaterThan(0);
    expect(x.notes).toEqual(again);
    const len = (i: number) => p.bars[i + 1].start - p.bars[i].start;
    const full = x.bars[0] + (x.pickup > 0 ? 1 : 0);
    expect(len(full)).toBeCloseTo(x.meter, 3);
    if (x.pickup > 0) expect(len(x.bars[0])).toBeCloseTo(x.pickup, 3);
    const home = (((p.fifths * 7) % 12) + 12) % 12;
    expect(x.minor ? (x.tonic + 3) % 12 : x.tonic, 'tonic against the key signature').toBe(home);
    // one melody note at most per onset, always above the rest of its hand
    const lead = x.notes.filter((n) => n[4] === 1);
    expect(new Set(lead.map((n) => n[0])).size).toBe(lead.length);
    expect(lead.every((n) => n[3] === 'R')).toBe(true);
    // the composer's marks, as the score writes them
    const t0 = p.bars[full].start;
    if (x.dyn) expect(p.notes.find((n) => n.start >= t0 - 1e-6)?.dyn).toBe(x.dyn);
    if (x.hair) {
      const own = p.notes.filter((n) => n.bar >= x.bars[0] && n.bar < x.bars[1] && n.hair === x.hair!.kind).map((n) => n.start - t0);
      expect(Math.min(...own)).toBeCloseTo(x.hair.from, 3);
      expect(Math.max(...own)).toBeCloseTo(x.hair.to, 3);
    }
  });
});
