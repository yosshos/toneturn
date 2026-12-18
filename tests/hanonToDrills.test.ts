// Hanon moved from the piece library to Drills (owner 2026-12-18; docs/SPEC-TECHNIQUE.md §4.10): the mapping of the 20
// retired library ids to Drills steps, Hanon's tempo ladder by tier (♩60 at Level 2 … ♩108 only at Level 8), the
// migration of a stored Hanon piece (its takes credit the mapped step, the row is kept and hidden), and no Hanon left
// in any library list.
//   TZ=UTC npx vitest run tests/hanonToDrills.test.ts
import { beforeEach, describe, expect, it } from 'vitest';
import { catalog, generate } from '../src/engine/drills/generate';
import { HANON_TIER_BPM, hanonLibId, hanonStepsOf, hanonTierBpm, isHanonLevel } from '../src/engine/drills/hanon';
import { PIANO_SPEED_TIER } from '../src/engine/drills/gradeSpeeds';
import { itemTargetBpm, specDrills } from '../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type ItemState } from '../src/engine/drills/types';
import { rungBpm, rungTiersOf } from '../src/engine/techniqueAreas';
import { LIBRARY_ALL, LIBRARY_META, etudesFor, libraryFor } from '../src/content/classicalLibrary';
import { GLYPH_COMPOSERS } from '../src/content/composerPortraits';
import { PIECE_FACTS } from '../src/content/library/pieceFacts';
import { TECH_SPANS } from '../src/content/library/techSpans';
import { READ_WINDOWS } from '../src/content/library/readWindows';
import { _resetHanonCredit, creditRetiredHanon, hanonCredit, hanonEvidence, type HanonRow } from '../src/storage/hanonMove';
import { _setStoredRows, _storedRows, loadPieces, retiredPieceRows, savePieces } from '../src/storage/pieceStore';

const order = DEFAULT_DRILL_SETTINGS.keyOrder;
const fingers = () => catalog().find((f) => f.id === 'fingers')!;
const level = (id: string) => fingers().levels.find((l) => l.id === id)!;

describe('the mapping: every retired library Hanon number has its Drills step', () => {
  it('Nos. 1–20 map to fingers-6 / 2 (No. 1) and fingers-15 … 18 (Nos. 2–20), and each step exists in the catalogue', () => {
    const want = (no: number) => (no === 1 ? ['fingers-6', 'fingers-2'] : [no <= 5 ? 'fingers-15' : no <= 10 ? 'fingers-16' : no <= 15 ? 'fingers-17' : 'fingers-18']);
    for (let no = 1; no <= 20; no++) {
      const steps = hanonStepsOf(hanonLibId(no));
      expect(steps.map((s) => s.levelId), `No. ${no}`).toEqual(want(no));
      for (const s of steps) {
        const sp = level(s.levelId).specs.find((x) => x.kind === s.kind && (x as { option?: number }).option === s.option);
        expect(sp, `No. ${no} in ${s.levelId}`).toBeDefined();
      }
    }
    expect(hanonStepsOf('hanon-vp-21')).toEqual([]);
    expect(hanonStepsOf('joplin-school-of-ragtime-1')).toEqual([]);
  });

  it('every Hanon step plays in all 12 keys', () => {
    for (const id of ['fingers-6', 'fingers-15', 'fingers-16', 'fingers-17', 'fingers-18'])
      for (let i = 0; i < level(id).specs.length; i++) expect(new Set(specDrills(level(id), i, order).map((d) => d.spec.key)).size, `${id}#${i}`).toBe(12);
  });
});

describe('Hanon’s tempo ladder by tier (♩ in 16ths)', () => {
  it('the ladder: ♩60 at the first Hanon tier (Level 2), +8 a tier, ♩108 only at the top tier (Level 8)', () => {
    expect(HANON_TIER_BPM).toEqual({ 2: 60, 3: 68, 4: 76, 5: 84, 6: 92, 7: 100, 8: 108 });
    for (let t = 0; t <= 7; t++) expect(hanonTierBpm(t)).toBeLessThan(108);
    expect(hanonTierBpm(8)).toBe(108);
  });

  it('each Hanon step targets the ladder at its own tier, starts at 0.8 of it, in every key', () => {
    const want: Record<string, number> = { 'fingers-6': 60, 'fingers-15': 60, 'fingers-16': 76, 'fingers-17': 84, 'fingers-18': 92 };
    for (const [id, bpm] of Object.entries(want)) {
      const l = level(id);
      expect(isHanonLevel('fingers', l), id).toBe(true);
      expect(hanonTierBpm(PIANO_SPEED_TIER[id]), id).toBe(bpm);
      for (let i = 0; i < l.specs.length; i++)
        for (const d of specDrills(l, i, order)) {
          expect(itemTargetBpm(d), `${d.itemId}`).toBe(bpm);
          expect(d.startBpm, `${d.itemId}`).toBe(Math.round(bpm * 0.8));
        }
    }
    // fingers-2 (Level 0, No. 1 in 8ths in C) is the preparation, not on the ladder: the grade table's target stands
    expect(isHanonLevel('fingers', level('fingers-2'))).toBe(false);
  });

  it('Nos. 16–20 carry the ladder to the top: ♩100 at Level 7, ♩108 at Level 8 (speed-credit rungs)', () => {
    const d = specDrills(level('fingers-18'), 0, order)[0];
    expect(rungTiersOf('keys', 'fingers-18', 6)).toEqual([7, 8]);
    expect([7, 8].map((t) => rungBpm(d, t))).toEqual([100, 108]);
    // no other Hanon step reaches ♩108
    for (const id of ['fingers-6', 'fingers-15', 'fingers-16', 'fingers-17']) expect(rungTiersOf('keys', id, PIANO_SPEED_TIER[id])).toEqual([]);
  });
});

