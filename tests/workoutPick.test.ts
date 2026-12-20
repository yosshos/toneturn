// SPEC-WORKOUT-PICKER §10: the daily workout's Repertoire picker reads the one shelf engine (no ranking of its own), never
// shows a blank sheet, its fills are the engine's, the block can point at a tune, a tune take credits the block, and a
// choice is kept (newest wins across devices). Also: today's length in the today-edit slot (owner 2026-12-20).

import { describe, expect, it } from 'vitest';
import { pickerOf, pickerShelf, pickerTabs, preselectRole } from '../src/engine/workoutPick';
import { tunesTrackOf } from '../src/engine/tunes/tunesTrack';
import { pieceNeed, pieceShelf } from '../src/engine/progressView';
import { libraryIdOf, libraryItem, libraryPieceId } from '../src/content/classicalLibrary';
import { currentTuneOf, mergeTuneStores, withCurrentTune, emptyTuneStore, type TuneStore } from '../src/engine/tunes/takeStore';
import { matchTake, type DayPlan, type TakeFact } from '../src/engine/dayCredit';
import { todayEditsFor, todayMinutesFor, withTodayEdits, withTodayMinutes } from '../src/engine/practiceSession';
import { standardById } from '../src/engine/standardsLib';
import { hasPdMelody } from '../src/engine/tunes/rank';
import type { AxisPass } from '../src/engine/axisRank';
import type { RepPieceLike } from '../src/engine/repertoireArea';

const NOW = Date.UTC(2026, 11, 20, 10);
const lib = (exId: string) => libraryItem(libraryIdOf(exId.replace(/^rep:/, '')) ?? '');
/** A learner whose stored Repertoire records are `recs` (the axis store's reader, as etudesArea.test builds it). */
const axisOf = (recs: AxisPass[]) => ({
  passes: (_c: string, area: string) => (area === 'repertoire' ? recs : []),
  rankHW: () => null,
  shownHW: () => null,
  barHW: () => null,
  placedTier: () => null,
  courseHW: () => null,
});
const rec = (id: string, tier: number, key: number, cls: 'A' | 'B' | 'C', period: string, at: number): AxisPass => ({ exerciseId: `rep:lib:${id}`, tier, key, at, src: 'piece', cls, period } as AxisPass);
/** Seeded classical learners: none, and three learned pieces at L1…L5 in two keys, one period; one class below L3 (the
 *  next level misses a class), two from L3 (Level 4 misses a period). */
const CLASSICAL: { name: string; recs: AxisPass[] }[] = [
  { name: 'L0 new', recs: [] },
  ...[1, 2, 3, 4, 5].map((t) => ({ name: `L${t}`, recs: [rec(`x${t}-a`, t, 0, 'A', 'baroque', 1), rec(`x${t}-b`, t, 7, t >= 3 ? 'B' : 'A', 'baroque', 2), rec(`x${t}-c`, t, 2, 'A', 'baroque', 3)] })),
];
const srcOf = (recs: AxisPass[], pieces: RepPieceLike[] = [], tunes?: Record<string, TuneStore>) => ({ items: {}, pieces, now: NOW, axis: axisOf(recs) as never, ...(tunes ? { tunes } : {}) });

