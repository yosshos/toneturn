// The By key session's fresh slot (docs/SPEC-PRACTICE-BY-SUBAREA.md v2 §3.5, chunk B3b; owner 2026-12-12). Pure.
//
// Every key session of ≥ FRESH_MIN_MINUTES has ONE fresh item, in the session's key K, after the slots and before the
// closer: reading → play back → transposition, rotating across sessions and keys (its own rotation: the kind played
// longest ago goes next; it never holds a key round open, §3.4). Measured like scales (owner 2026-12-12): the item is
// the step (one stage for now) × key, the content is new on every take (storage/freshCall.ts salts it; a reload replays
// the pending one), the frozen pass rule (`itemPass`) and engine are the scale's, and promotion needs the level's key set
// (keySets.ts K_R / K_E / K_T, keyState's coverage).
//
//   • Reading in K: a rule-based passage (k-read, control reading, k-first clef reading: no written passages) at the
//     learner's Sight-reading level. K outside K_R(L): one level lower (it counts there; SIGHT-READING-LADDER §3.4); at
//     L0 a five-finger passage in K's position, practice (K is an extra key). Library excerpts are the next source
//     (SIGHT-READING-LADDER §3.2, R3): not ready, so the generator serves.
//   • Play back in K: the learner's melody-by-ear level (harmony by ear from its gate, L3, alternating). PREREQUISITE
//     (owner): the call only uses material already practised well — the key's scale acquired for scale-degree calls, a
//     voicing PASSED in Harmony for calls over that harmony, the previous phrase step played back clean for the next.
//   • Transpose into K: from L1 (the first level whose K_T holds two keys of one mode, AUDIT-BY-EAR §6.1), only when K
//     and the source are both in K_T(L), same mode; source = the most recently practised other key of K_T(L) in K's mode,
//     else the nearest on the circle of 5ths (ties: the flat side). Material = the play-back material of the level below,
//     and only once the learner has played that material back cleanly (owner).
//   • Hearings: the stage's allowance (practice/hearings.ts); a take over it is practice.

import { contentTier } from '../contentTier';
import { familyById } from '../drills/plan';
import { itemPass } from '../drills/ladder';
import { TRANSPOSE_STEPS, TRANSPOSE_TEMPO, type LevelDef, type SpecTemplate } from '../drills/generate';
import type { DrillSpec, FamilyId, ItemState } from '../drills/types';
import { PHRASE_EAR_STEPS } from '../drills/keyIndex';
import { STEP_SUB, type PianoSubId } from '../subAreas';
import { stepsOfSub } from '../subAreaLevels';
import { rbrOfStep } from '../reharmRules';
import { gateOf, subWindow, type SubGates } from './subGate';
import { keySet } from './keySets';
import { READ_FAMILIES } from '../drills/channel';
import { stagedSpec } from '../reading/stages';

export type FreshKind = 'reading' | 'playback' | 'transpose' | 'reharm';
/** §3.5: under this many minutes there is no fresh slot (By topic and the workout carry them). */
export const FRESH_MIN_MINUTES = 20;
/** The rotation's order (ties: never played, or played at the same time). */
export const FRESH_ORDER: readonly FreshKind[] = ['reading', 'playback', 'transpose', 'reharm'];

/** AUDIT-BY-EAR §4.4 `transpose`: start → target ♩ per level L1–L8 (now beside the catalogue's transposition steps). */
export { TRANSPOSE_TEMPO } from '../drills/generate';

const mod12 = (k: number) => ((k % 12) + 12) % 12;
const T = (en: string, he: string) => ({ en, he });
const lastOf = (st: ItemState | undefined): number => {
  const t = st?.last ? Date.parse(st.last) : NaN;
  return Number.isFinite(t) ? t : -Infinity;
};
const kindOfId = (itemId: string): string => itemId.split(':')[1] ?? '';
const keyOfId = (itemId: string): number => Number(itemId.split(':')[2]);
const minorOfId = (itemId: string): boolean => itemId.split(':').slice(4).includes('m');

