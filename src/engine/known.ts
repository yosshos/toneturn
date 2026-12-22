// SPEC-CONTENT-PREREQ v0.4 §A (owner 2026-12-21): the one "learned" engine. One predicate, `known(ref, learner)`, answers
// "may this learner use this content now?" for every content prerequisite: an improvisation rule card (the rule picker),
// a lick (the lick pool and the picker), a by-ear step's prerequisite (EAR_PREREQ), a Comping / Solo step's Harmony
// prerequisite (`needs`). Sources, in order, the first that holds names `by`:
//   1. placed   — the latest level test placed the content's sub-area at or above its level (everything at or below the
//                 placed level is known);
//   2. practice — (a) the sub-area's practice level is at or above it, or (b) the thing itself was played clean: a rule
//                 card met on a take, a lick with one clean take (or the quick check), a step with a clean take or its
//                 level closed, a scale acquired;
//   3. take     — a rule open on the stage by its level: never pre-checked, the take that uses it is the check;
//   4. own      — the learner's own licks (Encore's Send, Vocabulary's own, "my licks").
// Closed = a clear gap only: the content's level is above max(placed, practice) of its sub-area. A closed ref says the
// level it opens at and, for improvisation content, the scope of the level test that can open it. Pure; derived on read.

import { contentTier } from './contentTier';
import { STEP_SUB, type PianoSubId } from './subAreas';
import { conById, type ConId } from './drills/variationAxes';
import { keySet } from './practice/keySets';
import { itemPass } from './drills/ladder';
import { families } from './drills/plan';
import { keyLearner } from './drills/keyIndex';
import { lickById, type Lick, type LickBook } from './licks';
import type { ItemState } from './drills/types';
import type { Scope } from './levelTest/types';
import { knownLevel, levelKnownBy, type KnownLevels } from './knownLevels';
import { varyAcquired } from './drills/variation';
import { STAGES } from './improv/stageLadder';
import type { LhLearner } from './improv/lhRung';

export type ContentRef =
  /** A CONSTRAINTS row: sub-area 'lines', level c.from. `stage`: the take's stage level (a rule open on it is source 3). */
  | { kind: 'rule'; id: ConId; stage?: number }
  /** A library lick, a line lick (`ln-*`), an approach cell (`ap-1…3`) or an own lick: sub-area 'vocabulary'. */
  | { kind: 'lick'; id: string }
  /** A drill step: its STEP_SUB sub-area, level contentTier(id). */
  | { kind: 'step'; id: string; key?: number }
  /** EAR_PREREQ's '@scale' (sub-area 'scales'); `mode`: a mode of a parent scale (MODE_PARENT) — its parent decides. */
  | { kind: 'scale'; root: number; minor: boolean; mode?: ModeId };
export type KnownBy = 'placed' | 'practice' | 'take' | 'own';
export interface Known {
  known: boolean;
  by?: KnownBy;
  /** Closed only: the level of its sub-area at which it opens. */
  opensAt?: number;
  /** Closed only, improvisation content: the level test that can open it. */
  test?: Scope;
}

// ───────────────────────────── the instrument seam (owner standing rule 2026-12-21) ─────────────────────────────

/**
 * Everything `known` reads that depends on the instrument, behind one interface (no piano assumption in the predicate):
 * where a step sits (its sub-area and level), a step's own evidence, a scale acquired in a key, the key set of the scale
 * sub-area at a level. The rule itself (placed > practice > take > own; closed = a clear gap only) is shared. Piano is
 * the first profile; another instrument plugs in its own (GUITAR_PROFILE below: no sub-areas yet, so only evidence).
 */