describe('the picker reads the one shelf (§4.2, §10 test 1-3)', () => {
  for (const L of CLASSICAL) {
    it(`classical ${L.name}: the picks are the library shelf's, the first equals the library need's first`, () => {
      const ctx = { course: 'keys' as const, src: srcOf(L.recs), tracks: ['classical' as const], sub: 'pieces' as const };
      const v = pickerOf(ctx);
      const shelf = pieceShelf('keys', { ...ctx.src, track: 'classical' }, 'pieces');
      expect(shelf).toBeTruthy();
      const filling = v.picks.filter((p) => p.fills.length > 0).map((p) => p.exId);
      expect(filling).toEqual(shelf!.picks.map((p) => p.exId));
      const need = pieceNeed('keys', { ...ctx.src, track: 'classical' }, 'pieces');
      if (need?.picks.length) expect(v.picks[0].exId).toBe(need.picks[0]);
      // never a blank sheet: three rows (the catalogue holds more than three pieces at every level here)
      expect(v.picks.length).toBe(3);
      // the fills are the engine's own (shelfOf's tier test with the pick's record added)
      for (const p of v.picks) expect(p.fills).toEqual(shelf!.fills.get(p.exId) ?? []);
      // every pick is a real library piece, near the level
      for (const p of v.picks) {
        expect(p.ref.kind).toBe('piece');
        expect(lib(p.exId), p.exId).toBeTruthy();
        expect(p.tier).toBeLessThanOrEqual(shelf!.target + 1);
      }
    });
  }
  it('a missing period is named, and every pick that fills it is of another period', () => {
    const recs = [rec('x-a', 4, 0, 'A', 'baroque', 1), rec('x-b', 4, 7, 'B', 'baroque', 2), rec('x-c', 4, 2, 'A', 'baroque', 3)];
    const v = pickerOf({ course: 'keys', src: srcOf(recs), tracks: ['classical'], sub: 'pieces' });
    expect(v.need?.kind).toBe('period');
    expect(v.picks.some((p) => p.fills.includes('period'))).toBe(true);
    for (const p of v.picks.filter((x) => x.fills.includes('period'))) expect(lib(p.exId)?.period).not.toBe('baroque');
  });
  it('the gate is the one offer gate: a refused pick is replaced, never shown', () => {
    const all = pickerOf({ course: 'keys', src: srcOf(CLASSICAL[2].recs), tracks: ['classical'], sub: 'pieces' });
    const banned = all.picks[0].exId;
    const v = pickerOf({ course: 'keys', src: srcOf(CLASSICAL[2].recs), tracks: ['classical'], sub: 'pieces', gate: (p) => p.exId !== banned });
    expect(v.picks.map((p) => p.exId)).not.toContain(banned);
    expect(v.picks.length).toBe(3);
  });
  it('the Études tab reads the étude shelf (its kinds), with étude picks only', () => {
    const v = pickerOf({ course: 'keys', src: srcOf([]), tracks: ['classical'], sub: 'etudes' });
    const shelf = pickerShelf({ course: 'keys', src: srcOf([]), tracks: ['classical'] }, 'etudes');
    expect(v.sub).toBe('etudes');
    expect(v.picks.filter((p) => p.fills.length).map((p) => p.exId)).toEqual(shelf!.picks.map((p) => p.exId));
    expect(v.picks.length).toBeGreaterThan(0);
  });
});

describe('tabs from the track record (§2, §3.2, Q1): no course or track literal in the engine', () => {
  it('classical: Pieces and Études; jazz: Pieces and Standards; both: all three in order', () => {
    expect(pickerTabs('keys', ['classical'])).toEqual(['pieces', 'etudes']);
    expect(pickerTabs('keys', ['jazz'])).toEqual(['pieces', 'standards']);
    expect(pickerTabs('keys', ['classical', 'jazz'])).toEqual(['pieces', 'etudes', 'standards']);
    expect(pickerTabs('ear', [])).toEqual([]);
  });
  it('a jazz-only learner opens on Standards; its picks are tunes of the library; its Pieces tab holds only jazz pieces', () => {
    const v = pickerOf({ course: 'keys', src: srcOf([]), tracks: ['jazz'] });
    expect(v.sub).toBe('standards');
    expect(v.picks.length).toBe(3);
    for (const p of v.picks) {
      expect(p.ref.kind).toBe('tune');
      if (p.ref.kind === 'tune') expect((standardById(p.ref.tuneId) as { status?: string } | undefined)?.status).toBe('verified');
    }
    const pv = pickerOf({ course: 'keys', src: srcOf([]), tracks: ['jazz'], sub: 'pieces' });
    for (const p of pv.picks) expect(lib(p.exId)?.period).toBe('jazz-roots');
  });
  it('a classical learner opens on Pieces (a tie goes to Pieces)', () => {
    expect(pickerOf({ course: 'keys', src: srcOf([]), tracks: ['classical'] }).sub).toBe('pieces');
  });
});

