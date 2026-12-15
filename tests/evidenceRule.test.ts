// SPEC-EVIDENCE-RULE v1.0 §3 E1–E4 (owner 2026-12-15): Touch from pieces. A fully learned piece (v:2) whose level's touch
// lines were clean in 2 separate sessions (music stage or a whole run; sessions >= COLD_GAP_H apart) credits a Touch cell
// at the piece's level, through the direct-tier path beside comboTier (levelReq.ts directCells). One item per sub-area, never
// the whole sub-area; the drill cells and the sub-area pass by average are untouched.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { CELL_PREFIX, CELL_SESSIONS, comboCells, directCells, EVIDENCE_SESSIONS, type ComboBase } from '../src/engine/levelReq';
import { pieceTouchUnits, repCtxOf, type RepPieceLike } from '../src/engine/repertoireArea';
import { isTouchEvidence, touchEvidence, touchLineSub } from '../src/engine/piece/touchLayer';
import { COLD_GAP_H } from '../src/engine/measureSession';
import { SESSION_GAP_MS } from '../src/engine/drills/load';
import { MUSIC_FROM } from '../src/engine/piece/stages';
import { courseAreas, instrumentExercises } from '../src/engine/progressView';
import { subOf } from '../src/engine/subAreas';
import { axesOf } from '../src/engine/axes';
import { comboId, materialOf } from '../src/engine/drills/expr';
import { newItem } from '../src/engine/drills/ladder';
import { notesPerBeat } from '../src/engine/drills/analyze';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { contentTier } from '../src/engine/contentTier';
import { DEFAULT_DRILL_SETTINGS, type Drill, type FamilyId, type ItemState } from '../src/engine/drills/types';
import type { PlanState, RepLog } from '../src/engine/piece/coach';

const H = 3600_000;
const T0 = Date.UTC(2026, 11, 1, 9);
const iso = (ms: number) => new Date(ms).toISOString();
const NOW = T0 + 72 * H;
const END = 15; // the piece's last bar (a whole run is bars 0–END)

/** A take of the piece `h` hours after T0: a whole run at the target by default. */
const take = (h: number, o: Partial<RepLog> = {}): RepLog => ({ at: iso(T0 + h * H), chunk: 'c0', tempo: 100, acc: 1, clean: true, from: 0, to: END, tOk: true, ...o });
/** Czerny Op. 599 No. 21 (library level 1, left-hand staccato its touch mark), stored with these takes. */
function czerny(log: RepLog[], o: { full?: PlanState['full'] | null; touch?: PlanState['touch'] } = {}): RepPieceLike {
  const last = log[log.length - 1];
  const full = o.full === null ? undefined : (o.full ?? (last ? { at: last.at, tempo: 100, v: 2 as const } : undefined));
  const plan = { target: 100, backward: false, chunks: [], order: [], day: '2026-12-01', done: true, log, touch: o.touch ?? { lv: 1, ids: ['stac'], bars: [0, 1, 2, 3] }, ...(full ? { full } : {}) } as unknown as PlanState;
  return { id: 'lib:czerny-599-21', libId: 'czerny-599-21', instrument: 'piano', plan };
}
const cellsOf = (pieces: RepPieceLike[]) => directCells(pieceTouchUnits('keys', pieces, iso(NOW)));
const touchRow = (pieces: RepPieceLike[], items: Record<string, ItemState> = {}) => courseAreas('keys', { items, pieces, now: NOW }).find((a) => a.area === 'touch')!;
const pieceCells = (row: ReturnType<typeof touchRow>) => (row.persist?.passes ?? []).filter((p) => p.exerciseId.startsWith(CELL_PREFIX) && p.exerciseId.includes(':piece:'));

describe('the rule\'s numbers are the ones already in force (no threshold change)', () => {
  it('2 sessions, COLD_GAP_H apart (the same 2 h the cell pass counts sessions with); the music stage from 80 % of the target', () => {
    expect(EVIDENCE_SESSIONS).toBe(CELL_SESSIONS);
    expect(SESSION_GAP_MS).toBe(COLD_GAP_H * H);
    expect(MUSIC_FROM).toBe(0.8);
  });
  it('the touch lines map onto the Touch sub-areas', () => {
    expect(['zones', 'hair', 'subito', 'stac', 'slur', 'pedal', 'melody'].map(touchLineSub)).toEqual(['dynamics', 'dynamics', 'dynamics', 'articulation', 'articulation', 'pedal', 'balance']);
  });
});

