// SPEC-VOICE-2 §4.3 / §6 item 3: the voice course's real area levels — its exercises (one per built level, `vocal:<ref>`,
// tier from voiceTier.ts, keyless) and its sticky pass records (`ax:voice:store.passes`, `source: 'legacy' | 'warm'`).
//
//   • legacy: every ref in `vocal.passed` at the build's first start on this device, recorded once (ui/voiceLegacy.ts);
//   • warm: from then on a ref is recorded only when it is in `vocal.passed` AND has warm evidence: at least 2 saved takes
//     of the level (`VocalTake.level === ref`) with `score >= level.pass`, on at least 2 local days. Expression levels
//     count only takes with `agc !== true` (§3.2). Conservative reading of "within the cents band and with the checker's
//     pass" (SM §4.4): a saved take is the session's best take of an item, so the level's own pass mark is applied per
//     take;
//   • placed is never a pass: a placed level (test / migration, `placedlv`) is never in `vocal.passed`, and only
//     `vocal.passed` feeds these records;
//   • v-top is coverage only (SM-VOICE-1): its records carry `countsForRank: false`, and it has no exercise.
// Records are sticky (merge = union, earliest `at`): nothing here ever removes one. Pure.

import type { AxisExercise, AxisPass } from './axisRank';
import { localDay, type DayOf } from './earLevel';
import { familyOfRef, vocalLevelByRef, VOICE_FAMILIES } from './voiceFamilies';
import { VOICE_COVERAGE_ONLY, voiceAxisOf, voiceTierOf } from './voiceTier';

/** What these rules read of a saved take (`VocalTake`). */
export interface VoiceTakeLike {
  at: string;
  level: number;
  score: number;
  agc?: boolean;
}
/** What these rules read of `progress.vocal`. */
export interface VocalLike {
  passed?: readonly number[];
  takes?: readonly VoiceTakeLike[];
}

const coverageOnly = (ref: number): boolean => VOICE_COVERAGE_ONLY.has(familyOfRef(ref)?.id ?? '');

const EX = new Map<string, AxisExercise[]>();
/** §4.3: the exercises of a voice axis — every built level shown in a family, by `voiceAxisOf` (LEVEL_HOME moves in and
 *  out), minus the coverage-only families. Never the planned refs 2401–2455 before they are built (§7 stage 10): an
 *  unbuilt exercise would hold every rank down. Memoised (catalogue content never changes at run time). */
export function voiceExercises(axis: string): AxisExercise[] {
  let out = EX.get(axis);
  if (out) return out;
  out = [];
  const seen = new Set<number>();
  for (const f of VOICE_FAMILIES) {
    if (VOICE_COVERAGE_ONLY.has(f.id)) continue;
    for (const ref of f.refs) {
      if (seen.has(ref) || !vocalLevelByRef(ref) || voiceAxisOf(ref) !== axis) continue;
      seen.add(ref);
      out.push({ id: `vocal:${ref}`, tier: voiceTierOf(`vocal:${ref}`), keys: 0, available: true });
    }
  }
  EX.set(axis, out);
  return out;
}

const refOf = (exerciseId: string): number | null => (exerciseId.startsWith('vocal:') ? Number(exerciseId.slice(6)) : null);

function record(ref: number, at: number, source: 'warm' | 'legacy'): { area: string; pass: AxisPass } | null {
  const area = voiceAxisOf(ref);
  if (!area || !vocalLevelByRef(ref)) return null;
  return { area, pass: { exerciseId: `vocal:${ref}`, tier: voiceTierOf(`vocal:${ref}`), key: null, at, source, ...(coverageOnly(ref) ? { countsForRank: false } : {}) } };
}

function byArea(list: ({ area: string; pass: AxisPass } | null)[]): Record<string, AxisPass[]> {
  const out: Record<string, AxisPass[]> = {};
  for (const x of list) if (x) (out[x.area] ??= []).push(x.pass);
  for (const ps of Object.values(out)) ps.sort((a, b) => a.at - b.at || (a.exerciseId < b.exerciseId ? -1 : 1));
  return out;
}