// The owner's stored hanon-vp-06 row (2026-12-18), shaped as the server holds it: the plan's log of timed takes (4-bar
// chunks c0 / c1 / c2 and the joined j0-7), the library target ♩108, the open session; no learned run.
const OWNER_ROW = {
  id: 'lib:hanon-vp-06',
  libId: 'hanon-vp-06',
  addedAt: '2026-12-18T16:30:00.000Z',
  minutes: { '2026-12-18': 9 },
  days: { '2026-12-18': { ms: 514995, clean: 11 } },
  bestRun: 1,
  piece: { title: 'The Virtuoso Pianist, Exercise No. 6', bars: [] },
  plan: {
    target: 108,
    npb: 3.94,
    backward: false,
    chunks: [],
    order: ['c0', 'c1', 'c2'],
    day: '2026-12-18',
    done: false,
    log: [
      { at: '2026-12-18T16:35:11.789Z', chunk: 'c0', tempo: 55, acc: 1, clean: true, from: 0, to: 3, cold: true },
      { at: '2026-12-18T16:35:30.378Z', chunk: 'c0', tempo: 59, acc: 0.984, clean: true, from: 0, to: 3 },
      { at: '2026-12-18T16:35:51.530Z', chunk: 'c0', tempo: 61, acc: 1, clean: true, from: 0, to: 3 },
      { at: '2026-12-18T16:37:14.698Z', chunk: 'j0-7', tempo: 47, acc: 0.992, clean: true, from: 0, to: 7 },
      { at: '2026-12-18T16:37:40.264Z', chunk: 'c1', tempo: 59, acc: 1, clean: true, from: 4, to: 7 },
      { at: '2026-12-18T16:37:55.287Z', chunk: 'c1', tempo: 62, acc: 1, clean: true, from: 4, to: 7 },
      { at: '2026-12-18T16:38:10.005Z', chunk: 'c1', tempo: 65, acc: 1, clean: true, from: 4, to: 7 },
      { at: '2026-12-18T16:39:03.749Z', chunk: 'j0-7', tempo: 53, acc: 1, clean: true, from: 0, to: 7 },
      { at: '2026-12-18T16:40:16.806Z', chunk: 'c2', tempo: 57, acc: 1, clean: true, from: 8, to: 11 },
      { at: '2026-12-18T16:40:40.000Z', chunk: 'c2', tempo: 60, acc: 0.9, clean: false, from: 8, to: 11 },
      { at: '2026-12-18T16:41:20.000Z', chunk: 'c2', tempo: 61, acc: 1, clean: true, from: 8, to: 11 },
    ],
  },
  session: { id: 's-1797611506249', startedAt: '2026-12-18T16:31:00.000Z', activeMs: 514995, start: {}, takes: [] },
};
const ITEM6 = generate({ ...level('fingers-16').specs.find((s) => (s as { option?: number }).option === 6)!, key: 0 } as Parameters<typeof generate>[0]).itemId;

