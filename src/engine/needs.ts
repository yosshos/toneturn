// SPEC-LH-FOUNDATIONS v0.2 §14.2 / §14.5: the prerequisites of a step and its "Needs: …" line on the brief. One table,
// generated (needs.gen.ts, LF8 keeps it current), never typed per step; NEEDS_EXTRA holds only what the readers cannot see
// (a named comp rhythm whose onsets equal another's), each entry with its reason. Prerequisites are offers, never locks:
// the line only names what is not yet clean (no count, never a discouraging zero).

import { NEEDS } from './needs.gen';
import { families } from './drills/plan';
import { contentTier } from './contentTier';
import { SUB_AREAS, STEP_SUB } from './subAreas';
import { itemIdOf, type LevelDef } from './drills/generate';
import { isoTokens } from './drills/isoLatin';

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
  const tier = contentTier(stepId);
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
/** The step an item belongs to (its keyless id; the first step that serves it). */
export function stepOfItem(spec: import('./drills/types').DrillSpec): string | undefined {
  if (!BY_ITEM) {
    BY_ITEM = new Map();
    for (const f of families('piano')) for (const l of f.levels) for (const sp of l.specs) {
      const k = itemIdOf({ ...sp, key: 0 } as import('./drills/types').DrillSpec);
      if (!BY_ITEM.has(k)) BY_ITEM.set(k, l.id);
    }
  }
  return BY_ITEM.get(itemIdOf({ ...spec, key: 0 }));
}
/** A step's level definition (for the clean check). */
export const needLevel = (id: string): LevelDef | undefined => levelOf(id);