const timeOf = (iso: string): number => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : NaN;
};

/** The `at` of a legacy record: the level's first saved take, else `fallback` (deterministic per device). */
function legacyAt(ref: number, takes: readonly VoiceTakeLike[], fallback: number): number {
  let at = Infinity;
  for (const t of takes) if (t.level === ref) at = Math.min(at, timeOf(t.at));
  return Number.isFinite(at) ? at : fallback;
}

/**
 * The release of SPEC-VOICE-2 stage 3 (ISO): a pass is `legacy` only with evidence from before it. A build cannot ship
 * before this time; set it to the real release date when it ships (like snapshot.ts VOICE_RANGE_FOOTNOTE).
 */
// 0.159.0 shipped 2026-12-04; set a day later so a device still on the old build that day keeps its passes as legacy
// (review round 2: an early value is the costlier mistake; tests need it before 2026-12-10)
export const VOICE2_RELEASE_AT = '2026-12-05T12:00:00Z';

/** A passed level with evidence from before the release: a saved take of it before `release`, or no take of it left
 *  (takes are cut to the last 400; a pass always saves its takes, so a pass after the release has one after it). */
export function legacyEligible(ref: number, takes: readonly VoiceTakeLike[], release: number): boolean {
  const mine = takes.filter((t) => t.level === ref).map((t) => timeOf(t.at));
  return !mine.length || mine.some((t) => t < release);
}

/** §6 item 3: the one-time legacy records of `vocal.passed` passed before the release, by area. `fallback` = the `at` of a
 *  level without a take. A pass after the release never becomes `legacy` (it needs its warm evidence). */
export function voiceLegacyPasses(vocal: VocalLike | undefined, fallback: number, release = Date.parse(VOICE2_RELEASE_AT)): Record<string, AxisPass[]> {
  const takes = vocal?.takes ?? [];
  return byArea([...new Set(vocal?.passed ?? [])].filter((ref) => legacyEligible(ref, takes, release)).map((ref) => record(ref, legacyAt(ref, takes, fallback), 'legacy')));
}

/** The warm evidence of one level: the time of the first passing take on its second local day, else null. */
export function voiceWarmAt(ref: number, takes: readonly VoiceTakeLike[], dayOf: DayOf = localDay): number | null {
  const lv = vocalLevelByRef(ref);
  if (!lv) return null;
  const expression = voiceAxisOf(ref) === 'expression';
  const ok = takes
    .filter((t) => t.level === ref && t.score >= lv.pass && !(expression && t.agc === true) && Number.isFinite(timeOf(t.at)))
    .map((t) => timeOf(t.at))
    .sort((a, b) => a - b);
  const days = new Set<string>();
  for (const at of ok) {
    days.add(dayOf(at));
    if (days.size >= 2) return at;
  }
  return null;
}

/** §4.3 rule 3: the warm records of every passed level with its evidence, by area. */
export function voiceWarmPasses(vocal: VocalLike | undefined, dayOf: DayOf = localDay): Record<string, AxisPass[]> {
  const takes = vocal?.takes ?? [];
  return byArea(
    [...new Set(vocal?.passed ?? [])].map((ref) => {
      const at = voiceWarmAt(ref, takes, dayOf);
      return at === null ? null : record(ref, at, 'warm');
    }),
  );
}

/** The refs with a saved take, by area (the facts line's "played"; `started` on an area). */
export function voicePlayedByArea(takes: readonly VoiceTakeLike[] | undefined): Map<string, Set<number>> {
  const out = new Map<string, Set<number>>();
  for (const t of takes ?? []) {
    if (!t.level) continue;
    const a = voiceAxisOf(t.level);
    if (!a) continue;
    if (!out.has(a)) out.set(a, new Set());
    out.get(a)!.add(t.level);
  }
  return out;
}

/** The refs of a list of records (SkillMap's done count, `voiceStickyRefs`). */
export const voicePassRefs = (passes: readonly AxisPass[]): number[] => passes.map((p) => refOf(p.exerciseId)).filter((r): r is number => r !== null && Number.isFinite(r));