export interface KnownProfile {
  inst: 'piano' | 'guitar' | 'bass';
  /** A drill step's sub-area and content level (null: the step has none on this instrument). */
  stepLevel: (stepId: string) => { sub: PianoSubId; level: number } | null;
  /** A step's own evidence (2b): a clean take in any key, or its level closed. */
  stepEvidence: (stepId: string, items: Record<string, ItemState>) => boolean;
  /** EAR_PREREQ's '@scale' evidence: the scale of this key acquired (2 clean working takes) or passed. */
  scaleAcquired: (root: number, minor: boolean, items: Record<string, ItemState>) => boolean;
  /** The scale sub-area's key set at a level (placement opens a scale only in its keys). Empty: no key sets. */
  scaleKeys: (level: number, minor: boolean) => number[];
}

/** The improvisation level test's scope (A.4: rules and licks; stage B builds its own probes on this scope). */
export const IMPROV_TEST: Scope = { kind: 'area', areas: ['improv'] };

const mod12 = (k: number) => ((k % 12) + 12) % 12;

// ───────────────────────────── the learner ─────────────────────────────

export interface KnownLearner {
  items: Record<string, ItemState>;
  /** The instrument seam (PIANO_PROFILE by default). */
  profile: KnownProfile;
  levels: KnownLevels | null;
  book?: LickBook;
  /** Rule ids met on a take (their `:con-<id>` item has a clean take). */
  rulesMet: ReadonlySet<string>;
  /** Is a lick played clean (any item of it, any key; a clean free-time take counts: the quick check is untimed). */
  lickClean: (id: string) => boolean;
}

const LEARNERS = new WeakMap<object, Map<unknown, KnownLearner>>();
/** The learner for an items snapshot (built once per snapshot, levels and book: like closedSteps). */
export function knownLearner(items: Record<string, ItemState>, levels: KnownLevels | null = null, book?: LickBook, profile: KnownProfile = PIANO_PROFILE): KnownLearner {
  let m = LEARNERS.get(items);
  if (!m) LEARNERS.set(items, (m = new Map()));
  const k = `${profile.inst}|${levels ? JSON.stringify(levels) : ''}|${book ? 'b' : ''}`;
  const hit = m.get(k);
  if (hit && hit.book === book) return hit;
  const rulesMet = new Set<string>();
  for (const st of Object.values(items)) {
    if (!st || !itemClean(st)) continue;
    for (const x of st.itemId.matchAll(/:con-([a-z0-9-]+?)(?=:con-|$)/g)) rulesMet.add(x[1]);
  }
  const l: KnownLearner = { items, profile, levels, ...(book ? { book } : {}), rulesMet, lickClean: cleanLicks(items) };
  m.set(k, l);
  return l;
}

// ───────────────────────────── evidence ─────────────────────────────

/** A clean take of an item: a clean timed take, or a clean free-time (rubato) take. */
export const itemClean = (st: ItemState): boolean => (st.cleanBpm ?? 0) > 0 || (st.rubato?.free ?? 0) > 0;

/** The k-keylick items of an approach cell (cell 2 = both enclosures). */
const KEYLICK = 'k-keylick';
export const cellItem = (n: number, itemId: string | undefined): boolean => !!itemId && (n === 2 ? itemId.startsWith(`${KEYLICK}:kl-2`) : itemId.startsWith(`${KEYLICK}:kl-${n}-`));
const CELL_IDS: Readonly<Record<string, number>> = { 'ap-1': 1, 'ap-2': 2, 'ap-3': 3 };
const cellOf = (id: string): number | null => CELL_IDS[id] ?? null;
/** The item ids of a line lick (its technique-family source item in every key); null for any other lick. */
export function lineItemIds(id: string): Set<string> | null {
  const line = id.startsWith('ln-') ? lickById(id)?.src : undefined;
  return line ? new Set(Array.from({ length: 12 }, (_, k) => line.item.replace('{k}', String(k)))) : null;
}

/**
 * "Some item of the lick has a clean take" for many licks at once (the clean items read once; drills perf 2026-12-04:
 * the pool asks it of every library and line lick). A lick item is `lick:<id>:…`; a line lick owns its source items;
 * an approach cell its k-keylick items. A take with no clean take never makes a lick known (SPEC-CONTENT-PREREQ A.3).
 */
