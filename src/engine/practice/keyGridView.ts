// The By key screens' data (docs/SPEC-PRACTICE-BY-SUBAREA v2 §3.8, §4.4–§4.6, chunk B8; owner 2026-12-12 Q10; the approved
// mockups p4 / p5 / d3 in docs/mock-practice-by-subarea.html). Pure. Every state comes from keyState.ts (`keyState`,
// `keyPassedAt`, `requiredKeys`): nothing here decides a pass, a requirement or a review.
//
//   • `keyGridTiles(sub, learner, L, minor)`: the 12 tiles of the key grid in the circle-of-fifths order of the mockup,
//     each with its one state (five marks: filled dot, ring, half dot, small check, nothing).
//   • `levelLineCounts(tiles)`: the one line above the grid ("Level 4 keys: 8 of 10 major passed · 1 fading"); a fading
//     key is a passed key (its review is due), so it counts in both.
//   • `keyEntryStatus(...)`: the entry's one status line ("A♭ major is required for Level 4 · scales passed, arpeggios
//     not yet"), over the session's key-based sub-areas, each at the level its area works towards.
//   • `roundChips(round, today)`: the key round's chips, done / today / waiting (§3.8), with the block's counts.
//   • `roundFilled(before, after)`: the EXIT's chips the session filled.
//   • `nextLevelCredit(...)`: EXIT "counts for Level N+1" (§3.8 / §4.6): a pass this session, in this key, of a level-(N+1)
//     item, where the key is required for N+1 and not for N.

import { keyPassedAt, keyState, requiredKeys, type KeyLearner, type KeyState } from './keyState';
import { keyId, type KeyRef } from './keySets';
import { areaName as axisName } from '../areaMap';
import { SUB_AREA, SUB_AREAS, isPianoSub, type PianoSubId } from '../subAreas';
import type { KeyRoundState } from './keyRound';

/** The grid's order (the mockup's): C at the top-left, round the circle of fifths. */
/** A key not in the level's required set (an extra key). */
export const isOptional = (s: KeyState): boolean => s === 'opt-passed' || s === 'opt-not-yet';

export const GRID_ORDER: readonly number[] = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5];

export interface GridTile {
  key: KeyRef;
  state: KeyState;
}

/** The 12 tiles of one mode for a sub-area working towards Level L (§4.5). */
export function keyGridTiles(sub: PianoSubId, learner: KeyLearner, level: number, minor: boolean): GridTile[] {
  return GRID_ORDER.map((pc) => ({ key: { pc, minor }, state: keyState(sub, { pc, minor }, learner, level) }));
}

/** The level line's numbers: required keys, those passed (fading included: passed, review due), those fading. */
export function levelLineCounts(tiles: readonly GridTile[]): { required: number; passed: number; fading: number } {
  const req = tiles.filter((t) => !isOptional(t.state));
  return { required: req.length, passed: req.filter((t) => t.state !== 'req-not-yet').length, fading: req.filter((t) => t.state === 'req-fading').length };
}

/** The mark a state shows (by shape, never hue). */
export type KeyMarkKind = 'dot' | 'ring' | 'half' | 'check' | 'none';
export const MARK_OF: Readonly<Record<KeyState, KeyMarkKind>> = { 'req-passed': 'dot', 'req-not-yet': 'ring', 'req-fading': 'half', 'opt-passed': 'check', 'opt-not-yet': 'none' };

/** The narrow skill-map area's English name from the one axes table (tests/drillsName: the container says Drills). */
const TECH = axisName('keys', 'technique');
/** The sub-area's chip name (English in every language, as the mockup: "Technique · scales", "Comping"). */
const CHIP: Partial<Record<PianoSubId, string>> = {
  scales: `${TECH} · scales`,
  arpeggios: `${TECH} · arpeggios`,
  fingers: `${TECH} · fingers`,
  hands: `${TECH} · hands`,
  build: 'Harmony · building',
  connect: 'Harmony · connecting',
  comping: 'Comping',
  bass: 'Solo piano · bass',
  lhharmony: 'Solo piano · LH harmony',
  reharm: 'Solo piano · harmonize',
  chordmelody: 'Solo piano · chord melody',
  vocabulary: 'Improvisation · vocabulary',
  lines: 'Improvisation · lines',
  melodic: 'By ear · melody',
  harmonic: 'By ear · harmony',
  transpose: 'By ear · transposition',
  reading: 'Sight-reading',
};
export const subChipName = (sub: string): string => (isPianoSub(sub) ? CHIP[sub] ?? SUB_AREA[sub].name.en : sub);
/** The sub-area's short name inside a line ("scales passed, arpeggios not yet"): English, lower case. */
export const subShortName = (sub: string): string => {
  const c = subChipName(sub);
  const i = c.indexOf(' · ');
  return i < 0 ? c.toLowerCase() : c.slice(i + 3);
};