// ------------------------------------------------------------------------------------------------ item classes

const TRANSPOSE_KINDS = new Set(['transpose', 'transpose-k']);
/** Is an item a reading take (a fresh-capable reading kind)? */
const isReadingItem = (st: ItemState): boolean => st.family === 'k-read' || (st.family === 'control' && kindOfId(st.itemId) === 'reading') || (st.family === 'k-first' && kindOfId(st.itemId) === 'kf-read');
const isTransposeItem = (st: ItemState): boolean => st.family === 'k-ear' && TRANSPOSE_KINDS.has(kindOfId(st.itemId));
const isPlaybackItem = (st: ItemState): boolean => (st.family === 'k-phrase' || st.family === 'k-ear') && !isTransposeItem(st) && !st.itemId.endsWith(':hc');
/** BYKEY-AUDIT G1 (owner 2026-12-18): Harmonize a melody (a rule × key item of k-rbr: the tune and its slots are fresh per take). */
const isReharmItem = (st: ItemState): boolean => st.family === 'k-rbr';
const KIND_OF: Record<FreshKind, (st: ItemState) => boolean> = { reading: isReadingItem, playback: isPlaybackItem, transpose: isTransposeItem, reharm: isReharmItem };

/** When a fresh kind was last played (any key), -Infinity never. */
export function freshLastAt(kind: FreshKind, items: Record<string, ItemState>): number {
  let at = -Infinity;
  for (const st of Object.values(items)) if (st && st.takes > 0 && KIND_OF[kind](st)) at = Math.max(at, lastOf(st));
  return at;
}

// ------------------------------------------------------------------------------------------------ "practised well"

const STEP_KINDS = new Map<string, { fam: string; kinds: Set<string> } | null>();
/** A step's family and the kinds its items carry. */
function stepKinds(stepId: string): { fam: string; kinds: Set<string> } | null {
  if (STEP_KINDS.has(stepId)) return STEP_KINDS.get(stepId)!;
  const fam = stepId.replace(/-\d+$/, '');
  const lv = familyById(fam as FamilyId)?.levels.find((l) => l.id === stepId);
  const out = lv ? { fam, kinds: new Set(lv.specs.map((s) => s.kind)) } : null;
  STEP_KINDS.set(stepId, out);
  return out;
}
/** The items of a step (any key): its family and one of its kinds. */
const stepItems = (stepId: string, items: Record<string, ItemState>): ItemState[] => {
  const k = stepKinds(stepId);
  return k ? Object.values(items).filter((st) => !!st && st.family === k.fam && k.kinds.has(kindOfId(st.itemId))) : [];
};
/** Passed at its target (the frozen rule, read only). */
const passed = (st: ItemState): boolean => !!st.targetBpm && st.targetBpm > 0 && itemPass(st, st.goalBpm || st.targetBpm, st.targetBpm).target;
/** Played back clean at least once (a by-ear step's material "played back cleanly"). */
const playedClean = (st: ItemState): boolean => st.cleanBpm > 0 || (st.channels?.['ear-fresh']?.clean ?? 0) > 0 || (st.channels?.['ear-known']?.clean ?? 0) > 0;
/** Acquired (2 clean working takes, rateEvents) or passed. */
const acquired = (st: ItemState): boolean => !!st.acq || passed(st);

/**
 * The by-ear steps' prerequisites (owner 2026-12-12: a call only uses material already practised well). Each entry is a
 * list of conditions, all needed; a condition is alternatives split by `|`. `@scale` = the session key's scale acquired;
 * a Harmony step (voicings, the harmonised k-sharm rows) = passed at its target in any key; a by-ear step = played back
 * clean in any key. A k-phrase line follows the by-ear melody ladder: its first step needs the T3 melody echoes (k-ear-24 / -25).
 */