export function cleanLicks(items: Record<string, ItemState>): (id: string) => boolean {
  const clean = Object.values(items).filter((s) => !!s && itemClean(s));
  const ids = new Set(clean.map((s) => s.itemId ?? ''));
  const lickIds = clean.map((s) => s.itemId ?? '').filter((x) => x.startsWith('lick:'));
  return (id) => {
    const cell = cellOf(id);
    if (cell) return clean.some((s) => cellItem(cell, s.itemId));
    const pre = `lick:${id}:`;
    if (lickIds.some((x) => x.startsWith(pre))) return true;
    const line = lineItemIds(id);
    return !!line && [...line].some((x) => ids.has(x));
  };
}

const STEP_KINDS = new Map<string, { fam: string; kinds: Set<string> } | null>();
const kindOfId = (itemId: string): string => itemId.split(':')[1] ?? '';
/** A step's family and the kinds its items carry, in an instrument's catalogue. */
function stepKinds(stepId: string, inst: KnownProfile['inst']): { fam: string; kinds: Set<string> } | null {
  const key = `${inst}|${stepId}`;
  if (STEP_KINDS.has(key)) return STEP_KINDS.get(key)!;
  const fam = stepId.replace(/-\d+$/, '');
  const lv = families(inst).find((f) => f.id === fam)?.levels.find((l) => l.id === stepId);
  const out = lv ? { fam, kinds: new Set(lv.specs.map((s) => s.kind as string)) } : null;
  STEP_KINDS.set(key, out);
  return out;
}
/** The items of a step (any key, any hand split): its family and one of its kinds. */
export const stepItems = (stepId: string, items: Record<string, ItemState>, inst: KnownProfile['inst'] = 'piano'): ItemState[] => {
  const k = stepKinds(stepId, inst);
  return k ? Object.values(items).filter((st) => !!st && st.family === k.fam && k.kinds.has(kindOfId(st.itemId))) : [];
};
/** A by-ear item played back clean (its fresh / known channels count). */
export const playedClean = (st: ItemState): boolean => st.cleanBpm > 0 || (st.channels?.['ear-fresh']?.clean ?? 0) > 0 || (st.channels?.['ear-known']?.clean ?? 0) > 0;
const EAR_FAMS = new Set(['k-ear', 'k-phrase']);

/** A step's own evidence on an instrument's catalogue (2b): a clean take in any key (a by-ear step: played back clean),
 *  or its level closed. With a key, the Q9 per-key read of the 'needs' edges is the graph's (offer/graph.ts). */
function catalogueEvidence(inst: KnownProfile['inst'], id: string, items: Record<string, ItemState>): boolean {
  if (EAR_FAMS.has(id.replace(/-\d+$/, ''))) return stepItems(id, items).some(playedClean);
  // the graph learner's own rule (the 'needs' edges and the key session's unlock steps read the same adapter): a clean
  // take of one of the level's items, or the level closed
  const learner = keyLearner(families(inst), inst, items);
  return !!learner.cleanTake?.(`tech:${id}`) || !!learner.levelDone?.(`tech:${id}`);
}

/** Passed at its target (the frozen rule, read only). */
const passed = (st: ItemState): boolean => !!st.targetBpm && st.targetBpm > 0 && itemPass(st, st.goalBpm || st.targetBpm, st.targetBpm).target;
const minorOfId = (itemId: string): boolean => itemId.split(':').slice(4).includes('m');
/** A scale of a scale family acquired in a key (2 clean working takes, rateEvents' `acq`) or passed. */
function familyScaleAcquired(family: string, root: number, minor: boolean, items: Record<string, ItemState>): boolean {
  return Object.values(items).some((st) => !!st && st.family === family && mod12(st.key) === mod12(root) && minorOfId(st.itemId) === minor && (!!st.acq || passed(st)));
}