describe('the tune in progress (§5.2, §10 tests 5-6)', () => {
  const tune = (tuneId: string, at: number) => ({ id: `${tuneId}:comp:${at}`, tuneId, role: 'comp', at, interval: 0, variant: { id: 'v' }, level: 2, areaLevel: null, bpm: 100, clean: true }) as never;
  it('a choice stands until it counts; then the most recent uncounted tune, else none', () => {
    let st = withCurrentTune(emptyTuneStore(), 'autumn', 'solo', 100);
    expect(currentTuneOf(st)).toEqual({ tuneId: 'autumn', role: 'solo' });
    st = { ...st, takes: [tune('autumn', 150)], counts: [{ tuneId: 'autumn', level: 2, key: 'G', at: 200 }] };
    expect(currentTuneOf(st)).toBeNull();
    // playing another tune directly fills the block
    st = { ...st, takes: [...st.takes, tune('blues', 300)] };
    expect(currentTuneOf(st)).toEqual({ tuneId: 'blues', role: 'comp' });
  });
  it('two devices: the newest choice wins; every take and count is kept', () => {
    const a = withCurrentTune({ takes: [tune('a', 1)], counts: [] }, 'autumn', 'comp', 500);
    const b = withCurrentTune({ takes: [tune('b', 2)], counts: [] }, 'maiden', 'solo', 600);
    const m = mergeTuneStores(a, b);
    expect(m.current).toEqual({ tuneId: 'maiden', role: 'solo', at: 600 });
    expect(m.takes.length).toBe(2);
    expect(mergeTuneStores(b, a).current?.tuneId).toBe('maiden');
  });
});

describe('credit (§5.3, §10 test 7): a tune take credits the block that names it; an empty block takes either', () => {
  const plan = (target: DayPlan['blocks'][number]['target']): DayPlan => ({ course: 'keys', created: '', device: 'd', rev: 0, total: 10, blocks: [{ id: 'r', target, minutes: 10 }], cells: [], week: null, at: 0 });
  const fact = (o: Partial<TakeFact>): TakeFact => ({ course: 'keys', module: 'drills-key', sitting: 's', activeMs: 60000, soundingMs: 60000, ...o }) as TakeFact;
  it('matches by tune, by piece, and an empty block by either', () => {
    expect(matchTake(plan({ kind: 'improv', mode: 'repertoire', tune: { id: 'autumn', role: 'comp' } }), fact({ tune: 'autumn' })).kind).toBe('block');
    expect(matchTake(plan({ kind: 'improv', mode: 'repertoire', tune: { id: 'autumn', role: 'comp' } }), fact({ tune: 'maiden' })).kind).toBe('off');
    expect(matchTake(plan({ kind: 'improv', mode: 'repertoire', piece: 'lib:x' }), fact({ module: 'piece', piece: 'lib:x' })).kind).toBe('block');
    expect(matchTake(plan({ kind: 'improv', mode: 'repertoire' }), fact({ tune: 'autumn' })).kind).toBe('block');
    expect(matchTake(plan({ kind: 'improv', mode: 'repertoire' }), fact({ module: 'piece', piece: 'lib:y' })).kind).toBe('block');
    // choosing alone is not a take: a fact with neither piece nor tune fills nothing
    expect(matchTake(plan({ kind: 'improv', mode: 'repertoire' }), fact({})).kind).toBe('off');
  });
});