describe('E1: touch clean in one session does not credit Touch; a second clean session credits it at the piece\'s level', () => {
  it('the fully learned run alone (one session) credits nothing', () => {
    const one = czerny([take(24)]);
    expect(one.plan.full?.v).toBe(2);
    expect(touchEvidence(one.plan)).toEqual([T0 + 24 * H]);
    expect(cellsOf([one])).toEqual([]);
    expect(pieceCells(touchRow([one]))).toEqual([]);
  });
  it('more takes in the same session (under 2 h apart, one practice) are still one session', () => {
    const same = czerny([take(23, { from: 0, to: 3, tempo: 85 }), take(23.5, { from: 4, to: 7, tempo: 85 }), take(24.9), take(26.5)]);
    expect(touchEvidence(same.plan)).toHaveLength(1);
    expect(cellsOf([same])).toEqual([]);
  });
  it('a clean music-stage take in an earlier session adds the second entry: the cell credits at level 1, dated at the later of the two', () => {
    const two = czerny([take(0, { from: 0, to: 3, tempo: 85 }), take(24)]);
    expect(touchEvidence(two.plan)).toEqual([T0, T0 + 24 * H]);
    const cells = cellsOf([two]);
    expect(cells).toEqual([{ exerciseId: `${CELL_PREFIX}artic:piece:lib:czerny-599-21`, tier: 1, key: null, at: T0 + 24 * H, sub: 'articulation' }]);
    expect(subOf(cells[0].exerciseId)).toBe('articulation');
    // wired: the Touch area reads it and stores it, through the one cell path
    expect(pieceCells(touchRow([two])).map((p) => [p.exerciseId, p.tier, p.at])).toEqual([[cells[0].exerciseId, 1, T0 + 24 * H]]);
  });
  it('2 h apart is a second session; just under is not', () => {
    expect(cellsOf([czerny([take(0, { tempo: 85, from: 0, to: 3 }), take(2)])])).toHaveLength(1);
    expect(cellsOf([czerny([take(0, { tempo: 85, from: 0, to: 3 }), take(1.99)])])).toEqual([]);
  });
  it('a session counts only with a clean take whose level lines all passed, in the music stage or above', () => {
    const plan = { target: 100 };
    expect(isTouchEvidence(plan, take(0))).toBe(true);
    expect(isTouchEvidence(plan, take(0, { tOk: false }))).toBe(false); // a touch line failed
    expect(isTouchEvidence(plan, take(0, { tOk: undefined }))).toBe(false); // not graded (the microphone)
    expect(isTouchEvidence(plan, take(0, { clean: false }))).toBe(false); // the notes were not clean
    expect(isTouchEvidence(plan, take(0, { tempo: 79, from: 0, to: 3 }))).toBe(false); // under the music stage
    expect(isTouchEvidence(plan, take(0, { tempo: 80, from: 0, to: 3 }))).toBe(true);
    expect(isTouchEvidence(plan, take(0, { fc: true }))).toBe(false); // a first read
    for (const bad of [{ tOk: false }, { clean: false }, { tempo: 70 }, { tOk: undefined }]) expect(cellsOf([czerny([take(0, bad), take(24)])])).toEqual([]);
  });
  it('without "fully learned" (v:2) two clean sessions credit nothing; the cell is dated when the mark came', () => {
    const log = [take(0, { tempo: 85, from: 0, to: 3 }), take(24, { tempo: 90, from: 4, to: 7 })];
    expect(cellsOf([czerny(log, { full: null })])).toEqual([]);
    expect(cellsOf([czerny(log, { full: { at: iso(T0 + 30 * H), tempo: 100, v: 1 } })])).toEqual([]); // ornaments only
    expect(cellsOf([czerny([...log, take(48)], { full: { at: iso(T0 + 48 * H), tempo: 100, v: 2 } })])[0].at).toBe(T0 + 48 * H);
  });
  it('the microphone learner gets no Touch cell from a piece (Touch is MIDI only)', () => {
    const two = czerny([take(0, { from: 0, to: 3, tempo: 85 }), take(24)]);
    const mic = courseAreas('keys', { items: {}, pieces: [two], now: NOW, micOnly: true }).find((a) => a.area === 'touch')!;
    expect(pieceCells(mic)).toEqual([]);
  });
});

describe('E2: the credit never exceeds the piece\'s level, and moves no level by itself', () => {
  const log = [take(0, { from: 0, to: 3, tempo: 85 }), take(24)];
  it('the tier is the piece\'s credited level, never above it, nor above the level its lines were graded at', () => {
    const sp = czerny(log);
    const lv = repCtxOf(sp).level!;
    expect(cellsOf([sp])[0].tier).toBeLessThanOrEqual(lv);
    expect(cellsOf([czerny(log, { touch: { lv: 0, ids: ['stac'], bars: [0] } })])[0].tier).toBe(0);
  });
  it('a piece with no touch layer at its level credits nothing', () => {
    expect(cellsOf([czerny(log, { touch: { lv: 1, ids: [], bars: [] } })])).toEqual([]);
  });
  it('the cell alone moves neither the Touch level nor its sub-area level (the breadth rule still decides)', () => {
    const row = touchRow([czerny(log)]);
    expect(pieceCells(row)).toHaveLength(1);
    expect(row.level ?? null).toBeNull();
    expect(row.subs?.articulation ?? null).toBeNull();
  });
  it('a piece with several touch sub-areas is one item in each, at the same level', () => {
    const cells = cellsOf([czerny(log, { touch: { lv: 1, ids: ['stac', 'zones', 'slur'], bars: [0, 1] } })]);
    expect(cells.map((c) => [c.sub, c.tier])).toEqual([
      ['articulation', 1],
      ['dynamics', 1],
    ]);
  });
});