/** The piano: STEP_SUB sub-areas and content tiers, the 'scales' family, the scale sub-area's key sets. */
export const PIANO_PROFILE: KnownProfile = {
  inst: 'piano',
  stepLevel: (id) => {
    const sub = STEP_SUB[id];
    const t = sub ? contentTier(id) : null;
    return sub && t !== null ? { sub, level: t } : null;
  },
  stepEvidence: (id, items) => catalogueEvidence('piano', id, items),
  scaleAcquired: (root, minor, items) => familyScaleAcquired('scales', root, minor, items),
  scaleKeys: (level, minor) => keySet('scales', level, minor ? 'minor' : 'major'),
};
/** The guitar (MIDI guitar or mic): no sub-areas or key sets yet (SPEC-CONTENT-PREREQ §2: they land as data), so only its
 *  own evidence counts — a clean take of a step of its catalogue, the 'g-scales' family acquired. Licks are shared. */
export const GUITAR_PROFILE: KnownProfile = {
  inst: 'guitar',
  stepLevel: () => null,
  stepEvidence: (id, items) => catalogueEvidence('guitar', id, items),
  scaleAcquired: (root, minor, items) => familyScaleAcquired('g-scales', root, minor, items),
  scaleKeys: () => [],
};

// ───────────────────────────── modes: the parent scale decides (owner 2026-12-21, Q-M1) ─────────────────────────────

/** The modes a reading or by-ear call may name, each with its parent scale and its degree in the parent (semitones). */
export const MODE_PARENT = {
  dorian: { parent: 'major', at: 2 },
  phrygian: { parent: 'major', at: 4 },
  lydian: { parent: 'major', at: 5 },
  mixolydian: { parent: 'major', at: 7 },
  aeolian: { parent: 'major', at: 9 },
  locrian: { parent: 'major', at: 11 },
  'melodic-minor': { parent: 'melodic', at: 0 },
  'dorian-b2': { parent: 'melodic', at: 2 },
  'lydian-augmented': { parent: 'melodic', at: 3 },
  'lydian-dominant': { parent: 'melodic', at: 5 },
  'mixolydian-b6': { parent: 'melodic', at: 7 },
  'locrian-nat2': { parent: 'melodic', at: 9 },
  altered: { parent: 'melodic', at: 11 },
  'harmonic-minor': { parent: 'harmonic', at: 0 },
  'locrian-nat6': { parent: 'harmonic', at: 2 },
  'ionian-sharp5': { parent: 'harmonic', at: 3 },
  'dorian-sharp4': { parent: 'harmonic', at: 5 },
  'phrygian-dominant': { parent: 'harmonic', at: 7 },
  'lydian-sharp2': { parent: 'harmonic', at: 8 },
  'altered-bb7': { parent: 'harmonic', at: 11 },
} as const satisfies Record<string, { parent: 'major' | 'melodic' | 'harmonic'; at: number }>;
export type ModeId = keyof typeof MODE_PARENT;
/**
 * The parent scale of a mode on a root, as the scale prerequisite reads it (root, minor): D Dorian → C major; G Phrygian
 * dominant → C (harmonic) minor; A Locrian ♮2 → C (melodic) minor. For reading and by ear only (Q-M1): a known parent makes
 * its modes known there; technique keeps its own mode steps. The '@scale' read does not tell minor forms apart (a minor
 * scale item of either form counts), so a melodic- or harmonic-minor parent reads as the minor key.
 */
export function parentScaleOf(mode: ModeId, root: number): { root: number; minor: boolean } {
  const m = MODE_PARENT[mode];
  return { root: mod12(root - m.at), minor: m.parent !== 'major' };
}

// ───────────────────────────── levels of content ─────────────────────────────

/**
 * A lick book level → the vocabulary level that first uses it (SPEC-CONTENT-PREREQ §5: data, a content agent fills it from
 * the vocabulary stages, each row with its stage as the reason; a sweep pins it). Empty until then: placement opens no
 * library lick, and a library lick opens by a clean take or the quick check (A.3).
 */
export const LICK_LEVEL_TIER: Readonly<Partial<Record<1 | 2 | 3 | 4 | 5, { tier: number; why: string }>>> = {};
/** A lick's vocabulary level: its k-keylick step's content tier (an approach cell), else LICK_LEVEL_TIER of its book level;
 *  null when neither is known (own licks have none: always known). */