export const EAR_PREREQ: Readonly<Record<string, readonly string[]>> = {
  'k-ear-1': ['@scale'],
  'k-ear-2': ['@scale'],
  'k-ear-3': ['@scale'],
  'k-ear-4': ['@scale'],
  'k-ear-9': ['@scale', 'voicings-1|k-sharm-7'],
  'k-ear-5': ['voicings-1|k-sharm-7'],
  'k-ear-6': ['voicings-1|k-sharm-7'],
  'k-ear-7': ['voicings-1|k-sharm-7'],
  'k-ear-10': ['voicings-3'],
  'k-ear-11': ['voicings-13'],
  'k-ear-12': ['voicings-2|k-sharm-11'],
  'k-ear-13': ['voicings-10'],
  'k-ear-14': ['voicings-16'],
  'k-ear-15': ['voicings-6'],
  'k-ear-16': ['voicings-3'],
  // AUDIT-BY-EAR §4.4: the classical melody rows of By ear (L4, L5, L7, L8) climb one step at a time from the L3 melody echoes; the
  // lower part of two parts (L7) also needs the two-part step (k-ear-9)
  'k-ear-30': ['@scale', 'k-ear-24|k-ear-25'],
  'k-ear-31': ['k-ear-30'],
  'k-ear-32': ['k-ear-31', 'k-ear-9'],
  'k-ear-33': ['k-ear-32'],
  // owner 2026-12-20: the first jazz line by ear needs the by-ear melody level just below it (the T3 echoes of a melody
  // with leaps, either hand) played back clean, as well as the harmony it sits on
  'k-phrase-1': ['voicings-2|k-sharm-11', 'k-ear-24|k-ear-25'],
  'k-phrase-2': ['k-phrase-1'],
  'k-phrase-3': ['k-phrase-2'],
  'k-phrase-4': ['k-phrase-3'],
  'k-phrase-5': ['k-phrase-4', 'voicings-3'],
  'k-phrase-6': ['k-phrase-5'],
};
const EAR_FAMS = new Set(['k-ear', 'k-phrase']);

/** Is one condition met (see EAR_PREREQ)? */
function condMet(cond: string, root: number, minor: boolean, items: Record<string, ItemState>): boolean {
  return cond.split('|').some((c) => {
    if (c === '@scale') return Object.values(items).some((st) => !!st && st.family === 'scales' && mod12(st.key) === mod12(root) && minorOfId(st.itemId) === minor && acquired(st));
    const xs = stepItems(c, items);
    return EAR_FAMS.has(c.replace(/-\d+$/, '')) ? xs.some(playedClean) : xs.some(passed);
  });
}
/** Every prerequisite of a by-ear step met (a step without an entry has none). */
export function earPrereqMet(stepId: string, root: number, minor: boolean, items: Record<string, ItemState>): boolean {
  return (EAR_PREREQ[stepId] ?? []).every((c) => condMet(c, root, minor, items));
}
/**
 * The one rule that opens a by-ear call step for a learner (owner 2026-12-20: by ear has one owner): its content level is at most
 * its sub-area's gate + 1 (the melody-by-ear or the harmony-by-ear level) AND its prerequisites are met. The fresh slot's pick
 * (playbackPick) and the key matrix's by-ear cells (the daily workout's by-ear block, keyMatrix) both ask exactly this.
 */
export function earStepOpen(stepId: string, root: number, minor: boolean, items: Record<string, ItemState>, gates: SubGates | undefined, tier: number): boolean {
  const sub = STEP_SUB[stepId] as PianoSubId | undefined;
  const t = contentTier(stepId);
  if (!sub || t === null || t > gateOf(gates, sub, tier) + 1) return false;
  return earPrereqMet(stepId, root, minor, items);
}

// ------------------------------------------------------------------------------------------------ the pick

export interface FreshOpts {
  root: number;
  minor: boolean;
  /** The caller's tier (the gate of a sub-area without gates). */
  tier: number;
  gates?: SubGates;
  items: Record<string, ItemState>;
}

