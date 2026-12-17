// SPEC-LH-FOUNDATIONS v0.2 §14.2 / §14.5: the prerequisites of a step and its "Needs: …" line on the brief. One table,
// generated (needs.gen.ts, LF8 keeps it current), never typed per step; NEEDS_EXTRA holds only what the readers cannot see
// (a named comp rhythm whose onsets equal another's), each entry with its reason. The line only names what is not yet
// clean (no count, never a discouraging zero).
// Owner decision 2026-12-18 (§7, §14.2): a Comping or Solo step whose Harmony prerequisite is not passed is CLOSED on every
// browse surface (`closedBy`; one tap opens the Harmony step), and the sessions read the same edges as musical edges of
// the one gate (offer/needsEdges.ts). A clean take of the Harmony step opens it at once. The closed look
// (docs/mock-closed-step.html): the Drills step list, the level bar's gap line (skill map, Drills tab) and the path read
// `closedSteps` (one learner read per items snapshot) and `opensWith`; none checks on its own.

import { NEEDS } from './needs.gen';
import { families } from './drills/plan';
import { contentTier } from './contentTier';
import { SUB_AREAS, STEP_SUB } from './subAreas';
import { itemIdOf, type LevelDef } from './drills/generate';
import { isoTokens } from './drills/isoLatin';
import { edgeMet, edgesInto } from './offer/graph';
import { harmonyNeedsOf } from './offer/needsEdges';
import { keyLearner } from './drills/keyIndex';
import type { ItemState } from './drills/types';
import type { VType } from './voicing';

type T2 = { en: string; he: string };

/** What the readers cannot see: step → its extra prerequisites, each with a reason. Starts empty (§14.2). */
export const NEEDS_EXTRA: Readonly<Record<string, readonly { feature: string; step: string; why: string }[]>> = {};

/** The steps a step needs, first-taught first, each once (the generated table, then the declared extras). */
export function needsOf(stepId: string): string[] {
  const out: string[] = [];
  for (const x of [...(NEEDS[stepId] ?? []), ...(NEEDS_EXTRA[stepId] ?? [])]) if (x.step !== stepId && !out.includes(x.step)) out.push(x.step);
  // the earliest on the path first (level, then the order in the table)
  return out.map((s, i) => ({ s, i, t: contentTier(s) ?? 9 })).sort((a, b) => a.t - b.t || a.i - b.i).map((x) => x.s);
}

let BY_ID: Map<string, LevelDef> | null = null;
const levelOf = (id: string): LevelDef | undefined => (BY_ID ??= new Map(families('piano').flatMap((f) => f.levels.map((l) => [l.id, l] as const)))).get(id);
/** A step's short name: its title up to the first colon ("Two-note shells in the left hand"). */
const shortName = (t: T2): T2 => {
  const he = t.he.split(':')[0].trim();
  // every Latin / number token in its own isolate (an older step's title may hold a bare "ii–V–I")
  const iso = (x: string) => isoTokens(x).replace(/(^|[^\u2066-\u2068A-Za-z0-9♭♯])([A-Za-z0-9♭♯][A-Za-z0-9♭♯–\-/+°ø]*)(?![^\u2066-\u2068]*\u2069)/g, (_m, a: string, b: string) => `${a}\u2068${b}\u2069`);
  return { en: t.en.split(':')[0].trim(), he: iso(he) };
};

/** One named step: "Two-note shells (Building chords · Level 1)" / "שלדים בשני צלילים (בניית אקורדים · רמה 1)". */
export function needName(stepId: string): T2 | null {
  const l = levelOf(stepId);
  if (!l) return null;
  const n = shortName(l.title);
  const sub = SUB_AREAS.find((s) => s.id === STEP_SUB[stepId])?.name;
  // no discouraging zero: a first-level step is named by its area alone, never "Level 0"
  const t0 = contentTier(stepId);
  const tier = t0 !== null && t0 > 0 ? t0 : null;
  const enAt = [sub?.en, tier !== null ? `Level ${tier}` : null].filter(Boolean).join(' · ');
  // the level number in its own isolate (a number inside Hebrew text)
  const heAt = [sub?.he, tier !== null ? `רמה ⁨${tier}⁩` : null].filter(Boolean).join(' · ');
  return { en: enAt ? `${n.en} (${enAt})` : n.en, he: heAt ? `${n.he} (${heAt})` : n.he };
}

