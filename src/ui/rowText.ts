// The text line of a row of 12 keys (Drills' step grid), beside its signature glyphs (kit/signature.tsx).
import type { Drill } from '../engine/drills/types';
import { keyName } from '../engine/drills/generate';
import { drillKeyOf, drillMinorOf } from '../engine/drills/ladder';

type Lang = 'en' | 'he';

/** What its 12 key cells share — the exercise's name without the key the row's first cell is in. */
function nameOf(d: Drill | undefined, lang: Lang): string {
  if (!d) return '';
  const key = keyName(drillKeyOf(d), drillMinorOf(d)).replace('b', '♭').replace('#', '♯');
  // (a Hebrew title holds the key in its own isolate)
  const K = `[\\u2066-\\u2068]?${key}m?[\\u2069]?`;
  const out = d.title[lang]
    .split(' · ')
    .map((p) => p.replace(new RegExp(`^${K}(?: |$)`), '').replace(new RegExp(` (?:in |ב[-־]?)${K}$`), ''))
    .filter(Boolean)
    .join(' · ');
  const bare = out || d.title[lang];
  const name = lang === 'en' ? bare.charAt(0).toUpperCase() + bare.slice(1) : bare;
  // (the key held the mode: a minor row says so, as its cells do)
  const minor = lang === 'he' ? 'מינור' : 'minor';
  return drillMinorOf(d) && !/minor|מינור|dorian|phrygian|aeolian|locrian/i.test(name) ? `${name} · ${minor}` : name;
}

/** The text lines of a step's rows: two variants the content names alike are numbered ("… · 1", "… · 2"). */
export function rowTexts(rows: readonly (Drill | undefined)[], lang: Lang): string[] {
  const names = rows.map((d) => nameOf(d, lang));
  const seen = new Map<string, number>();
  return names.map((n) => {
    if (names.filter((x) => x === n).length < 2) return n;
    const k = (seen.get(n) ?? 0) + 1;
    seen.set(n, k);
    return `${n} · ${k}`;
  });
}