describe('the migration: a stored Hanon piece credits its Drills step, the row is kept and hidden', () => {
  beforeEach(() => _resetHanonCredit());

  it('the owner’s hanon-vp-06 row: best clean ♩65 becomes fingers-16 No. 6 in C’s evidence at Level 4 (target ♩76, not ♩108)', () => {
    const ev = hanonEvidence(OWNER_ROW as unknown as HanonRow);
    expect(ev.map((x) => x.itemId)).toEqual([ITEM6]);
    const it6 = ev[0];
    expect(it6.itemId).toBe('fingers:hanon:0:RL:pb4:op6');
    expect(it6.cleanBpm).toBe(65);
    expect(it6.targetBpm).toBe(76);
    expect(it6.goalBpm).toBe(65);
    expect(it6.takes).toBe(11);
    expect(it6.last).toBe('2026-12-18T16:41:20.000Z');
    expect(it6.firstClean).toEqual({ at: '2026-12-18T16:35:11.789Z', bpm: 55 });
    expect(it6.history.map((h) => h.bpm)).toEqual([65]);
    // evidence, not a pass: the step passes on its own takes by the frozen pass rule
    expect(it6.passLog ?? []).toEqual([]);
  });

  it('No. 1 credits both its steps: fingers-6 at the piece’s ♩ (16ths), fingers-2 at twice it (the same notes in 8ths)', () => {
    const ev = hanonEvidence({ libId: 'hanon-vp-01', plan: { log: [{ at: '2026-12-10T10:00:00.000Z', chunk: 'c0', tempo: 50, acc: 1, clean: true }] } } as unknown as HanonRow);
    expect(ev.map((x) => [x.itemId, x.cleanBpm])).toEqual([
      ['fingers:hanon-1:0:RL:pb4', 50],
      ['fingers:hanon-1:0:RL', 100],
    ]);
  });

  it('no clean timed take, or not a Hanon row: nothing credited', () => {
    expect(hanonEvidence({ libId: 'hanon-vp-06', plan: { log: [{ at: '2026-12-18T10:00:00Z', chunk: 'c0', tempo: 0, acc: 1, clean: true }] } } as unknown as HanonRow)).toEqual([]);
    expect(hanonEvidence({ libId: 'bach-invention-01', plan: OWNER_ROW.plan } as unknown as HanonRow)).toEqual([]);
  });

  it('a merge: an item already played keeps its goal and metrics; a second run changes nothing', () => {
    const own: ItemState = { ...hanonEvidence(OWNER_ROW as unknown as HanonRow)[0], cleanBpm: 70, goalBpm: 72, takes: 30, last: '2026-12-19T09:00:00.000Z', history: [{ at: '2026-12-19T09:00:00.000Z', bpm: 70, cv: 0.02 }], firstClean: { at: '2026-12-19T08:00:00.000Z', bpm: 60 } };
    const [m] = hanonCredit({ [ITEM6]: own }, [OWNER_ROW as unknown as HanonRow]);
    expect(m.goalBpm).toBe(72);
    expect(m.cleanBpm).toBe(70);
    expect(m.takes).toBe(30);
    expect(m.firstClean).toEqual({ at: '2026-12-18T16:35:11.789Z', bpm: 55 });
    expect(m.history.map((h) => h.bpm)).toEqual([65, 70]);
    expect(hanonCredit({ [ITEM6]: m }, [OWNER_ROW as unknown as HanonRow])).toEqual([]);
  });

  it('on the device: the row stays stored (never deleted, never rewritten), no piece list shows it, its takes reach Drills once', async () => {
    const other = { id: 'lib:bach-invention-01', libId: 'bach-invention-01', addedAt: '2026-12-01T10:00:00.000Z', minutes: {}, piece: { title: 'Invention No. 1', bars: [] }, plan: { ...OWNER_ROW.plan, log: [], target: 72 } };
    await _setStoredRows([OWNER_ROW, other]);
    expect((await loadPieces()).map((p) => p.id)).toEqual(['lib:bach-invention-01']);
    expect((await retiredPieceRows()).map((r) => r.id)).toEqual(['lib:hanon-vp-06']);
    // a save of the list it showed keeps the hidden row as it was
    await savePieces(await loadPieces());
    expect((await _storedRows()).find((r) => r.id === 'lib:hanon-vp-06')).toEqual(OWNER_ROW);

    let items: Record<string, ItemState> = {};
    const merged: string[][] = [];
    const store = {
      loadProgress: async () => ({ drillItems: items }),
      mergeDrillItems: async (rows: ItemState[]) => {
        items = { ...items, ...Object.fromEntries(rows.map((r) => [r.itemId, r])) };
        merged.push(rows.map((r) => r.itemId));
        return { changed: rows.map((r) => r.itemId) };
      },
    };
    expect(await creditRetiredHanon(store, await retiredPieceRows())).toEqual([ITEM6]);
    expect(items[ITEM6].cleanBpm).toBe(65);
    // a second start: nothing new
    expect(await creditRetiredHanon(store, await retiredPieceRows())).toEqual([]);
    _resetHanonCredit();
    expect(await creditRetiredHanon(store, await retiredPieceRows())).toEqual([]);
    expect(merged).toEqual([[ITEM6]]);
  });
});

describe('no Hanon in any library list', () => {
  const hanon = (s: string) => /hanon/i.test(s);
  it('the library, its lists, the Études filter and the composer glyph list hold no Hanon', () => {
    expect(LIBRARY_META.filter((x) => hanon(x.id) || x.composerKey === 'Hanon')).toEqual([]);
    expect(LIBRARY_ALL.filter((x) => hanon(x.id))).toEqual([]);
    for (const inst of ['piano', 'guitar'] as const) expect(libraryFor(inst).filter((x) => hanon(x.id) || hanon(x.composer.en))).toEqual([]);
    for (const fam of ['fingers', 'scales', 'arpeggios', 'independence']) expect(etudesFor(fam).filter((x) => hanon(x.id))).toEqual([]);
    expect(GLYPH_COMPOSERS).not.toContain('Hanon');
  });
  it('the generated piece tables hold no Hanon row', () => {
    for (const t of [PIECE_FACTS, TECH_SPANS, READ_WINDOWS]) expect(Object.keys(t).filter(hanon)).toEqual([]);
  });
});
