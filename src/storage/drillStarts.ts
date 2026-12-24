// SPEC-LEVEL-TEST v2.12 §5.2 (round 6 M1): the ONE reader of the level test's start per family. Every site reads
// `drillStartOf`; "no start yet" = an empty result (`hasStarts`). The value is the fold of the synced starts rows
// `ax:<inst>:starts:4:<k>` (storage/testRows.ts `startsOf`).
//
// §12 step 1 (migration): the legacy `settings.drillStart` is the rows' base. Until the `ax:` rows sync between devices
// (SM phase 2b) the folded value is also mirrored into the settings blob, so this module is the only place (with the
// migration and the type) that names the legacy field — the token guard `lt-starts-migration` holds it to that.
//
// SPEC-VOICE-2 §6.2 (versioned voice starts): the voice families' starts are read from `ax:voice2:starts` (places in the
// new order, `voiceOrderV2`) when the family has an entry there; otherwise the v1 value (rows + legacy base) is
// translated read-only through VOICE_ORDER_V1. Every value this module returns is a start in the SHOWN family
// (`VOICE_FAMILIES[f].refs`, 1-based), so callers keep indexing the family they show. The mirror keeps the voice values
// of `settings.drillStart` unchanged (old places, for old builds and the translation).

import type { Progress, Settings } from './progress';
import { daysOf, foldStartsEntry, isStartsRowId, startsOf, unionVoice2StartsRows, type Starts, type StartsRow, type StoredOp } from './testRows';
import type { FamilyId } from '../engine/drills/types';
import { ORDER_BEFORE_STAGE10, STAGE10_RELEASE_AT, translateV1, v2ToShown, VOICE_FAMILIES, VOICE_ORDER_V1, voiceLevelUnlocked, voiceOrderV2, voicePlaceableBy, voicePractised, voiceStage10Kept } from '../engine/voiceFamilies';
import { legacyEligible } from '../engine/voicePasses';

type Legacy = Pick<Settings, 'drillStart'> | null | undefined;
type Rows = Record<string, { kind: string }> | undefined;

/** The voice families (shown, or with a v1 order). */
const VOICE_IDS = new Set<string>([...VOICE_FAMILIES.map((f) => f.id), ...Object.keys(VOICE_ORDER_V1)]);
export const inVoicePrograms = (f: string): boolean => VOICE_IDS.has(f);
/** The name the screens still use (W6, the ui half deletes it). */
export { inVoicePrograms as isVoiceFamily };

/** §6.2: the legacy starts without the voice families (`legacyBase` never reaches a v2 row). */
export const omitVoice = (s: Starts | undefined): Starts => Object.fromEntries(Object.entries(s ?? {}).filter(([f]) => !inVoicePrograms(f))) as Starts;

interface VoiceStartFacts {
  /** The family's start in the v2 order (`voiceOrderV2`). */
  v2: number;
  /** True when the family has an entry in `ax:voice2:starts` (then v1 is never read again). */
  hasV2: boolean;
  /** The refs v1 placed (only without a v2 entry). */
  doneV1: number[];
  /** The v2 entry's ops (which op could place which level: `voicePlaceableBy`). */
  ops: StoredOp[];
}

/** The rows read once per call: the v2 union, the v1 fold (rows + legacy base) and the placed voice levels. */
interface Read {
  v2: ReturnType<typeof unionVoice2StartsRows>;
  v1: Starts;
  placedlv: number[];
}
const readOf = (rows: Rows, legacy: Starts | undefined): Read => ({
  v2: unionVoice2StartsRows(rows),
  v1: startsOf(rows, legacy),
  placedlv: Object.keys(daysOf(rows, 'placedlv'))
    .filter((k) => k.startsWith('vocal:'))
    .map((k) => Number(k.slice(6))),
});

function factsOf(family: string, r: Read): VoiceStartFacts | null {
  const e = r.v2[family];
  if (e) return { v2: foldStartsEntry(e), hasV2: true, doneV1: [], ops: e.ops };
  const v1 = r.v1[family as FamilyId];
  if (typeof v1 !== 'number') return null;
  const t = translateV1(family, v1);
  return { v2: t.start, hasV2: false, doneV1: t.done, ops: [] };
}

