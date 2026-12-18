// The one lesson resolver (SPEC-LESSONS-PASS §2.1, owner 2026-12-18): item → the concepts it teaches (teaches.ts) →
// the concept's lesson (CONCEPT_LESSON, theoryConcepts.ts). The gate, LessonLink, the Path step sheet, the refresher and
// search all ask lessonFor; nothing else resolves lessons (tests/lessonCoverageSweep.test.ts C3 checks that the retired
// UNIT_LESSON / DRILL_CONCEPT / family-fallback / VOCAL_FAMILY_UNIT maps stay gone).
//
// Item keys: "tech:<level>", "vocal:<level>", "topic:<topic>", "topic:<topic>:<level>", "game:<id>", "perform:<tab>", a
// hand-made path lesson id. Carry-forward: a technique or vocal level that teaches.ts does not list inherits the previous
// level of its family; a listed [] means "no lesson yet" (the C1 / C2 allow-lists). A topic level not listed teaches its
// topic's concepts. Lives in the mini-lessons chunk (miniStore.ts loads it with the lessons).
import { MINI_LESSONS } from './minilessons';
import type { MiniLesson } from './miniTypes';
import { CONCEPT_LESSON, type ConceptDef } from './theoryConcepts';
import { TEACHES } from './teaches';
import { families } from '../engine/drills/plan';
import { HUB_INSTRUMENTS } from '../engine/registry/owner';
import { VOICE_FAMILIES } from '../engine/voiceFamilies';

export interface LessonRef {
  concept: string;
  def: ConceptDef;
  lesson: MiniLesson;
}

let carried: Map<string, readonly string[]> | null = null;
/** "tech:<level>" / "vocal:<level>" → its effective concepts, by carry-forward along each family. */
function carryIndex(): Map<string, readonly string[]> {
  if (carried) return carried;
  const m = new Map<string, readonly string[]>();
  const walk = (keys: string[]) => {
    let prev: readonly string[] = [];
    for (const k of keys) {
      const own = TEACHES[k];
      prev = own ?? prev;
      m.set(k, prev);
    }
  };
  const seen = new Set<string>();
  for (const inst of HUB_INSTRUMENTS)
    for (const f of families(inst)) {
      if (seen.has(f.id)) continue;
      seen.add(f.id);
      walk(f.levels.map((l) => `tech:${l.id}`));
    }
  for (const f of VOICE_FAMILIES) walk(f.refs.map((r) => `vocal:${r}`));
  carried = m;
  return m;
}

/** The concepts an item teaches (its own `teaches`, else carried forward / its topic's). */
export function teachesOf(item: string): readonly string[] {
  const own = TEACHES[item];
  if (own) return own;
  if (item.startsWith('tech:') || item.startsWith('vocal:')) return carryIndex().get(item) ?? [];
  const lv = /^topic:([^:]+):\d+$/.exec(item);
  if (lv) return TEACHES[`topic:${lv[1]}`] ?? [];
  return [];
}

/** A concept → its lesson (null when the lesson is not shown, e.g. hidden until verified). */
export function conceptLesson(concept: string): LessonRef | null {
  const def = CONCEPT_LESSON[concept];
  const lesson = def ? MINI_LESSONS[def.lesson] : undefined;
  return def && lesson ? { concept, def, lesson } : null;
}

/** The lesson of an item: its first concept whose lesson is unseen, else its first concept with a lesson. */
export function lessonFor(item: string, seen?: (lessonId: string) => boolean): LessonRef | null {
  const refs = teachesOf(item).map(conceptLesson).filter((r): r is LessonRef => !!r);
  return (seen && refs.find((r) => !seen(r.lesson.id))) || refs[0] || null;
}

/** The concepts a lesson covers (SPEC-LESSONS-PASS §2.1 `covers`, derived from the concept table: one source). */
export function coversOf(lessonId: string): string[] {
  return Object.entries(CONCEPT_LESSON)
    .filter(([, d]) => d.lesson === lessonId)
    .map(([c]) => c);
}
