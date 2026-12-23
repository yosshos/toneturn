// 2026-12-23 (docs/research/LEVEL-TIME-SIM-2026-12-23.md §6): a jazz-only learner could never reach Harmony and
// Improvisation Level 4: the only step that offered the asked keys stored its pass where the asking sub-area never read it.
// The sweep, for every track record (jazz, classical, both with either in front), drill area and level: a learner who passed
// every step offered to them up to the level, in every key the step offers, holds every required key of every sub-area the
// area asks, and the area's own exercises reach the level. The engine's own rows make the records (courseAreas); only the
// combination and slow conditions (their own takes: levelReq.ts) are left out.
import { beforeAll, describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { axisRankStageA, type AxisPass } from '../src/engine/axisRank';
import { areasOf, primaryArea } from '../src/engine/areaMap';
import { contentTier } from '../src/engine/contentTier';
import { newItem } from '../src/engine/drills/ladder';
import { familyById, itemTargetBpm, levelDrills } from '../src/engine/drills/plan';
import { D4_EAR_FAMILIES, READ_FAMILIES } from '../src/engine/drills/channel';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../src/engine/drills/types';
import { keyCoverage } from '../src/engine/practice/keyState';
import { keyId } from '../src/engine/practice/keySets';
import { courseAreas, instrumentExercises, keyLearnerOf, type AreaRow } from '../src/engine/progressView';
import { gatingSubs, STEP_SUB, SUB_AREA, type SoleTrack } from '../src/engine/subAreas';
import { stepInTracks, offeredInTrack } from '../src/engine/tracks';
import type { TrackId } from '../src/engine/styles';
import type { AxisStore } from '../src/engine/progressSources';

const DRILL_AREAS = ['technique', 'touch', 'time', 'harmony', 'comping', 'solo', 'improv'];
/** Sight-reading and By ear pass on fresh takes only (measure/freshItemPass.ts). */
const FRESH = (id: string): boolean => READ_FAMILIES.has(id.replace(/-\d+$/, '')) || D4_EAR_FAMILIES.has(id.replace(/-\d+$/, ''));
const AT = ['2026-12-18T18:00:00Z', '2026-12-19T18:00:00Z', '2026-12-20T18:00:00Z'];
// (a session with a take log counts from a handful of takes on: ladder.ts sessionCounts)
const FRESH_AT = AT.flatMap((at) => [0, 1, 2, 3, 4].map((m) => at.replace(':00:00Z', `:0${m}:00Z`)));
/** A step passed in every key it offers: each of its items clean in three sessions, at its target and at every faster rung of
 *  it (Technique asks a scale again at the speed of the next levels: techniqueAreas.ts rungs). */
const ITEMS = new Map<string, Record<string, ItemState>>();
const passedStep = (id: string): Record<string, ItemState> => {
  const out: Record<string, ItemState> = {};
  const lv = familyById(id.replace(/-\d+$/, '') as FamilyId)?.levels.find((l) => l.id === id);
  if (lv)
    for (const d of levelDrills(lv, DEFAULT_DRILL_SETTINGS.keyOrder)) {
      const t = itemTargetBpm(d);
      out[d.itemId] = { ...newItem(d), takes: 6, cleanBpm: 20 * t, targetBpm: t, last: AT[2], passLog: AT.map((at) => ({ at, bpm: 20 * t })), ...(FRESH(id) ? { passLog: FRESH_AT.map((at) => ({ at, bpm: 20 * t })), takeLog: FRESH_AT.map((at) => ({ at, fc: 1 as const, fb: 20 * t, sd: 's' })) } : {}) } as ItemState;
    }
  return out;
};
const STEPS = Object.keys(STEP_SUB).filter((id) => (DRILL_AREAS.includes(SUB_AREA[STEP_SUB[id]].area) || FRESH(id)) && contentTier(id) !== null);

const RECORDS: { name: string; tracks: TrackId[]; lead: TrackId }[] = [
  { name: 'jazz only', tracks: ['jazz'], lead: 'jazz' },
  { name: 'classical only', tracks: ['classical'], lead: 'classical' },
  { name: 'both, jazz row', tracks: ['jazz', 'classical'], lead: 'jazz' },
  { name: 'both, classical row', tracks: ['jazz', 'classical'], lead: 'classical' },
];

describe('a pass is read by the sub-area that asks for it', () => {
  const learner = (o: { items?: Record<string, ItemState>; stored?: Record<string, AxisPass[]> }) =>
    keyLearnerOf(courseAreas('keys', { items: o.items ?? {}, ...(o.stored ? { axis: storeOf(o.stored) } : {}), track: 'jazz', sole: true, now: NOW }))!.passes;
  const NOW = Date.parse('2026-12-21T09:00:00Z');
  const storeOf = (passes: Record<string, AxisPass[]>): AxisStore => ({ rankHW: () => null, shownHW: () => null, barHW: () => null, courseHW: () => null, placedTier: () => null, passes: (_c: string, a: string) => passes[a] ?? [] }) as unknown as AxisStore;
  const minors = (sub: 'build' | 'vocabulary', passes: readonly { exerciseId: string; tier: number; key: number | null; at: number }[]) => keyCoverage(SUB_AREA[sub].area, 4, passes, 'only:jazz').subs.find((s) => s.sub === sub)!.passed.filter((k) => k.minor).length;

  it('locked hands (k-sharm-69), stored under its twin of Solo piano, count in Building chords: from the takes and from the record alone', () => {
    expect(minors('build', learner({ items: passedStep('k-sharm-69') }))).toBe(6);
    const stored = [2, 9, 4, 7, 11, 0].map((key): AxisPass => ({ exerciseId: 'jazz-8', tier: 5, key, at: Date.parse(AT[0]) }));
    expect(minors('build', learner({ stored: { solo: stored } }))).toBe(6);
  });
  it('an approach-lick step counts in Vocabulary and is stored with Improvisation', () => {
    const items = passedStep('k-keylick-2');
    expect(minors('vocabulary', learner({ items }))).toBe(5);
    const rows = courseAreas('keys', { items, track: 'jazz', sole: true, now: NOW });
    expect(rows.find((r) => r.area === 'improv')!.persist!.passes.some((p) => p.exerciseId === 'k-keylick-2')).toBe(true);
  });
  it('no drill step of a sub-area sits in an area that never reads drill passes', () => {
    const lost = Object.entries(STEP_SUB).filter(([id, s]) => SUB_AREA[s].area !== 'repertoire' && primaryArea('keys', id) === 'repertoire');
    expect(lost.map(([id]) => id)).toEqual([]);
  });
  it('one more pass never closes a level: every exercise of a two-exercise level passed is the level', () => {
    const ex = [1, 1, 2, 2].map((tier, i) => ({ id: `e${i}`, tier, available: true, keys: 0 }));
    const at = (n: number) => axisRankStageA({ exercises: ex, passes: ex.slice(0, n).map((e, i) => ({ exerciseId: e.id, tier: e.tier, key: null, at: i })), rankHW: null, placedTier: null, courseTop: 8, started: true, barHW: null }).rank;
    expect([at(0), at(1), at(2), at(3), at(4)]).toEqual([null, null, 1, 1, 2]);
  });
});

describe('every level can be reached with what is offered', () => {
  beforeAll(() => {
    for (const id of STEPS) ITEMS.set(id, passedStep(id));
  }, 600_000);

  it.each(RECORDS)('$name', ({ tracks, lead }) => {
    const sole = tracks.length === 1;
    const like = (sole ? `only:${lead}` : lead) as TrackId | SoleTrack;
    const items: Record<string, ItemState> = Object.assign({}, ...STEPS.filter((id) => stepInTracks(id, tracks)).map((id) => ITEMS.get(id)!));
    const rows: AreaRow[] = courseAreas('keys', { items, track: lead, sole, now: Date.parse('2026-12-21T09:00:00Z') });
    const all = keyLearnerOf(rows)!.passes as readonly AxisPass[];
    const holes: string[] = [];
    for (let L = 0; L <= 8; L++) {
      const passes = all.filter((p) => p.tier <= L); // the learner who passed the steps up to L only
      for (const a of DRILL_AREAS) {
        const cov = keyCoverage(a, L, passes, like);
        for (const s of cov.subs) if (s.missing.length) holes.push(`${a} L${L} ${s.sub}: ${s.missing.map(keyId).join(' ')} (${STEPS.filter((id) => STEP_SUB[id] === s.sub && contentTier(id) === L && stepInTracks(id, tracks)).join(' ')})`);
        const gates = gatingSubs(L, like).filter((s) => SUB_AREA[s].area === a);
        if (!gates.length) continue;
        const exercises = instrumentExercises('keys', areasOf('keys').find((x) => x.id === a)!).filter((e) => offeredInTrack(e.id, lead));
        if (!exercises.some((e) => e.tier === L)) continue;
        const mine = passes.filter((p) => primaryArea('keys', p.exerciseId.replace(/#r\d+$/, '')) === a);
        const rank = axisRankStageA({ exercises, passes: mine, rankHW: null, placedTier: null, courseTop: 8, started: true, barHW: null }).rank;
        if ((rank ?? -1) < L) holes.push(`${a} L${L}: its exercises reach ${rank} [${exercises.filter((e) => e.tier <= L).map((e) => e.id).slice(0, 12).join(' ')}] passes ${mine.length}`);
      }
    }
    // Sight-reading and By ear: their own rows hold their records (the area's `read:` / `ear:` passes)
    for (const a of ['reading', 'byear']) {
      const mine = rows.find((r) => r.area === a)!.persist!.passes;
      for (let L = 0; L <= 8; L++)
        for (const s of keyCoverage(a, L, mine.filter((p) => p.tier <= L), like).subs) if (s.missing.length) holes.push(`${a} L${L} ${s.sub}: ${s.missing.map(keyId).join(' ')}`);
    }
    expect(holes).toEqual([]);
  }, 600_000);
});