/**
 * The brief's line (§14.5): the needed steps that are not yet clean, at most two names, then "and N more". Null when
 * every needed step is clean (or none is needed).
 */
export function needsLine(stepId: string, clean: (stepId: string) => boolean): T2 | null {
  const open = needsOf(stepId).filter((s) => !clean(s)).map(needName).filter((x): x is T2 => !!x);
  if (!open.length) return null;
  const shown = open.slice(0, 2);
  const more = open.length - shown.length;
  return {
    en: `Needs: ${shown.map((x) => x.en).join(', ')}${more ? ` and ${more} more` : ''}`,
    he: `צריך: ${shown.map((x) => x.he).join(', ')}${more ? ` ועוד ⁨${more}⁩` : ''}`,
  };
}

let BY_ITEM: Map<string, string> | null = null;
/** The parts of an item's identity a generator never changes (a drill's spec may gain its swing flag or its hands). */
const coreOf = (sp: { family: string; kind: string; option?: number; part?: string; rung?: number; rungOp?: number; stage?: string }) =>
  [sp.family, sp.kind, sp.option ?? 0, sp.part ?? '', sp.rung ?? '', sp.rungOp ?? '', sp.stage ?? ''].join('|');
/** The step an item belongs to (its keyless id, else its family, kind, option and part; the first step that serves it). */
export function stepOfItem(spec: import('./drills/types').DrillSpec): string | undefined {
  if (!BY_ITEM) {
    BY_ITEM = new Map();
    for (const f of families('piano')) for (const l of f.levels) for (const sp of l.specs) {
      for (const k of [itemIdOf({ ...sp, key: 0 } as import('./drills/types').DrillSpec), coreOf(sp)]) if (!BY_ITEM.has(k)) BY_ITEM.set(k, l.id);
    }
  }
  return BY_ITEM.get(itemIdOf({ ...spec, key: 0 })) ?? BY_ITEM.get(coreOf(spec));
}
/** A step's level definition (for the clean check). */
export const needLevel = (id: string): LevelDef | undefined => levelOf(id);

/** The voicing classes the NEEDS features name (SPEC-VOICING-ENGINE §5 + LH-FOUNDATIONS §6.2, A / B forms merged);
 *  LF8 (tests/lhFoundations.test.ts) reads the same map. */
export const VOICING_CLASS: Partial<Record<VType, string>> = {
  'shell-137': 'shell', 'shell-173': 'shell', 'shell-13': 'shell2', 'shell-17': 'shell2', 'rootless-A': 'rootless', 'rootless-B': 'rootless', 'two-hand-A': 'two-hand', 'two-hand-B': 'two-hand',
  tenth: 'tenth', drop2: 'drop2', drop3: 'drop3', quartal: 'quartal', 'so-what': 'quartal', 'six-nine': 'six-nine', 'filled-octave': 'filled-octave', locked: 'locked', ust: 'ust',
};
let FEATURE_STEP: Map<string, string> | null = null;
/**
 * The Harmony step for a step or a voicing type, through the one NEEDS table: a step id → its first Harmony prerequisite
 * (first taught first); a voicing type ('shell-13', 'rootless-A') or class ('shell2', 'voicing:drop2') → the Harmony step
 * that first teaches it. Undefined when the table names none. (A take of LH-with-notes credits that step to Harmony.)
 */
export function harmonyStepFor(x: string): string | undefined {
  if (NEEDS[x] || levelOf(x)) {
    const hs = harmonyNeedsOf(x);
    return needsOf(x).find((s) => hs.includes(s));
  }
  if (!FEATURE_STEP) {
    FEATURE_STEP = new Map();
    // the teacher of a feature is the same for every step that uses it (LF8: the earliest Harmony step); keep the earliest
    for (const rows of Object.values(NEEDS))
      for (const r of rows) {
        if (r.feature.startsWith('pattern:')) continue;
        const cur = FEATURE_STEP.get(r.feature);
        if (!cur || (contentTier(r.step) ?? 9) < (contentTier(cur) ?? 9)) FEATURE_STEP.set(r.feature, r.step);
      }
  }
  const cls = VOICING_CLASS[x as VType] ?? x.replace(/^voicing:/, '');
  return FEATURE_STEP.get(x.includes(':') ? x : `voicing:${cls}`);
}

/** Is a needed step passed: its level closed, or any clean take of it in any key (the one rule the gate's 'needs' edges,
 *  closedBy and the brief's Needs line share). */
