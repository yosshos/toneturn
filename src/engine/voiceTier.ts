// The voice course's content tiers and axes (docs/SPEC-VOICE-2.he.md §4.1, §4.2): every level, topic step, measured step
// and game of the voice course has an axis and a T tier. Pure.
//
//   • `voiceTierOf(key)`: a verified syllabus basis (VOICE_TIER) → its tier; otherwise the interim rule (§4.2), the same as
//     the instruments' `levelTierOf`: `tierOfRating(path rating, 'voice')`. The path rating of a vocal level is the
//     catalogue step's difficulty (path.ts, after `monotoneFamily`); a planned level not built yet reads its
//     `VOICE2_PLACEMENT` rating. Never null.
//   • `voiceAxisOf(ref)`: `axisOfFamily('voice', family, 'vocal:<ref>')` (LEVEL_HOME moves first, §4.1).
//   • `VOICE_STEP_AXIS` / `VOICE_GAME_AXIS`: the topics, measured steps and games (§4.1; amends DA §4.2 rule 8).

import { axisOfFamily } from './axes';
import { tierOfRating } from './drills/tiers';
import { LEVEL_PLACEMENT } from './levelPlacement';
import { GAME_STEPS, stepCatalogue } from './path';
import { familyOfRef, vocalLevelByRef, voiceLevelUnlocked, VOICE_FAMILIES } from './voiceFamilies';

/** The voice axes (§4.1: seven ranked axes and Repertoire). */
export type VoiceAxisId = 'pitch' | 'time' | 'range' | 'expression' | 'harmony' | 'reading' | 'improv' | 'repertoire';
/** `vocal:<ref>`, a topic / measured step id, or `game:<id>`. */
export type VoiceKey = string;

interface VoiceTierEntry {
  axis: VoiceAxisId;
  /** A verified syllabus basis (RES / GAP [C1]); its grade gives the tier (PM §2.4). */
  basis?: `syllabus:${string}`;
  /** The author's proposed tier: recorded, never read until the owner signs it (§4.2). */
  proposal?: number;
  note?: string;
}

/** PM §2.4: syllabus grade → T (G1→T1, G2–3→T2, G4→T3 … G8→T7). */
const T_OF_GRADE = (g: number): number => (g <= 0 ? 0 : g === 1 ? 1 : g <= 3 ? 2 : Math.min(7, g - 1));
const gradeOf = (basis: string): number | null => {
  const m = /:G(\d)/.exec(basis);
  return m ? Number(m[1]) : null;
};

/**
 * §4.2: the levels with a verified basis, and the two recorded proposals. Every other key reads the interim rule.
 * The planned levels (2401–2455) are built in §7 stage 10; their rows sit here so the tier is fixed before they land.
 */
export const VOICE_TIER: Partial<Record<VoiceKey, VoiceTierEntry>> = {
  'vocal:2407': { axis: 'expression', basis: 'syllabus:RSL:G1', note: 'RES [C1]' },
  'vocal:2431': { axis: 'reading', basis: 'syllabus:RSL:G1', note: 'RES [C1]' },
  'vocal:2414': { axis: 'time', basis: 'syllabus:RSL:G1', note: 'RES [C1]' },
  'vocal:2405': { axis: 'expression', basis: 'syllabus:RSL:G2', note: 'RES [C1]' },
  'vocal:2415': { axis: 'time', basis: 'syllabus:RSL:G2', note: 'RES [C1]' },
  'vocal:2432': { axis: 'reading', basis: 'syllabus:RSL:G2', note: 'RES [C1]' },
  'vocal:2451': { axis: 'improv', basis: 'syllabus:RSL:G4', note: 'RSL sight reading, "bars 7–8 improvised" [C1]' },
  'vocal:2452': { axis: 'improv', basis: 'syllabus:RSL:G5', note: 'RSL, "as G4" [C1]' },
  'vocal:2455': { axis: 'improv', basis: 'syllabus:RSL:G5', note: 'RSL, "as G4" [C1]' },
  // Not a verified basis (§4.2): the proposals are recorded only.
  'vocal:2001': { axis: 'pitch', proposal: 2, note: 'only source a code comment (levelPlacement.ts VOICE_PLACEMENT)' },
  'vocal:2423': { axis: 'harmony', proposal: 3, note: '[S14] not verified' },
};

/** The syllabus tier of a key with a verified basis; null otherwise. */
export function voiceBasisTier(key: VoiceKey): number | null {
  const b = VOICE_TIER[key]?.basis;
  const g = b ? gradeOf(b) : null;
  return g === null ? null : T_OF_GRADE(g);
}