/**
 * The places before a v2 start that it really places: a level of VOICE2_UNBUILT_AT_V2 only when an op that reaches past it
 * was written after it was built (`voicePlaceableBy`), so a level unbuilt when an op was written never becomes placed by
 * that op. A translated v1 start (no ops) never sits past an unbuilt level (its start = the first level v1 did not place).
 */
function placedBeforeStart(family: string, f: VoiceStartFacts): number[] {
  return voiceOrderV2(family)
    .slice(0, Math.max(0, f.v2 - 1))
    .filter((ref, i) => voicePlaceableBy(ref, '000000') || f.ops.some((o) => o[0] >= i + 2 && voicePlaceableBy(ref, o[2])));
}

/** A v2 start in the shown family: the first shown level before the start that is not placed (a level built after the
 *  op), else every shown level before it (`v2ToShown`). Today (nothing built since) this is `v2ToShown`. */
function shownStart(family: string, f: VoiceStartFacts): number {
  const placed = new Set(placedBeforeStart(family, f));
  const full = voiceOrderV2(family);
  const shown = VOICE_FAMILIES.find((x) => x.id === family)?.refs ?? [];
  const gap = shown.findIndex((ref) => {
    const i = full.indexOf(ref);
    return i >= 0 && i < f.v2 - 1 && !placed.has(ref);
  });
  return gap >= 0 ? gap + 1 : v2ToShown(family, f.v2);
}

function placedOf(family: string, r: Read): Set<number> {
  const full = voiceOrderV2(family);
  const out = new Set<number>();
  const f = factsOf(family, r);
  if (f) {
    for (const x of placedBeforeStart(family, f)) out.add(x);
    for (const x of f.doneV1) out.add(x);
  }
  const mine = new Set(full);
  for (const x of r.placedlv) if (mine.has(x)) out.add(x);
  return out;
}

/** §6.2: one voice family's start facts (v2 order), or null when neither v2 nor v1 holds a value. */
export const voiceStartFacts = (family: string, rows: Rows, legacy: Starts | undefined): VoiceStartFacts | null => factsOf(family, readOf(rows, legacy));

/** §6.2: a voice family's start, in the shown family (v2 entry wins; else v1 translated read-only). */
export function voiceStartOf(family: string, rows: Rows, legacy: Starts | undefined): number | undefined {
  const f = voiceStartFacts(family, rows, legacy);
  return f ? shownStart(family, f) : undefined;
}

/** §6.2: `startsOf` with every voice family read through `voiceStartOf`. */
export function startsOfV2(rows: Rows, legacy: Starts | undefined): Starts {
  const r = readOf(rows, legacy);
  const out: Starts = { ...r.v1 };
  const fams = new Set<string>([...Object.keys(out).filter(inVoicePrograms), ...Object.keys(r.v2)]);
  for (const f of fams) {
    const x = factsOf(f, r);
    if (x) out[f as FamilyId] = shownStart(f, x);
    else delete out[f as FamilyId];
  }
  return out;
}

/**
 * §6.2 `voicePlaced(family, rows, legacy)`: the places before the start (v2 order) ∪ the family's `placedlv` `vocal:<ref>`
 * records ∪ (without a v2 entry) the refs v1 placed. Placed is never passed: it shows hollow and opens the next level.
 */
export const voicePlaced = (family: string, rows: Rows, legacy: Starts | undefined): ReadonlySet<number> => placedOf(family, readOf(rows, legacy));

/** Every voice family's placed refs (the path's ladder facts and the level test's known facts). */
export function voicePlacedAll(rows: Rows, legacy: Starts | undefined): Record<string, number[]> {
  const r = readOf(rows, legacy);
  const out: Record<string, number[]> = {};
  for (const f of VOICE_FAMILIES) {
    const s = placedOf(f.id, r);
    if (s.size) out[f.id] = [...s];
  }
  return out;
}

/** §4.3 / §4.3.1: the voice levels with a sticky pass record (`legacy` or `warm`) in `ax:voice:store` (any area). */
export function voiceStickyRefs(rows: Rows): number[] {
  const r = rows?.['ax:voice:store'] as { kind: string; passes?: Record<string, { exerciseId: string }[]> } | undefined;
  if (!r || r.kind !== 'store') return [];
  const out = new Set<number>();
  for (const ps of Object.values(r.passes ?? {})) for (const p of ps ?? []) if (p.exerciseId.startsWith('vocal:')) out.add(Number(p.exerciseId.slice(6)));
  return [...out];
}