export function lickTierOf(id: string): number | null {
  const cell = cellOf(id);
  if (cell) return contentTier(`k-keylick-${cell}`);
  const l = lickById(id);
  if (!l || l.own) return null;
  return LICK_LEVEL_TIER[l.level as 1 | 2 | 3 | 4 | 5]?.tier ?? null;
}

/** The level a ref opens at and its sub-area (null: no level, e.g. an own lick or an unknown step). */
function levelOfRef(ref: ContentRef, profile: KnownProfile): { sub: PianoSubId; level: number } | null {
  switch (ref.kind) {
    case 'rule':
      return { sub: 'lines', level: conById(ref.id).from };
    case 'lick': {
      const t = lickTierOf(ref.id);
      return t === null ? null : { sub: 'vocabulary', level: t };
    }
    case 'step':
      return profile.stepLevel(ref.id);
    case 'scale':
      return null;
  }
}

// ───────────────────────────── the predicate ─────────────────────────────

const isOwnLick = (id: string, l: KnownLearner): boolean => !!l.book && ((l.book.own ?? []).some((x) => x.id === id) || (l.book.mine ?? []).includes(id));

export function known(ref: ContentRef, l: KnownLearner): Known {
  if (ref.kind === 'scale') {
    const p = ref.mode ? parentScaleOf(ref.mode, ref.root) : { root: ref.root, minor: ref.minor };
    // 1. placed: the scales sub-area placed at L with this key (the call's own key) in its key set at L
    const L = l.levels?.placed.scales;
    if (L !== undefined && l.profile.scaleKeys(L, p.minor).includes(mod12(p.root))) return { known: true, by: 'placed' };
    const Q = l.levels?.practice.scales;
    if (Q !== undefined && l.profile.scaleKeys(Q, p.minor).includes(mod12(p.root))) return { known: true, by: 'practice' };
    return l.profile.scaleAcquired(p.root, p.minor, l.items) ? { known: true, by: 'practice' } : { known: false };
  }
  if (ref.kind === 'lick' && isOwnLick(ref.id, l)) return { known: true, by: 'own' };
  // (the level lookup is lazy: without known levels only the closed line needs it, and a lick's tier costs a catalogue read)
  let lv: ReturnType<typeof levelOfRef> | undefined;
  const lvOf = () => (lv === undefined ? (lv = levelOfRef(ref, l.profile)) : lv);
  if (l.levels && lvOf()) {
    const by = levelKnownBy(l.levels, lv!.sub, lv!.level);
    if (by) return { known: true, by };
  }
  // 2(b): the thing itself played clean
  if (ref.kind === 'rule' && l.rulesMet.has(ref.id)) return { known: true, by: 'practice' };
  if (ref.kind === 'lick' && l.lickClean(ref.id)) return { known: true, by: 'practice' };
  if (ref.kind === 'step' && l.profile.stepEvidence(ref.id, l.items)) return { known: true, by: 'practice' };
  // 3. take: a rule open on the stage by its level is never pre-checked
  if (ref.kind === 'rule' && ref.stage !== undefined && conById(ref.id).from <= ref.stage) return { known: true, by: 'take' };
  if (!lvOf() || !lv) return { known: false };
  const improv = lv.sub === 'lines' || lv.sub === 'vocabulary';
  return { known: false, opensAt: lv.level, ...(improv ? { test: IMPROV_TEST } : {}) };
}

/**
 * SPEC-LH-COMP-AXIS v0.2 §3.1 steps 1–3: the comping ladder's reader of a learner (lhRung.ts LhLearner) — a sub-area's
 * level is its known level (the latest level test's placement or its own practice level, the larger), a teaching step is
 * learned by this one predicate. Null levels (none yet) leave Q1 to lhRungFor (the stage's level stands in).
 */