export function needPassed(stepId: string, items: Record<string, ItemState>): boolean {
  const learner = keyLearner(families('piano'), 'piano', items);
  const node = `tech:${stepId}`;
  return !!learner.cleanTake?.(node) || !!learner.levelDone?.(node);
}

export interface ClosedBy {
  /** The Harmony step one tap opens (the first not passed, first taught first). */
  open: string;
  /** Every Harmony prerequisite not yet passed, first taught first. */
  all: string[];
  /** The one line under the closed step: the Harmony step the tap opens ("Needs: Shells on ii–V–I" / "צריך קודם: …"). */
  line: T2;
}

/** A closed step's line: the step the tap opens, by its short name (docs/mock-closed-step.html). */
function closedLine(open: string): T2 {
  const l = levelOf(open);
  const n = l ? shortName(l.title) : { en: 'a Harmony step', he: 'שלב בהרמוניה' };
  return { en: `Needs: ${n.en}`, he: `צריך קודם: ${n.he}` };
}
/** A step's short name ("Charleston on shells"), Hebrew Latin runs isolated; null for an unknown id. */
export function stepShortName(stepId: string): T2 | null {
  const l = levelOf(stepId);
  return l ? shortName(l.title) : null;
}

type Learner = ReturnType<typeof keyLearner>;
function closedWith(stepId: string, learner: Learner): ClosedBy | null {
  const edges = edgesInto(`tech:${stepId}`).filter((e) => e.source === 'needs');
  if (!edges.length) return null;
  const unmet = edges.filter((e) => !edgeMet(e, learner)).map((e) => e.from[0].node.replace(/^tech:/, ''));
  if (!unmet.length) return null;
  const all = needsOf(stepId).filter((s) => unmet.includes(s));
  const open = all[0] ?? unmet[0];
  return { open, all: all.length ? all : unmet, line: closedLine(open) };
}

let CLOSED: { items: Record<string, ItemState>; m: ReadonlyMap<string, ClosedBy> } | null = null;
/** Every closed step for these items (one learner read per items snapshot; the surfaces read this, never a check of
 *  their own). */
export function closedSteps(items: Record<string, ItemState>): ReadonlyMap<string, ClosedBy> {
  if (CLOSED && CLOSED.items === items) return CLOSED.m;
  const learner = keyLearner(families('piano'), 'piano', items);
  const m = new Map<string, ClosedBy>();
  for (const id of Object.keys(NEEDS)) {
    const c = closedWith(id, learner);
    if (c) m.set(id, c);
  }
  CLOSED = { items, m };
  return m;
}

/** The steps one clean take of a Harmony step opens (closed only by it), in catalogue order. */
export function opensWith(harmonyStep: string, items: Record<string, ItemState>): string[] {
  return [...closedSteps(items)].filter(([, c]) => c.all.length === 1 && c.all[0] === harmonyStep).map(([id]) => id);
}

/** A short list of step names: at most two, then "and N more" / "ועוד N" (no isolate over the list: each name keeps
 *  its own Latin isolates). */
export function stepNames(ids: readonly string[]): T2 | null {
  const ns = ids.map(stepShortName).filter((x): x is T2 => !!x);
  if (!ns.length) return null;
  const shown = ns.slice(0, 2);
  const more = ns.length - shown.length;
  return { en: `${shown.map((x) => x.en).join(', ')}${more ? ` and ${more} more` : ''}`, he: `${shown.map((x) => x.he).join(', ')}${more ? ` ועוד ⁨${more}⁩` : ''}` };
}
/**
 * Is a Comping or Solo step closed by a Harmony prerequisite (§7, owner 2026-12-18)? Read through the one gate's edges
 * ('needs', offer/graph.ts) and the shared learner (keyLearner): an edge is met by a clean take of the Harmony step or
 * by its level closing. Null = open. Every browse surface (Drills library, skill map, path) reads this, never a check of
 * its own (they read closedSteps, the same rule over every step).
 */
export function closedBy(stepId: string, items: Record<string, ItemState>): ClosedBy | null {
  if (CLOSED && CLOSED.items === items) return CLOSED.m.get(stepId) ?? null;
  if (!edgesInto(`tech:${stepId}`).some((e) => e.source === 'needs')) return null;
  return closedWith(stepId, keyLearner(families('piano'), 'piano', items));
}
