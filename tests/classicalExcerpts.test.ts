import { describe, expect, it } from 'vitest';
import { FULL_PIECE_EXCERPT, LIBRARY, excerptOf, fullPieceOf, libraryItem, loadLibraryPiece } from '../src/content/classicalLibrary';
import { initPlan, recordRep, nextTask, type PlanState } from '../src/engine/piece/coach';
import { carryExcerpt, excerptBarShares } from '../src/engine/piece/excerpt';

// The engraved excerpts (classicalPD.ts) that open a complete Mutopia piece: the library lists the work once (the full
// piece), the excerpt's record stays for stored progress, and the full piece carries what was learned on it.

describe('GUARD: each excerpt is the opening of its full piece, bar for bar', () => {
  it.each(Object.entries(FULL_PIECE_EXCERPT))('%s ⊇ %s', async (full, ex) => {
    const a = await loadLibraryPiece(libraryItem(ex)!);
    const b = await loadLibraryPiece(libraryItem(full)!);
    expect(b.bars.length).toBeGreaterThan(a.bars.length);
    for (let i = 0; i < a.bars.length; i++) {
      // the full piece's keys in the bar, per hand, are the excerpt's (the excerpt also writes out its ornaments)
      const keys = (p: typeof a) => new Set(p.notes.filter((n) => n.bar === i).map((n) => `${n.midi}${n.hand}`));
      const ka = keys(a);
      const kb = keys(b);
      expect(kb.size, `${ex} bar ${i}`).toBeGreaterThan(0);
      for (const k of kb) expect(ka.has(k), `${ex} bar ${i}: ${k}`).toBe(true);
      expect(b.bars[i].sig, `${ex} bar ${i}`).toEqual(a.bars[i].sig);
    }
  });
});

describe('one library entry per work', () => {
  it('lists the full piece, not the excerpt; the excerpt record still resolves for stored progress', () => {
    for (const [full, ex] of Object.entries(FULL_PIECE_EXCERPT)) {
      expect(LIBRARY.some((x) => x.id === full), full).toBe(true);
      expect(LIBRARY.some((x) => x.id === ex), ex).toBe(false);
      expect(libraryItem(ex), ex).toBeTruthy();
      expect(fullPieceOf(ex)).toBe(full);
      expect(excerptOf(full)).toBe(ex);
    }
    // the seed with no full piece in the library stays listed
    expect(LIBRARY.some((x) => x.id === 'ode-to-joy')).toBe(true);
    expect(fullPieceOf('ode-to-joy')).toBeNull();
    // every title appears once per composer and catalogue number among the excerpts' works, per instrument (the
    // guitar library has its own setting of the Minuet in G, BWV Anh. 114)
    const keys = LIBRARY.map((x) => `${x.instrument}|${x.composerKey}|${x.catalogue}|${x.title.en}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('carrying excerpt progress into the full piece (engine/piece/excerpt.ts)', () => {
  const day = '2026-12-01';
  /** Practise a plan's current task with clean reps n times. */
  const practise = (s: PlanState, n: number) => {
    let st = s;
    for (let i = 0; i < n; i++) {
      const t = nextTask(st);
      if (!t) break;
      st = recordRep(st, t, { acc: 1, timingOk: true }, new Date(`${day}T10:00:00Z`)).state;
    }
    return st;
  };
  it('a learned excerpt makes the full piece open past its bars; a started one carries its tempo; none changes nothing', async () => {
    const ex = await loadLibraryPiece(libraryItem('minuet-g')!);
    const full = await loadLibraryPiece(libraryItem('minuet-g-anh114')!);
    const fresh = initPlan(full, { target: 100 }, day);
    // nothing practised: the plan is the fresh one
    expect(carryExcerpt(fresh, initPlan(ex, { target: 100 }, day), 0, ex.bars.length)).toBe(fresh);
    // learned: every base chunk inside the excerpt's 16 bars is done, the next one is open and has the cursor
    const learned: PlanState = { ...initPlan(ex, { target: 100 }, day), done: true };
    expect(excerptBarShares(learned, ex.bars.length).every((x) => x === 1)).toBe(true);
    const c = carryExcerpt(fresh, learned, 0, ex.bars.length);
    const base = c.order.map((id) => c.chunks.find((x) => x.id === id)!);
    const inside = base.filter((x) => x.to <= ex.bars.length - 1);
    expect(inside.length).toBeGreaterThan(0);
    expect(inside.every((x) => x.status === 'done')).toBe(true);
    const nxt = base.find((x) => x.from >= ex.bars.length)!;
    expect(nxt.status).toBe('open');
    expect(c.cursor).toBe(nxt.id);
    // the fresh plan itself is not changed
    expect(fresh.chunks.every((x) => x.status !== 'done')).toBe(true);
    // started: the excerpt's first chunk practised up a few steps → the full piece's first chunk starts at that tempo
    const started = practise(initPlan(ex, { target: 100 }, day), 12);
    const sh = excerptBarShares(started, ex.bars.length);
    expect(sh[0]).toBeGreaterThan(0);
    const c2 = carryExcerpt(fresh, started, 0, ex.bars.length);
    const first = c2.chunks.find((x) => x.id === c2.order[0])!;
    expect(first.tempo).toBeGreaterThanOrEqual(fresh.chunks.find((x) => x.id === fresh.order[0])!.tempo);
    expect(first.best).toBeGreaterThan(0);
    expect(c2.chunks.some((x) => x.status === 'open')).toBe(true);
  });
});