export function lhLearnerOf(l: KnownLearner): LhLearner {
  return { level: (sub) => knownLevel(l.levels, sub as PianoSubId), known: (id) => known({ kind: 'step', id }, l).known };
}

/** The known level of improvisation · lines (the rule picker's `from` test reads max(stage level, this)). */
export const knownLinesLevel = (l: KnownLearner): number | null => knownLevel(l.levels, 'lines');
/** The known level of improvisation · vocabulary (the lick list's "up to level N"). */
export const knownVocabLevel = (l: KnownLearner): number | null => knownLevel(l.levels, 'vocabulary');

// ───────────────────────────── acquired: sessions, not days ─────────────────────────────

/**
 * SPEC-CONTENT-PREREQ A.2: an improvisation stage's texture rules open once the plain stage is acquired — by sessions
 * (variation.ts `varyAcquired` on the plain stage item's own state), or by the stage's level being at or below the known level of
 * its sub-area (placement or practice). Improvisation stages only: the coach's other variations keep the session rule.
 */
export function acquiredOf(st: ItemState | undefined, sessionClean: number, now: number, l: KnownLearner | null, stage?: { sub: PianoSubId; level: number }): boolean {
  if (varyAcquired(st, sessionClean, now)) return true;
  return !!stage && !!l && levelKnownBy(l.levels, stage.sub, stage.level) !== null;
}
/** The sub-area of an improvisation stage by its code (stageLadder STAGES: lines, or vocabulary "v2"…). */
export const stageSubOf = (code: string): PianoSubId => STAGES.find((s) => s.code === code)?.sub ?? 'lines';
/** `acquiredOf` for a stage take: the plain stage item's own state, its stage goal's sub-area and level. */
export function stageAcquired(items: Record<string, ItemState>, plainItemId: string, g: { code: string; level: number } | undefined, l: KnownLearner | null, now: number): boolean {
  return acquiredOf(items[plainItemId], 0, now, l, g ? { sub: stageSubOf(g.code), level: g.level } : undefined);
}

// ───────────────────────────── the lick choices (A.3) ─────────────────────────────

export type LickState = 'mine' | 'practised' | 'available' | 'learn';
export interface LickChoice {
  lick: Lick;
  state: LickState;
}
/**
 * The licks "A lick every N bars" can name, in the picker's order: the learner's own first ("Mine"), then library licks
 * played clean ("Practised"), library licks opened by the level test ("From your level test"), then library licks at or
 * below the known vocabulary level not yet played clean ("Learn this lick"). `upTo`: the level the library part shows up
 * to — the known vocabulary level; an approach cell is never a choice (it is found in every line). `interimTier`: the
 * level a library lick is listed at while LICK_LEVEL_TIER is empty (the app's interim lick level, keyIndex block G):
 * listing only, never access.
 */
export function lickChoices(pool: readonly Lick[], library: readonly Lick[], l: KnownLearner, upTo: number | null): LickChoice[] {
  const out: LickChoice[] = [];
  const seen = new Set<string>();
  for (const x of pool) {
    if (x.cell || seen.has(x.id)) continue;
    seen.add(x.id);
    const k = known({ kind: 'lick', id: x.id }, l);
    out.push({ lick: x, state: k.by === 'own' ? 'mine' : k.by === 'practice' && l.lickClean(x.id) ? 'practised' : 'available' });
  }
  if (upTo !== null)
    for (const x of library) {
      if (x.cell || x.own || seen.has(x.id)) continue;
      const t = lickTierOf(x.id) ?? x.level;
      if (t > upTo) continue;
      seen.add(x.id);
      out.push({ lick: x, state: 'learn' });
    }
  const rank: Record<LickState, number> = { mine: 0, practised: 1, available: 2, learn: 3 };
  return out.map((c, i) => ({ c, i })).sort((a, b) => rank[a.c.state] - rank[b.c.state] || a.i - b.i).map((x) => x.c);
}

/** A11 quick check: the most takes one learn may use (one retry for a slip; access only, never credit). */
export const QUICK_CHECK_TAKES = 2;