describe('E3: a drill cell is unchanged (golden)', () => {
  const lv = familyById('scales' as never)!.levels.find((l) => l.id === 'scales-24')!;
  const d: Drill = levelDrills({ ...lv, keys: [0] } as never, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  const base: ComboBase = { levelId: 'scales-24', family: 'scales', tier: 5, npb: notesPerBeat(d), targetBpm: itemTargetBpm(d), mat: materialOf(d) };
  const cid = comboId(d.itemId, [{ axis: 'artic', value: 'staccato' }]);
  const hs = [0, 0.1, 3];
  const st: ItemState = { ...newItem(d), itemId: cid, family: 'scales' as never, takes: 3, passLog: hs.map((h) => ({ at: iso(T0 + h * H), bpm: 100 })), history: hs.map((h) => ({ at: iso(T0 + h * H), bpm: 100, cv: 0 })), last: iso(T0 + 3 * H) };
  it('comboCells writes the same record as before', () => {
    expect(comboCells({ [cid]: st }, () => base)).toEqual([{ exerciseId: `${CELL_PREFIX}artic:staccato:scales`, tier: 4, key: null, at: T0 + 3 * H, sub: 'articulation' }]);
  });
  it('the Touch area\'s drill cells are the same with or without a credited piece beside them', () => {
    const items = { [cid]: st };
    const drillCells = (pieces: RepPieceLike[]) => (touchRow(pieces, items).persist?.passes ?? []).filter((p) => p.exerciseId.startsWith(CELL_PREFIX) && !p.exerciseId.includes(':piece:'));
    const before = drillCells([]);
    expect(before.map((p) => [p.exerciseId, p.tier, p.at])).toEqual([[`${CELL_PREFIX}artic:staccato:scales`, 4, T0 + 3 * H]]);
    expect(drillCells([czerny([take(0, { from: 0, to: 3, tempo: 85 }), take(24)])])).toEqual(before);
  });
});

describe('E4: a piece is one item; the sub-area pass is still computed by passByAverage', () => {
  // every Touch exercise at the lowest tier played at `share` of its target, on one day (no item passes alone)
  const ax = axesOf('keys').find((a) => a.id === 'touch')!;
  const exs = instrumentExercises('keys', ax).filter((e) => !e.id.includes('#r') && e.available && contentTier(e.id) !== null);
  const low = Math.min(...exs.map((e) => e.tier));
  const drills = exs
    .filter((e) => e.tier === low)
    .map((e) => {
      for (const f of new Set([...ax.families, e.id.replace(/-\d+$/, '')])) {
        const l = familyById(f as FamilyId)?.levels.find((x) => x.id === e.id);
        if (l) return levelDrills(l, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
      }
      return null;
    })
    .filter((x): x is Drill => !!x);
  const mk = (shares: number[]): Record<string, ItemState> =>
    Object.fromEntries(
      drills.map((d, i) => {
        const t = itemTargetBpm(d);
        const bpm = Math.round(t * shares[i % shares.length]);
        const s = { itemId: d.itemId, family: d.spec.family, key: d.spec.key, hands: d.spec.hands, takes: 3, cleanBpm: bpm, goalBpm: t, targetBpm: t, streak: 0, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, last: '2026-11-20T10:00:00Z', history: [{ at: '2026-11-20T10:00:00Z', bpm, cv: 0 }], passLog: [{ at: '2026-11-20T10:00:00Z', bpm }] } as unknown as ItemState;
        return [s.itemId, s];
      }),
    );
  const piece = czerny([take(0, { from: 0, to: 3, tempo: 85 }), take(24)]);
  const avgOf = (items: Record<string, ItemState>, pieces: RepPieceLike[]) => (touchRow(pieces, items).persist?.passes ?? []).filter((p) => p.avg).map((p) => p.exerciseId).sort();
  it('the average credit of the drill items is the same with the piece credited beside them (the piece is no item score)', () => {
    expect(drills.length).toBeGreaterThan(0);
    expect(avgOf(mk([0.93]), []).length).toBeGreaterThan(0); // the average rule does credit here (not a vacuous check)
    for (const shares of [[0.93], [0.93, 0.93, 0.79], [0.5]]) {
      const items = mk(shares);
      expect(avgOf(items, [piece]), String(shares)).toEqual(avgOf(items, []));
    }
  });
  it('a piece credited with many clean sessions is still one item in its sub-area: one cell, no average flag', () => {
    const many = czerny([take(0, { from: 0, to: 3, tempo: 85 }), take(24), take(48), take(72)]);
    const cells = pieceCells(touchRow([many]));
    expect(cells).toHaveLength(1);
    expect(cells[0].avg).toBeUndefined();
  });
});