export interface FreshPick {
  kind: FreshKind;
  /** The visit's level: one key, one spec (the item), its own title. */
  level: LevelDef;
  /** The step it belongs to (its records, its level), or null (a transposition level the catalogue has no step for). */
  stepId: string | null;
  /** The sub-area it measures. */
  sub: PianoSubId;
  /** The level it is played (and counted) at. */
  lvl: number;
  /** K outside the level's set: set one level lower (reading), or practice in an extra key (reading at L0). */
  lower?: true;
  extra?: true;
  /** Transposition: the source key (pitch class). */
  src?: number;
}

/** The highest content tier ≤ `top` among steps, with the steps at it (empty when none). */
function topSteps(ids: readonly string[], top: number): string[] {
  const tiered = ids.map((id) => ({ id, t: contentTier(id) })).filter((x): x is { id: string; t: number } => x.t !== null && x.t <= top);
  if (!tiered.length) return [];
  const best = Math.max(...tiered.map((x) => x.t));
  return tiered.filter((x) => x.t === best).map((x) => x.id);
}
/** The spec of a step played longest ago in this key (never played first), then catalogue order. */
function stalestSpec(lv: LevelDef, root: number, minor: boolean, items: Record<string, ItemState>, specs = lv.specs): SpecTemplate | null {
  let best: SpecTemplate | null = null;
  let at = Infinity;
  for (const sp of specs) {
    const id = [sp.family, sp.kind, String(mod12(root)), sp.hands].join(':');
    let t = -Infinity;
    for (const st of Object.values(items)) if (st && st.itemId.startsWith(id + ':') && minorOfId(st.itemId) === minor) t = Math.max(t, lastOf(st));
    for (const st of [items[id]]) if (st) t = Math.max(t, lastOf(st));
    if (t < at) {
      at = t;
      best = sp;
    }
  }
  return best;
}
const levelOf = (stepId: string): LevelDef | undefined => familyById(stepId.replace(/-\d+$/, '') as FamilyId)?.levels.find((l) => l.id === stepId);
/** The hand a spec plays (a spec without a single hand plays both). */
const handOfSp = (sp: SpecTemplate): string => (sp.hands === 'R' || sp.hands === 'L' ? sp.hands : 'RL');
/** A spec's takes in this key and mode (its items by id prefix, as stalestSpec reads them). */
function takesOfSpec(sp: SpecTemplate, root: number, minor: boolean, items: Record<string, ItemState>): number {
  const id = [sp.family, sp.kind, String(mod12(root)), sp.hands].join(':');
  let n = items[id]?.takes ?? 0;
  for (const st of Object.values(items)) if (st && st.itemId.startsWith(id + ':') && minorOfId(st.itemId) === minor) n += st.takes ?? 0;
  return n;
}
/**
 * The hand the specs owe (owner rule hand-split-axis: each hand is served, the left hand alone too): the hand they offer
 * with the fewest takes in this key (a tie: the left hand, then the right, then both); null when they offer one hand only.
 */
export function owedHand(specs: readonly SpecTemplate[], root: number, minor: boolean, items: Record<string, ItemState>): string | null {
  const taken = new Map<string, number>();
  for (const sp of specs) taken.set(handOfSp(sp), (taken.get(handOfSp(sp)) ?? 0) + takesOfSpec(sp, root, minor, items));
  if (taken.size < 2) return null;
  const order = ['L', 'R', 'RL'];
  return [...taken.keys()].sort((a, b) => taken.get(a)! - taken.get(b)! || order.indexOf(a) - order.indexOf(b))[0];
}
/** The step of a list played longest ago (any key). */
const stalestStep = (ids: readonly string[], items: Record<string, ItemState>): string | undefined =>
  ids.map((id) => ({ id, t: Math.max(-Infinity, ...stepItems(id, items).map(lastOf)) })).sort((a, b) => a.t - b.t || ids.indexOf(a.id) - ids.indexOf(b.id))[0]?.id;

/** The fresh visit's level: the step's level in K with one spec, its id under the key session's prefix. */
function oneSpecLevel(lv: LevelDef, root: number, sp: SpecTemplate, title: { en: string; he: string }, extra: Partial<SpecTemplate> = {}): LevelDef {
  return { ...lv, id: `key-${mod12(root)}-fresh-${lv.id}`, title, specs: [{ ...sp, ...extra }], keys: [mod12(root)] };
}

