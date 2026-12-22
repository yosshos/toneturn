// "What's left for the next level", named exactly (owner 2026-12-12, chunk B7a; SPEC-PRACTICE-BY-SUBAREA §4.5): every
// missing key of a key-based sub-area as one gap item — the sub-area, the level, the keys and their form — with the
// drill step to open for it. One pure helper for every screen (Overview, the Skill map, By topic's sub-area heading in
// B2): the screens render `gapsLine`, they never compute gaps.
//
// Order is stable, closest gap first: fewest keys left, then the lowest level, then the sub-area order (SPEC §6.1).
// A screen shows at most GAPS_SHOWN items and "+n more".
//
// Per hand (owner 2026-12-12): keys whose other hand already passed form their own item, named with the hand still
// missing — "Left-hand arpeggios in D" / "ארפג׳יו ביד שמאל ב־D".

import { isSole, SUB_AREA, SUB_AREAS, type PianoSubId, type TrackLike } from '../subAreas';
import { levelLabel } from '../levelLabel';
import { keyId, keyLabel, type KeyRef } from './keySets';
import { contentAt } from './keyState';
import type { KeysLeft } from './keyState';
import type { OneHand } from './passHand';

/** What a tap opens: the drill step (a level id) in that key and mode. */
export interface GapTarget {
  levelId: string;
  /** The exercise the gap's level counts (the step, or its rung at that level). */
  exerciseId: string;
  key: number;
  minor: boolean;
  /** The hand the gap misses (per-hand tracking); absent = the whole key. */
  hand?: OneHand;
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
  /** Per-hand tracking (owner 2026-12-12): the one hand these keys still miss (the other hand passed) — "Left-hand
   *  arpeggios in D". Absent when the whole key is missing. */
  hand?: OneHand;
  /** The step to open for the first missing key; null when no step offers it (never expected: the keys come from the
   *  level's own content). */
  target: GapTarget | null;
}

export const GAPS_SHOWN = 3;

const SUB_ORDER = new Map(SUB_AREAS.map((s, i) => [s.id, i]));

/** The step of a sub-area's level-L content that offers this key in this form (the lowest in STEP_SUB order); for a
 *  missing hand, a step with items for each hand first. A one-track learner's gap opens a step of their own track
 *  (`track`: subAreas.ts SoleTrack). */
export function gapTarget(sub: PianoSubId, level: number, key: KeyRef, hand?: OneHand | null, track?: TrackLike): GapTarget | null {
  const offers = contentAt(sub, level, isSole(track) ? track : undefined).filter((x) => x.forms.includes(key.minor ? 'minor' : 'major') && x.keys.includes(key.pc));
  const s = (hand ? offers.find((x) => x.eachHand) : undefined) ?? offers[0];
  return s ? { levelId: s.id, exerciseId: s.ex ?? s.id, key: key.pc, minor: key.minor, ...(hand ? { hand } : {}) } : null;
}

/** The gap items of area rows (each row's `keys.left`, practice/keyState `keysLeft`), closest first. */
export function keyGaps(rows: readonly { area: string; keys?: { left: KeysLeft; track?: TrackLike } }[]): KeyGap[] {
  const out: KeyGap[] = [];
  for (const r of rows) {
    const left = r.keys?.left;
    if (!left) continue;
    for (const s of left.subs)
      for (const minor of [false, true])
        // per-hand tracking: the keys missing whole, then the keys missing only the left hand, then only the right
        for (const hand of [undefined, 'L', 'R'] as const) {
          const keys = s.left.filter((k) => k.minor === minor && s.hand?.[keyId(k)] === hand);
          if (keys.length) out.push({ area: r.area, sub: s.sub, level: left.level, keys, minor, ...(hand ? { hand } : {}), target: gapTarget(s.sub, left.level, keys[0], hand, r.keys?.track) });
        }
  }
  // stable: closest gap first
  const hs = (g: KeyGap) => (g.hand === 'L' ? 1 : g.hand === 'R' ? 2 : 0);
  return out.sort((a, b) => a.keys.length - b.keys.length || a.level - b.level || (SUB_ORDER.get(a.sub) ?? 99) - (SUB_ORDER.get(b.sub) ?? 99) || Number(a.minor) - Number(b.minor) || hs(a) - hs(b) || keyId(a.keys[0]).localeCompare(keyId(b.keys[0])));
}

/** A hand's words: "left hand" / "יד שמאל". */
export const HAND_WORDS: Readonly<Record<OneHand, { en: string; he: string }>> = { L: { en: 'left hand', he: 'יד שמאל' }, R: { en: 'right hand', he: 'יד ימין' } };

/** The sub-area named with the missing hand: "Left-hand arpeggios" / "ארפג׳יו ביד שמאל" (no hand: the name alone). */
export function subWithHand(sub: string, hand: OneHand | null | undefined, lang: 'en' | 'he'): string {
  if (!hand) return sub;
  if (lang === 'he') return `${sub} ב${HAND_WORDS[hand].he}`;
  return `${hand === 'L' ? 'Left' : 'Right'}-hand ${sub.toLowerCase()}`;
}

/** At most this many key names in one item ("in G, D, A, E +2"). */
const KEYS_IN_ITEM = 4;

/** One item's words: "Arpeggios in G and D" / "Arpeggios ב־G וב־D" (the sub-area name English in every language, G6; key names Latin,
 *  for the caller to isolate). Returns the parts so a screen can wrap the key names in <bdi>. */
export function gapWords(g: KeyGap, lang: 'en' | 'he'): { sub: string; keys: string[]; more: number; join: 'en' | 'he'; hand?: OneHand } {
  const names = g.keys.map(keyLabel);
  return { sub: subWithHand(SUB_AREA[g.sub].name.en, g.hand, lang), keys: names.slice(0, KEYS_IN_ITEM), more: Math.max(0, names.length - KEYS_IN_ITEM), join: lang, ...(g.hand ? { hand: g.hand } : {}) };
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
  const head = `${levelLabel(lv, lang)}: `;
  const body = shown.map((g) => (g.level === lv ? item(g) : `${item(g)} (${levelLabel(g.level, lang)})`)).join(' · ');
  const rest = gaps.length - shown.length;
  return head + body + (rest > 0 ? (he ? ` · ועוד ${rest}` : ` · +${rest} more`) : '');
}

/** The gaps of one sub-area (By topic's sub-area heading, chunk B2, renders these with NextGapsLine). */
export const gapsOfSub = (gaps: readonly KeyGap[], sub: PianoSubId): KeyGap[] => gaps.filter((g) => g.sub === sub);
