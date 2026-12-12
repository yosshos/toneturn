// "What's left for the next level", named exactly (owner 2026-12-12, chunk B7a; SPEC-PRACTICE-BY-SUBAREA §4.5): every
// missing key of a key-based sub-area as one gap item — the sub-area, the level, the keys and their form — with the
// drill step to open for it. One pure helper for every screen (Overview, the Skill map, By topic's sub-area heading in
// B2): the screens render `gapsLine`, they never compute gaps.
//
// Order is stable, closest gap first: fewest keys left, then the lowest level, then the sub-area order (SPEC §6.1).
// A screen shows at most GAPS_SHOWN items and "+n more".

import { SUB_AREA, SUB_AREAS, type PianoSubId } from '../subAreas';
import { keyId, keyLabel, type KeyRef } from './keySets';
import { contentAt } from './keyState';
import type { KeysLeft } from './keyState';

/** What a tap opens: the drill step (a level id) in that key and mode. */
export interface GapTarget {
  levelId: string;
  /** The exercise the gap's level counts (the step, or its rung at that level). */
  exerciseId: string;
  key: number;
  minor: boolean;
}

export interface KeyGap {
  /** The area row it belongs to. */
  area: string;
  sub: PianoSubId;
  /** The level the keys are needed for. */
  level: number;
  /** The missing keys, in the set's order (one form per gap item: majors and minors are separate items). */
  keys: KeyRef[];
  minor: boolean;
  /** The step to open for the first missing key; null when no step offers it (never expected: the keys come from the
   *  level's own content). */
  target: GapTarget | null;
}

export const GAPS_SHOWN = 3;

const SUB_ORDER = new Map(SUB_AREAS.map((s, i) => [s.id, i]));

/** The step of a sub-area's level-L content that offers this key in this form (the lowest in STEP_SUB order). */
export function gapTarget(sub: PianoSubId, level: number, key: KeyRef): GapTarget | null {
  const s = contentAt(sub, level).find((x) => x.forms.includes(key.minor ? 'minor' : 'major') && x.keys.includes(key.pc));
  return s ? { levelId: s.id, exerciseId: s.ex ?? s.id, key: key.pc, minor: key.minor } : null;
}

/** The gap items of area rows (each row's `keys.left`, practice/keyState `keysLeft`), closest first. */
export function keyGaps(rows: readonly { area: string; keys?: { left: KeysLeft } }[]): KeyGap[] {
  const out: KeyGap[] = [];
  for (const r of rows) {
    const left = r.keys?.left;
    if (!left) continue;
    for (const s of left.subs)
      for (const minor of [false, true]) {
        const keys = s.left.filter((k) => k.minor === minor);
        if (keys.length) out.push({ area: r.area, sub: s.sub, level: left.level, keys, minor, target: gapTarget(s.sub, left.level, keys[0]) });
      }
  }
  // stable: closest gap first
  return out.sort((a, b) => a.keys.length - b.keys.length || a.level - b.level || (SUB_ORDER.get(a.sub) ?? 99) - (SUB_ORDER.get(b.sub) ?? 99) || Number(a.minor) - Number(b.minor) || keyId(a.keys[0]).localeCompare(keyId(b.keys[0])));
}

/** At most this many key names in one item ("in G, D, A, E +2"). */
const KEYS_IN_ITEM = 4;

/** One item's words: "Arpeggios in G and D" / "ארפג׳יו ב־G וב־D" (the sub-area name in the UI language; key names Latin,
 *  for the caller to isolate). Returns the parts so a screen can wrap the key names in <bdi>. */
export function gapWords(g: KeyGap, lang: 'en' | 'he'): { sub: string; keys: string[]; more: number; join: 'en' | 'he' } {
  const names = g.keys.map(keyLabel);
  return { sub: SUB_AREA[g.sub].name[lang], keys: names.slice(0, KEYS_IN_ITEM), more: Math.max(0, names.length - KEYS_IN_ITEM), join: lang };
}

/** The whole line as plain text (tests, aria-label): "Level 5: Arpeggios in G and D · Lines in F · +2 more". */
export function gapsText(gaps: readonly KeyGap[], lang: 'en' | 'he'): string {
  if (!gaps.length) return '';
  const he = lang === 'he';
  const item = (g: KeyGap) => {
    const w = gapWords(g, lang);
    const ks = he ? w.keys.map((k) => `ב־${k}`) : w.keys;
    const list = ks.length === 1 ? ks[0] : `${ks.slice(0, -1).join(', ')} ${he ? 'ו' : 'and '}${ks[ks.length - 1]}`;
    const more = w.more ? ` +${w.more}` : '';
    return he ? `${w.sub} ${list}${more}` : `${w.sub} in ${list}${more}`;
  };
  const shown = gaps.slice(0, GAPS_SHOWN);
  const lv = shown[0].level;
  const head = he ? `דרגה ${lv}: ` : `Level ${lv}: `;
  const body = shown.map((g) => (g.level === lv ? item(g) : `${item(g)} (${he ? 'דרגה' : 'Level'} ${g.level})`)).join(' · ');
  const rest = gaps.length - shown.length;
  return head + body + (rest > 0 ? (he ? ` · ועוד ${rest}` : ` · +${rest} more`) : '');
}

/** The gaps of one sub-area (By topic's sub-area heading, chunk B2, renders these with NextGapsLine). */
export const gapsOfSub = (gaps: readonly KeyGap[], sub: PianoSubId): KeyGap[] => gaps.filter((g) => g.sub === sub);