describe("today's length (owner 2026-12-20): the today-edit slot, kept beside today's edits", () => {
  const day = '2026-12-20';
  it('today only: set, read, kept by an edit, cleared; another day reads none', () => {
    let wt = withTodayMinutes(undefined, day, 'keys', 45);
    expect(todayMinutesFor(wt, day, 'keys')).toBe(45);
    expect(todayMinutesFor(wt, day, 'ear')).toBeNull();
    expect(todayMinutesFor(wt, '2026-12-21', 'keys')).toBeNull();
    wt = withTodayEdits(wt, day, 'keys', [{ id: 'b', target: { kind: 'path' }, minutes: 45 } as never]);
    expect(todayMinutesFor(wt, day, 'keys')).toBe(45);
    expect(todayEditsFor(wt, day, 'keys')?.length).toBe(1);
    wt = withTodayMinutes(wt, day, 'keys', null);
    expect(todayMinutesFor(wt, day, 'keys')).toBeNull();
    expect(todayEditsFor(wt, day, 'keys')?.length).toBe(1);
    expect(withTodayMinutes(withTodayMinutes(undefined, day, 'keys', 30), day, 'keys', null)).toBeUndefined();
  });
});

// a stored library piece in progress is the block's item: the picker is not needed (§10 test 4 is dailyPlan's: the target
// carries the piece); here the shelf excludes a piece the learner already has a record of
describe('a pick the learner already has is never offered (§14)', () => {
  it('a learned record is not a pick', () => {
    const v0 = pickerOf({ course: 'keys', src: srcOf(CLASSICAL[2].recs), tracks: ['classical'], sub: 'pieces' });
    const first = v0.picks[0];
    const id = libraryIdOf(first.exId.replace(/^rep:/, ''))!;
    const v = pickerOf({ course: 'keys', src: srcOf([...CLASSICAL[2].recs, rec(id, first.tier, 5, 'B', 'romantic', 9)]), tracks: ['classical'], sub: 'pieces' });
    expect(v.picks.map((p) => p.exId)).not.toContain(first.exId);
    expect(libraryPieceId(id)).toBe(`lib:${id}`);
  });
});

describe('the jazz Role (§3.4, Q5, §10 test 8)', () => {
  const tt = tunesTrackOf('keys', 'jazz')!;
  it('the Role that closes the need is preselected; otherwise the first Role; the realisation Role is the registry\'s', () => {
    expect(tt).toBeTruthy();
    const real = tt.roles.find((r) => r.credit === 'realisation')!.id;
    expect(preselectRole({ kind: 'improv' }, tt.roles)).toEqual({ role: real, closes: true });
    expect(preselectRole({ kind: 'melody' }, tt.roles)).toEqual({ role: real, closes: true });
    expect(preselectRole({ kind: 'character' }, tt.roles)).toEqual({ role: tt.roles[0].id, closes: false });
    expect(preselectRole(null, tt.roles)).toEqual({ role: tt.roles[0].id, closes: false });
  });
});

describe('the standards fills (§4.3): the one tier test names the direction a tune would give', () => {
  it('a new jazz learner misses the improvised direction; every pick fills it; a melody fill only from a tune with a PD melody', () => {
    const v = pickerOf({ course: 'keys', src: srcOf([]), tracks: ['jazz'] });
    expect(v.need?.kind).toBe('improv');
    expect(v.picks.length).toBe(3);
    for (const p of v.picks) {
      expect(p.fills).toContain('improv-rh');
      if (p.fills.includes('melody') && p.ref.kind === 'tune') expect(hasPdMelody(standardById(p.ref.tuneId)!)).toBe(true);
    }
  });
  it('a piece shelf never names a tune direction', () => {
    for (const c of CLASSICAL) {
      const v = pickerOf({ course: 'keys', src: srcOf(c.recs), tracks: ['classical'], sub: 'pieces' });
      for (const p of v.picks) expect(p.fills.some((f) => f === 'improv-rh' || f === 'melody')).toBe(false);
    }
  });
});
