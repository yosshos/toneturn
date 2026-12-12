// A piano learner for the level bar (owner 2026-12-12, docs/mock-level-progress.html): several areas one step from their
// next level, some keys left, one key fading (its last cold take slipped), and level-ups spread over sessions (the step
// charts and the pace line). Stored records and level-ups as the app keeps them (the axis store, the level log), plus
// one played item for the fading key. Shared by tests/levelBar.test.ts and e2e/levelBar.spec.ts.
import '../../src/engine/topics';
import { contentAt, requiredKeys } from '../../src/engine/practice/keyState';
import { familyById, levelDrills } from '../../src/engine/drills/plan';
import { DEFAULT_DRILL_SETTINGS, type FamilyId, type ItemState } from '../../src/engine/drills/types';
import { newItem } from '../../src/engine/drills/ladder';
import type { AxisPass } from '../../src/engine/axisRank';
import type { PianoSubId } from '../../src/engine/subAreas';
import type { LevelUp } from '../../src/engine/progressModel';

const DAY = 86_400_000;
/** Day 0 of the learner's history: 30 days before `now`. */
export const levelBarT0 = (now: number) => now - 30 * DAY;

/** One record per required key of the sub-area at the level (keys `skip` returns true for are left out). */
function cover(sub: PianoSubId, level: number, t0: number, skip: (pc: number, minor: boolean, i: number) => boolean = () => false): AxisPass[] {
  const out: AxisPass[] = [];
  requiredKeys(sub, level).forEach((k, i) => {
    if (skip(k.pc, k.minor, i)) return;
    const offers = contentAt(sub, level).filter((x) => x.forms.includes(k.minor ? 'minor' : 'major') && x.keys.includes(k.pc));
    const s = offers.find((x) => x.forms.length === 1) ?? offers[0];
    if (s) out.push({ exerciseId: s.ex ?? s.id, tier: level, key: k.pc, at: t0 + i * 600_000 });
  });
  return out;
}
/** One record of a key-free sub-area's first level-L step. */
function one(sub: PianoSubId, level: number, at: number): AxisPass[] {
  const s = contentAt(sub, level)[0];
  return s ? [{ exerciseId: s.ex ?? s.id, tier: level, key: s.keys[0] ?? 0, at }] : [];
}

const G = 7, D = 2, F = 5;

export interface LevelBarLearner {
  passes: Record<string, AxisPass[]>;
  rankHW: Record<string, number>;
  ups: LevelUp[];
  items: Record<string, ItemState>;
  /** The fading key: scales, its pitch class. */
  fadingPc: number;
}

/** `closesAt`: records that land during a session started before it (the exit's "closed this session"): Level 4
 *  arpeggios in G major, Level 3 vocabulary in F major. */
export function levelBarLearner(now: number, closesAt?: number): LevelBarLearner {
  const t0 = levelBarT0(now);
  const d = (n: number) => t0 + n * DAY;
  const passes: Record<string, AxisPass[]> = {
    technique: [...cover('scales', 3, d(1)), ...cover('scales', 4, d(14)), ...cover('arpeggios', 3, d(2)), ...cover('arpeggios', 4, d(16), (pc, minor) => !minor && (pc === G || pc === D)), ...cover('fingers', 3, d(3)), ...cover('fingers', 4, d(18), (_pc, _m, i) => i % 3 === 0)],
    harmony: [...cover('build', 3, d(4)), ...cover('build', 4, d(20), (_pc, _m, i) => i >= 14), ...cover('connect', 3, d(5)), ...cover('connect', 4, d(22), (_pc, _m, i) => i % 2 === 1)],
    improv: [...cover('lines', 2, d(6)), ...cover('lines', 3, d(24)), ...cover('vocabulary', 3, d(25), (pc, minor) => !minor && pc === F)],
    time: [...one('pulse', 2, d(7)), ...one('subdivision', 4, d(26))],
    touch: [...one('dynamics', 3, d(8)), ...one('dynamics', 4, d(19)), ...one('balance', 4, d(21))],
    solo: [...cover('lefthand', 3, d(9)), ...cover('lefthand', 4, d(23), (_pc, _m, i) => i === 2 || i === 5)],
    comping: [...cover('comping', 2, d(10)), ...cover('comping', 3, d(27), (_pc, _m, i) => i === 1)],
  };
  if (closesAt !== undefined) {
    passes.technique.push(...cover('arpeggios', 4, closesAt, (pc, minor) => !(pc === G && !minor)));
    passes.improv.push(...cover('vocabulary', 3, closesAt, (pc, minor) => !(pc === F && !minor)));
  }
  const rankHW = { technique: 3, harmony: 3, improv: 2, time: 3, touch: 3, solo: 3, comping: 2 };
  const up = (area: string, from: number, to: number, day: number): LevelUp => ({ id: `keys:${area}:${to}`, course: 'keys', area, from, to, at: new Date(d(day)).toISOString(), day: new Date(d(day)).toISOString().slice(0, 10) });
  const ups = [up('technique', 1, 2, 1), up('technique', 2, 3, 8), up('harmony', 1, 2, 4), up('harmony', 2, 3, 12), up('improv', 1, 2, 6), up('time', 2, 3, 7)];
  // the fading key: a Level 4 scale passed in that key (its record above), whose last cold take was not clean
  const s = contentAt('scales', 4).find((x) => x.ex === x.id && x.forms.includes('major') && x.forms.length === 1 && x.keys.length > 1)!;
  const fadingPc = s.keys.find((k) => k !== 0) ?? s.keys[0];
  const lv = familyById(s.id.replace(/-\d+$/, '') as FamilyId)!.levels.find((l) => l.id === s.id)!;
  const drill = levelDrills({ ...lv, keys: [fadingPc] }, DEFAULT_DRILL_SETTINGS.keyOrder)[0];
  const at = new Date(now - 3 * 3600_000).toISOString();
  const st: ItemState = { ...newItem(drill), takes: 1, last: at, cold: [{ at, bpm: drill.startBpm, clean: false, gap: null }] };
  return { passes, rankHW, ups, items: { [st.itemId]: st }, fadingPc };
}