/** Reading families the generator salts (no written pieces). */
const READ_OK = (sp: SpecTemplate): boolean => sp.family === 'k-read' || (sp.family === 'control' && sp.kind === 'reading') || (sp.family === 'k-first' && sp.kind === 'kf-read');

/** Reading in K (§3.5 row 1). */
export function readingPick(o: FreshOpts): FreshPick | null {
  const mode = o.minor ? 'minor' : 'major';
  let L = gateOf(o.gates, 'reading', o.tier);
  let lower = false;
  let extra = false;
  if (!keySet('reading', L, mode).includes(mod12(o.root))) {
    if (L > 0) {
      L -= 1;
      lower = true;
    } else extra = true;
  }
  const all = stepsOfSub('reading').filter((id) => (levelOf(id)?.specs ?? []).some(READ_OK));
  // the measured reading steps first (their fresh takes feed the Sight-reading level: READ_FAMILIES); below the first
  // of them (L0) the clef-reading and five-finger steps, practice
  const measured = all.filter((id) => READ_FAMILIES.has(id.replace(/-\d+$/, '')) && (contentTier(id) ?? 99) <= L);
  const steps = measured.length ? measured : all;
  for (let top = L; top >= 0; top--) {
    const at = topSteps(steps, top);
    if (!at.length) continue;
    // the owed hand first (each hand of the reading steps is served, not the right hand of every new step first), then the
    // step and the spec played longest ago
    const readOf = (sid: string) => (levelOf(sid)?.specs ?? []).filter(READ_OK);
    const owed = owedHand(at.flatMap(readOf), o.root, o.minor, o.items);
    const owing = owed ? at.filter((sid) => readOf(sid).some((x) => handOfSp(x) === owed)) : [];
    const id = stalestStep(owing.length ? owing : at, o.items)!;
    const lv = levelOf(id)!;
    const ofHand = owed ? readOf(id).filter((x) => handOfSp(x) === owed) : [];
    const sp = stalestSpec(lv, o.root, o.minor, o.items, ofHand.length ? ofHand : readOf(id));
    if (!sp) continue;
    // a minor session reads in the minor (the generators that have it; the clef-reading pieces stay in the position)
    const minorOk = o.minor && (sp.family === 'k-read' || sp.family === 'control');
    // SPEC-SIGHT-READING-LADDER §4 / §8: the learner's current stage of the step in K (a, b, then c; reading/stages.ts)
    const st = stagedSpec({ ...sp, key: mod12(o.root), ...(minorOk ? { minor: true } : {}) } as DrillSpec, o.items).stage;
    return { kind: 'reading', level: oneSpecLevel(lv, o.root, sp, T('Read in the key', 'קריאה בסולם'), { ...(minorOk ? { minor: true } : {}), ...(st ? { stage: st } : {}) }), stepId: id, sub: 'reading', lvl: contentTier(id) ?? top, ...(lower ? { lower: true as const } : {}), ...(extra ? { extra: true as const } : {}) };
  }
  return null;
}

/** The by-ear steps a key session can play (the long 4- and 8-bar phrases stay in Drills). */
const PLAYABLE_PHRASE = new Set(PHRASE_EAR_STEPS.major.map((s) => `k-phrase-${s.n}`));
/** A minor session: the k-phrase steps with minor options (and their options). */
const MINOR_PHRASE = new Map<string, readonly number[]>(PHRASE_EAR_STEPS.minor.map((s) => [`k-phrase-${s.n}`, s.opts]));