let RATING: Map<string, number> | null = null;
/** The catalogue's path rating per step id (memoised: the catalogue is fixed at run time). */
function pathRating(id: string): number | undefined {
  if (!RATING) RATING = new Map(stepCatalogue().map((s) => [s.id, s.difficulty] as const));
  return RATING.get(id);
}

/** §4.2: a key's path rating — the catalogue step, else a curated placement (a planned level), else a game's entry. */
export function voicePathRating(key: VoiceKey): number | undefined {
  const r = pathRating(key) ?? LEVEL_PLACEMENT[key];
  if (r !== undefined) return r;
  if (key.startsWith('game:')) {
    const g = GAME_STEPS[key.slice(5)];
    return g ? (g.minDiff ?? 700) : undefined;
  }
  return undefined;
}

/** §4.2: never null. A verified basis → its tier; otherwise `tierOfRating(path rating, 'voice')` (no rating: T0). */
export function voiceTierOf(key: VoiceKey): number {
  const b = voiceBasisTier(key);
  if (b !== null) return b;
  const r = voicePathRating(key);
  return r === undefined ? 0 : tierOfRating(r, 'voice');
}

/** SM-VOICE-1 (voiceTop.ts): v-top is coverage only — it has an axis and a tier (O2) but never ranks. */
export const VOICE_COVERAGE_ONLY: ReadonlySet<string> = new Set(['v-top']);
const COVERAGE_AXIS: Record<string, VoiceAxisId> = { 'v-top': 'range' };

/** §4.1: a vocal level's axis (LEVEL_HOME `vocal:<ref>` first, then its family); undefined for an unknown ref. */
export function voiceAxisOf(ref: number): string | undefined {
  const f = familyOfRef(ref);
  if (!f) return undefined;
  return axisOfFamily('voice', f.id, `vocal:${ref}`) ?? COVERAGE_AXIS[f.id];
}

/** §4.1: topics and measured steps (prefix match on the step id). */
export const VOICE_STEP_AXIS: readonly { prefix: string; axis: VoiceAxisId }[] = [
  { prefix: 'topic:song-sing:', axis: 'pitch' },
  { prefix: 'topic:sing-intervals:', axis: 'pitch' },
  { prefix: 'topic:audiation:', axis: 'pitch' },
  { prefix: 'topic:sight-tap:', axis: 'reading' },
  { prefix: 'topic:sight-modulate:', axis: 'reading' },
  { prefix: 'licks:voice:', axis: 'improv' },
  { prefix: 'transcribe:voice:', axis: 'pitch' },
];
/** §4.1 (amends DA §4.2 rule 8): a game block sits only in its axis's segment; games never rank (PM M6). */
export const VOICE_GAME_AXIS: Readonly<Record<string, VoiceAxisId>> = {
  flight: 'pitch',
  singback: 'pitch',
  singinterval: 'pitch',
  'rush-interval': 'pitch',
  harmonyhold: 'harmony',
  runcatcher: 'range',
};

/** The axis of any voice key: `vocal:<ref>`, a topic / measured step, or `game:<id>` (or a bare game id). */
export function voiceKeyAxis(key: VoiceKey): string | undefined {
  if (key.startsWith('vocal:')) return voiceAxisOf(Number(key.slice(6)));
  const step = VOICE_STEP_AXIS.find((x) => key.startsWith(x.prefix));
  if (step) return step.axis;
  const g = key.startsWith('game:') ? key.slice(5) : key;
  return VOICE_GAME_AXIS[g];
}

/**
 * §4.3.1 SkillMap "Practise" (:168): the lowest level of an axis that is open and not done yet (by path rating, then
 * family order), else the lowest open one; null when none is open. `doneOf(familyId)` = `voiceDone` of the family.
 */
export function voiceAxisPractiseRef(axis: string, doneOf: (familyId: string) => ReadonlySet<number>, practised: ReadonlySet<number>): number | null {
  let best: { ref: number; r: number; done: boolean } | null = null;
  for (const f of VOICE_FAMILIES) {
    if (VOICE_COVERAGE_ONLY.has(f.id)) continue;
    const done = doneOf(f.id);
    for (const ref of f.refs) {
      if (voiceAxisOf(ref) !== axis || !vocalLevelByRef(ref) || !voiceLevelUnlocked(f, ref, done, practised)) continue;
      const cand = { ref, r: voicePathRating(`vocal:${ref}`) ?? Infinity, done: done.has(ref) };
      if (!best || (best.done && !cand.done) || (best.done === cand.done && cand.r < best.r)) best = cand;
    }
  }
  return best?.ref ?? null;
}
