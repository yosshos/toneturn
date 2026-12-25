// The top voice of a chord drill. Its data flags the top note of EVERY chord (`accent`): that note leads, it is not a written accent, and
// was called "Accents 15 louder" while nothing on the staff asked for one (played review 2026-12-24). One reading of it for the staff
// (drills/leadMarks.ts), the words after a take and what it may cost (drills/analyze.ts). Pure.

import type { Drill } from '../drills/types';
import { specOnKit } from '../registry/owner';

/** The last level (of the exercise's content) where a top voice that does not stand out is only said. */
export const TOP_ADVICE_TO = 3;

const KEPT = new WeakMap<Drill['notes'], boolean>();
/**
 * Do the flags say which voice LEADS? In every hand that has one, the flagged note is the top of its onset and nothing under it is, and it
 * is so all along: on every onset of the hand (a melody, a stride, a walking bass) or on every chord (a line fills between them). An accent
 * pattern flags some onsets only, or whole chords: those are accents. A drill whose goal is the voicing says so itself, and a drum has no
 * top voice.
 */
export function topLeads(d: Pick<Drill, 'goal' | 'notes'> & Partial<Pick<Drill, 'spec'>>): boolean {
  if (!d.goal || d.goal.dynamics || (d.spec && specOnKit(d.spec)) || !d.notes.some((n) => n.accent)) return false;
  const had = KEPT.get(d.notes);
  if (had !== undefined) return had;
  const by = new Map<string, Drill['notes']>();
  for (const n of d.notes) {
    const k = `${n.hand}${Math.round(n.beat * 1e4)}`;
    by.set(k, [...(by.get(k) ?? []), n]);
  }
  const groups = [...by.values()];
  const leads = (g: Drill['notes']): boolean => {
    const top = Math.max(...g.map((n) => n.pitch));
    return g.every((n) => !!n.accent === (n.pitch === top));
  };
  const is = (['R', 'L'] as const).every((h) => {
    const mine = groups.filter((g) => g[0].hand === h);
    if (!mine.some((g) => g.some((n) => n.accent))) return true;
    const chords = mine.filter((g) => g.length > 1);
    return mine.every(leads) || (chords.length > 0 && chords.every(leads) && mine.filter((g) => g.length === 1).every((g) => !g[0].accent || leads(g)));
  });
  KEPT.set(d.notes, is);
  return is;
}

/**
 * Owner 2026-12-24: a top voice that is not louder does not fail a take, slow it or make it "not yet" at Levels 0-3 of the exercise, nor
 * anywhere in the level test; it is said after a clean take. Not where bringing it out is the exercise's own aim: a voicing goal (never
 * `topLeads`), or a variation that asks for it (its axis is graded on its own, axisGrade.ts). From Level 4 in practice it counts as it did.
 */
export const topVoiceIsAdvice = (d: Pick<Drill, 'goal' | 'notes' | 'spec'>, o: { level?: number | null; test?: boolean }): boolean =>
  (!!o.test || (typeof o.level === 'number' && o.level <= TOP_ADVICE_TO)) && !d.goal?.expr?.some((x) => x.axis === 'balance' || x.axis === 'accent') && topLeads(d);
/** What is said of it after a clean take. */
export const TOP_ADVICE = { en: 'Next take: let the top voice stand out a little', he: 'לפעם הבאה: להבליט קצת את הקול העליון' };