export interface EntryStatus {
  key: KeyRef;
  /** The level the line names (the first required sub-area's level; when none is required, the first sub-area's). */
  level: number;
  required: boolean;
  /** Required sub-areas at `level`, by state. */
  passed: PianoSubId[];
  fading: PianoSubId[];
  notYet: PianoSubId[];
  /** Not required anywhere: a pass of a level-(level+1) item in this key (§4.6 "already done for Level N+1"). */
  nextDone: boolean;
  /** Not required anywhere, passed at its level in some sub-area (§4.5 "Extra key · XP"). */
  optPassed: boolean;
}

/**
 * The entry's status line (§3.8 / §4.5): `subs` = the session's key-based sub-areas with the level each works towards.
 * Required when the key is in a sub-area's required set at its level; the line names the first such level and the
 * sub-areas required there.
 */
export function keyEntryStatus(key: KeyRef, subs: readonly { sub: PianoSubId; level: number }[], learner: KeyLearner): EntryStatus | null {
  const xs = [...subs].sort((a, b) => SUB_AREAS.findIndex((s) => s.id === a.sub) - SUB_AREAS.findIndex((s) => s.id === b.sub)).map((s) => ({ ...s, state: keyState(s.sub, key, learner, s.level) }));
  if (!xs.length) return null;
  const req = xs.filter((x) => !isOptional(x.state));
  if (req.length) {
    const level = req[0].level;
    const at = req.filter((x) => x.level === level);
    return { key, level, required: true, passed: at.filter((x) => x.state === 'req-passed').map((x) => x.sub), fading: at.filter((x) => x.state === 'req-fading').map((x) => x.sub), notYet: at.filter((x) => x.state === 'req-not-yet').map((x) => x.sub), nextDone: false, optPassed: false };
  }
  const level = xs[0].level;
  const nextDone = xs.some((x) => requiredKeys(x.sub, x.level + 1).some((k) => keyId(k) === keyId(key)) && keyPassedAt(x.sub, key, x.level + 1, learner.passes) !== null);
  return { key, level, required: false, passed: [], fading: [], notYet: [], nextDone, optPassed: xs.some((x) => x.state === 'opt-passed') };
}

export type ChipState = 'done' | 'today' | 'waiting';
export interface RoundChips {
  chips: { sub: string; state: ChipState }[];
  done: number;
  total: number;
  today: number;
  /** This session's number in the round (1 = the round starts now). */
  session: number;
}

/** §3.8 the round's chips: visited in the round = done; still owed and in today's plan = today; the rest waiting. */
export function roundChips(round: Pick<KeyRoundState, 'open' | 'visited' | 'sessions' | 'fresh'>, today: readonly string[]): RoundChips {
  const order = (s: string) => {
    const i = SUB_AREAS.findIndex((x) => x.id === s);
    return i < 0 ? 99 : i;
  };
  const chips = [...round.open]
    .sort((a, b) => order(a) - order(b))
    .map((sub) => ({ sub, state: (round.visited.includes(sub) ? 'done' : today.includes(sub) ? 'today' : 'waiting') as ChipState }));
  return { chips, done: chips.filter((c) => c.state === 'done').length, total: chips.length, today: chips.filter((c) => c.state === 'today').length, session: round.fresh ? 1 : round.sessions + 1 };
}

/** EXIT (§3.8): the sub-areas this session filled — owed when it began, visited now. */
export function roundFilled(before: Pick<KeyRoundState, 'due'>, after: Pick<KeyRoundState, 'visited'>): string[] {
  return before.due.filter((s) => after.visited.includes(s));
}

/**
 * EXIT "counts for Level N+1" (§3.8 / §4.6): the sub-areas where this key is not required for their Level N but is for
 * N+1, and a level-(N+1) item passed in it since `since` (ms). `subs` = the session's sub-areas with their level N.
 */
export function nextLevelCredit(key: KeyRef, subs: readonly { sub: PianoSubId; level: number }[], learner: KeyLearner, since: number): { sub: PianoSubId; level: number }[] {
  const out: { sub: PianoSubId; level: number }[] = [];
  for (const { sub, level } of subs) {
    if (level >= 8) continue;
    const id = keyId(key);
    if (requiredKeys(sub, level).some((k) => keyId(k) === id)) continue;
    if (!requiredKeys(sub, level + 1).some((k) => keyId(k) === id)) continue;
    const at = keyPassedAt(sub, key, level + 1, learner.passes);
    if (at !== null && at >= since) out.push({ sub, level: level + 1 });
  }
  return out;
}
