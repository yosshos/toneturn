// The key-set line under a key-based sub-area heading in By topic (SPEC-PRACTICE-BY-SUBAREA v2 §2.1, §4.5: "Level 4
// keys: 7 of 10"). The hook only: the key sets and the per-key states are chunk B7a (src/engine/practice/keyState.ts,
// `keySet` / `keyState`). Until they exist this returns null and the heading shows no line: never a placeholder.
// B7a fills this one function; TopicTree.tsx renders whatever it returns.

import type { ItemState } from '../engine/drills/types';

export interface SubKeyLineIn {
  /** The sub-area id (subAreas.ts). */
  sub: string;
  /** The learner's level in it (null = none yet). */
  level: number | null;
  items: Record<string, ItemState>;
  lang: 'en' | 'he';
}

/** The line, already in the UI language (Latin key names inside FSI/PDI isolates for BidiText); null = no line. */
export function subKeyLine(_in: SubKeyLineIn): string | null {
  return null;
}