/** Play back in K (§3.5 row 2): melody by ear, and harmony by ear from its gate (alternating, the staler first). */
export function playbackPick(o: FreshOpts): FreshPick | null {
  const subs: PianoSubId[] = ['melodic'];
  if (gateOf(o.gates, 'harmonic', o.tier) + 1 >= 3) subs.push('harmonic');
  const cands = subs
    .map((sub) => {
      const L = gateOf(o.gates, sub, o.tier) + 1;
      const steps = stepsOfSub(sub).filter((id) => {
        const fam = id.replace(/-\d+$/, '');
        if (fam === 'k-phrase') return PLAYABLE_PHRASE.has(id) && (!o.minor || MINOR_PHRASE.has(id));
        // the k-ear calls: harmonic kinds are major-key progressions (a minor session plays melody only)
        return fam === 'k-ear' && STEP_SUB[id] === sub && id !== 'k-ear-8' && (!o.minor || sub === 'melodic');
      });
      const ok = steps.filter((id) => earStepOpen(id, o.root, o.minor, o.items, o.gates, o.tier));
      for (let top = L; top >= 0; top--) {
        const at = topSteps(ok, top);
        if (at.length) return { sub, id: stalestStep(at, o.items)!, t: Math.max(-Infinity, ...steps.flatMap((s) => stepItems(s, o.items)).map(lastOf)) };
      }
      return null;
    })
    .filter((x): x is { sub: PianoSubId; id: string; t: number } => !!x)
    .sort((a, b) => a.t - b.t);
  const c = cands[0];
  if (!c) return null;
  const lv = levelOf(c.id)!;
  const mOpts = o.minor ? MINOR_PHRASE.get(c.id) : undefined;
  const pool = mOpts ? lv.specs.filter((sp) => mOpts.includes((sp as { option?: number }).option ?? 0)) : lv.specs;
  const sp = stalestSpec(lv, o.root, o.minor, o.items, pool.length ? pool : lv.specs);
  if (!sp) return null;
  // a minor session's k-ear call is in the minor (harmonic minor); a k-phrase minor option is minor by its option
  const extra: Partial<SpecTemplate> = o.minor && sp.family === 'k-ear' ? { minor: true } : {};
  return { kind: 'playback', level: oneSpecLevel(lv, o.root, sp, T('By ear: play it back in the key', 'בשמיעה: לנגן בחזרה בסולם'), extra), stepId: c.id, sub: c.sub, lvl: contentTier(c.id) ?? 0 };
}

/** The circle-of-5ths position of a pitch class (C 0, G 1, D 2 …, F 11). */
const fifths = (pc: number) => (mod12(pc) * 7) % 12;
/**
 * The transposition's source key (AUDIT-BY-EAR §4.6): the most recently practised key of `set` other than K in K's mode
 * (any item in that key and mode), else the nearest on the circle of 5ths, ties to the flat side. Null: no other key.
 */
export function transposeSource(root: number, minor: boolean, set: readonly number[], items: Record<string, ItemState>): number | null {
  const others = set.map(mod12).filter((k) => k !== mod12(root));
  if (!others.length) return null;
  let best: number | null = null;
  let at = -Infinity;
  for (const st of Object.values(items)) {
    if (!st || !st.takes) continue;
    const k = keyOfId(st.itemId);
    if (!others.includes(k) || minorOfId(st.itemId) !== minor) continue;
    const t = lastOf(st);
    if (t > at) {
      at = t;
      best = k;
    }
  }
  if (best !== null) return best;
  const p = fifths(root);
  const dist = (k: number) => {
    const d = (fifths(k) - p + 12) % 12;
    return { d: Math.min(d, 12 - d), flat: d > 6 || d === 0 ? 0 : 1 };
  };
  return [...others].sort((a, b) => dist(a).d - dist(b).d || dist(a).flat - dist(b).flat)[0];
}