/** §4.3.1 grandfathering: the levels open under the old unlock rule (synced `ax:all:voiceopen`, ui/voiceLegacy.ts). */
export function voiceGrandfathered(rows: Rows): Set<number> {
  return new Set(
    Object.keys(daysOf(rows, 'voiceopen'))
      .filter((k) => k.startsWith('vocal:'))
      .map((k) => Number(k.slice(6))),
  );
}
/** §4.3.1: the levels that stay open without a done previous one — practised (this device) ∪ grandfathered (synced) ∪
 *  the levels kept from before stage 10 (voiceStage10Kept). */
export function voiceKeptOpen(p: Pick<Progress, 'axisRows' | 'vocal'>, legacy?: Starts): ReadonlySet<number> {
  const out = new Set<number>(voicePractised(p));
  for (const r of voiceGrandfathered(p.axisRows)) out.add(r);
  const [passed, sung] = voiceBeforeStage10(p, legacy);
  for (const r of voiceStage10Kept(passed, sung)) out.add(r);
  // review round 5 N7: the levels passed or placed before the release stay open themselves (not only the next ones)
  for (const r of passed) out.add(r);
  return out;
}
/**
 * The evidence from before stage 10's release: the levels passed before it (`vocal.passed` with a take before it or no
 * take left, as the legacy records judge it; a sticky pass record dated before it; or placed before it:
 * voicePlacedBeforeStage10, with `legacy` = settings.drillStart) and the levels sung before it.
 */
export function voiceBeforeStage10(p: Pick<Progress, 'axisRows' | 'vocal'>, legacy?: Starts): [Set<number>, Set<number>] {
  const release = Date.parse(STAGE10_RELEASE_AT);
  const takes = p.vocal?.takes ?? [];
  const passed = new Set((p.vocal?.passed ?? []).filter((ref) => legacyEligible(ref, takes, release)));
  const r = p.axisRows?.['ax:voice:store'] as { kind: string; passes?: Record<string, { exerciseId: string; at: number }[]> } | undefined;
  if (r?.kind === 'store') for (const ps of Object.values(r.passes ?? {})) for (const x of ps ?? []) if (x.exerciseId.startsWith('vocal:') && x.at < release) passed.add(Number(x.exerciseId.slice(6)));
  const sung = new Set(takes.filter((t) => t.level && Date.parse(t.at) < release).map((t) => t.level));
  for (const f of Object.keys(ORDER_BEFORE_STAGE10)) for (const ref of voicePlacedBeforeStage10(f, p.axisRows, legacy)) passed.add(ref);
  return [passed, sung];
}

/** The UTC day (yyyymmdd) of an instant; placedlv days are written as the UTC day too (levelTestWrite.ts). */
export const utcDayNumber = (ms: number): number => {
  const d = new Date(ms);
  return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
};

/** The v1 starts rows with only their ops written before `release` (ms): what the old builds had placed by then. */
function v1RowsBefore(rows: Rows, release: number): Rows {
  if (!rows) return rows;
  const out: Record<string, { kind: string }> = {};
  for (const [id, r] of Object.entries(rows)) {
    if (!isStartsRowId(id) || r.kind !== 'starts') {
      out[id] = r;
      continue;
    }
    const fams = (r as unknown as { fams: StartsRow }).fams ?? {};
    const kept: StartsRow = {};
    for (const [f, e] of Object.entries(fams)) if (e) kept[f] = { ...e, ops: e.ops.filter((o) => parseInt(o[2], 36) * 1000 < release) };
    out[id] = { ...r, fams: kept } as unknown as { kind: string };
  }
  return out;
}

/**
 * Review rounds 3 (B1) and 4 (B1'): the levels a family had placed before stage 10's release count as passed before it
 * (placed opens the next level the same way):
 * - the v1 start (legacy base + the v1 row ops written before the release), translated, whether or not the family has a
 *   v2 entry since: a test after the release seeds the v2 entry and re-dates the v1-placed levels, but the v1 facts stay;
 * - the v2 ops written before the release (folded alone: a later op never moves this set);
 * - the `placedlv` records dated on or before the release's UTC day (days carry no time; the release day counts as before,
 *   so nothing placed that day relocks).
 */