/** Transpose into K (§3.5 row 3; AUDIT-BY-EAR §6.1: from L1, both keys in K_T(L), same mode). */
export function transposePick(o: FreshOpts): FreshPick | null {
  const L = Math.max(1, Math.min(8, gateOf(o.gates, 'transpose', o.tier)));
  const set = keySet('transpose', L, o.minor ? 'minor' : 'major');
  if (!set.includes(mod12(o.root)) || set.length < 2) return null;
  // the material: play back of the level below — only once the learner has played that back cleanly (owner)
  const below = stepsOfSub('melodic').filter((id) => (contentTier(id) ?? 99) <= L - 1);
  if (!below.some((id) => stepItems(id, o.items).some(playedClean))) return null;
  const src = transposeSource(o.root, o.minor, set, o.items);
  if (src === null) return null;
  const base = levelOf('k-ear-8');
  if (!base) return null;
  const tempo = TRANSPOSE_TEMPO[L - 1];
  const sp: SpecTemplate = { family: 'k-ear', kind: 'transpose-k', hands: 'R', option: L, tempo: tempo[0], ...(o.minor ? { minor: true } : {}) } as SpecTemplate;
  const level: LevelDef = { ...base, id: `key-${mod12(o.root)}-fresh-k-ear-t${L}`, title: T('By ear: transpose into the key', 'בשמיעה: טרנספוזיציה לסולם'), specs: [{ ...sp, src } as SpecTemplate], keys: [mod12(o.root)], tempo };
  // the level's By topic step (B10: k-ear-17…23, L4 k-ear-8)
  return { kind: 'transpose', level, stepId: TRANSPOSE_STEPS[L - 1] ?? null, sub: 'transpose', lvl: L, src };
}

/**
 * Harmonize a melody in K (BYKEY-AUDIT G1, owner wish 2026-12-18; SPEC-REHARM v2 §11.1: served in the day's key like the
 * fresh slot, `roundFree`, never holding a key round open): the rule (k-rbr step) of the sub-area's window — gate − 2 …
 * gate + 1, the stretch — played longest ago in K (never played first, then the lower level), its item the rule × key. A
 * minor session takes the rules with a minor option (rb-minor …), a major one the rest. Null while the sub-area waits below
 * its first level (L1) or no rule of the window runs in the mode.
 */
export function reharmPick(o: FreshOpts): FreshPick | null {
  const w = subWindow('reharm', gateOf(o.gates, 'reharm', o.tier));
  if (!w) return null;
  const mine = (sp: SpecTemplate) => !!(sp as { minor?: boolean }).minor === o.minor;
  const cands = stepsOfSub('reharm')
    .filter((id) => !!rbrOfStep(id))
    .map((id) => ({ id, t: contentTier(id), lv: levelOf(id) }))
    .filter((x): x is { id: string; t: number; lv: LevelDef } => x.t !== null && x.t >= w.lo && x.t <= w.hi && !!x.lv && x.lv.specs.some(mine));
  if (!cands.length) return null;
  const lastIn = (lv: LevelDef): number => {
    let t = -Infinity;
    for (const sp of lv.specs.filter(mine)) {
      const id = [sp.family, sp.kind, String(mod12(o.root)), sp.hands].join(':');
      for (const st of Object.values(o.items)) if (st && (st.itemId === id || st.itemId.startsWith(id + ':')) && minorOfId(st.itemId) === o.minor) t = Math.max(t, lastOf(st));
    }
    return t;
  };
  const c = cands.map((x, i) => ({ ...x, last: lastIn(x.lv), i })).sort((a, b) => a.last - b.last || a.t - b.t || a.i - b.i)[0];
  const sp = c.lv.specs.filter(mine)[0];
  return { kind: 'reharm', level: oneSpecLevel(c.lv, o.root, sp, c.lv.title), stepId: c.id, sub: 'reharm', lvl: c.t };
}

const PICK: Record<FreshKind, (o: FreshOpts) => FreshPick | null> = { reading: readingPick, playback: playbackPick, transpose: transposePick, reharm: reharmPick };

/** The open kinds in K now, each with its pick. */
export function freshOpen(o: FreshOpts): FreshPick[] {
  return FRESH_ORDER.map((k) => PICK[k](o)).filter((x): x is FreshPick => !!x);
}

/** The session's fresh item: the open kind played longest ago (any key), ties in FRESH_ORDER; null when none is open. */
export function freshPick(o: FreshOpts): FreshPick | null {
  const open = freshOpen(o);
  return open.map((p, i) => ({ p, i, t: freshLastAt(p.kind, o.items) })).sort((a, b) => a.t - b.t || a.i - b.i)[0]?.p ?? null;
}