export function voicePlacedBeforeStage10(family: string, rows: Rows, legacy: Starts | undefined): number[] {
  const release = Date.parse(STAGE10_RELEASE_AT);
  const out = new Set<number>();
  const v1 = startsOf(v1RowsBefore(rows, release), legacy)[family as FamilyId];
  if (typeof v1 === 'number') {
    const t = translateV1(family, v1);
    for (const x of [...placedBeforeStart(family, { v2: t.start, hasV2: false, doneV1: t.done, ops: [] }), ...t.done]) out.add(x);
  }
  const e = unionVoice2StartsRows(rows)[family];
  if (e) {
    const ops = e.ops.filter((o) => parseInt(o[2], 36) * 1000 < release);
    if (ops.length || e.base !== undefined) for (const x of placedBeforeStart(family, { v2: foldStartsEntry({ base: e.base, ops }), hasV2: true, doneV1: [], ops })) out.add(x);
  }
  const day = utcDayNumber(release);
  const mine = new Set(voiceOrderV2(family));
  for (const [k, at] of Object.entries(daysOf(rows, 'placedlv'))) {
    const ref = Number(k.slice(6));
    if (k.startsWith('vocal:') && mine.has(ref) && at <= day) out.add(ref);
  }
  return [...out];
}

/**
 * Review round 4 (S8, the owner's partner: never lose progress): the levels of v-time and v-harmony open on the evidence
 * from before the release alone (passed, sung or placed before it; voiceStage10Kept). A test after the release may lower
 * a family, and its `set` op compacts the pre-release ops away, so levelTestWrite freezes these as synced `voiceopen`
 * days first (voiceGrandfathered keeps them open for good).
 */
export function voiceOpenBeforeStage10(p: Pick<Progress, 'axisRows' | 'vocal'>, legacy: Starts | undefined): number[] {
  const [passed, sung] = voiceBeforeStage10(p, legacy);
  const kept = new Set<number>([...voiceStage10Kept(passed, sung), ...sung]);
  const out: number[] = [];
  for (const id of Object.keys(ORDER_BEFORE_STAGE10)) {
    const f = VOICE_FAMILIES.find((x) => x.id === id);
    if (!f || !f.refs.some((r) => passed.has(r) || sung.has(r))) continue;
    for (const ref of f.refs) if (voiceLevelUnlocked(f, ref, passed, kept)) out.push(ref);
  }
  return out;
}

/**
 * §4.3.1 `voiceDone`: `vocal.passed` ∪ the sticky voice passes (`ax:voice:store`, when it exists: §7 stage 3) ∪
 * `voicePlaced`. The sticky passes are read by the caller and handed in (`sticky`).
 */
export function voiceDone(familyId: string, p: Pick<Progress, 'axisRows' | 'vocal'>, legacy: Starts | undefined, sticky: Iterable<number> = []): ReadonlySet<number> {
  const out = new Set<number>(p.vocal?.passed ?? []);
  for (const r of sticky) out.add(r);
  for (const r of voicePlaced(familyId, p.axisRows, legacy)) out.add(r);
  return out;
}

/** §5.2: the start per family, read everywhere (the rows' fold over the legacy base; voice through `startsOfV2`). */
export const drillStartOf = (p: Pick<Progress, 'axisRows'> | null | undefined, s?: Legacy): Starts => startsOfV2(p?.axisRows, s?.drillStart);
/** "No start yet" = an empty result (a literal `!settings.drillStart` swap would never be falsy). */
export const hasStarts = (p: Pick<Progress, 'axisRows'> | null | undefined, s?: Legacy): boolean => Object.keys(drillStartOf(p, s)).length > 0;
/** The legacy value itself (the migration's base, the readers' memo dependency); never a start reader. */
export const legacyStarts = (s: Legacy): Starts | undefined => s?.drillStart;
/**
 * The settings patch that mirrors the folded starts into the blob (until the `ax:` rows sync). SPEC-VOICE-2 §6.2: the
 * voice families keep their previous values (old places) unchanged; every other family takes the new fold.
 */
export const startsMirror = (starts: Starts, prev: Legacy): Pick<Settings, 'drillStart'> => {
  const keep = Object.entries(prev?.drillStart ?? {}).filter(([f]) => inVoicePrograms(f));
  return { drillStart: { ...omitVoice(starts), ...Object.fromEntries(keep) } as Starts };
};
