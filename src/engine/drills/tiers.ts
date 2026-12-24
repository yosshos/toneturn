// Technique tiers (SPEC-COACH-2 §1, owner 2026-11-21): a rung of tempo, from the ABRSM / RCM scale tables — T0 pre-grade
// (≈1.8 notes/s) to T8 diploma (7–8 notes/s). An item's tier comes from its target tempo in notes per second; the
// player's tier in a skill is the highest tier whose items they play clean at the target in two keys or more. The
// tier then sets the timing tolerance (analyze.ts, §5) and tells the coach the player is past the basics (T2+).

import type { Drill, ItemState } from './types';
import { itemTargetBpm } from './plan';
import { notesPerBeat } from './analyze';
import { drillInst, materialFactor, tierOfNps } from './tierBounds';
import { courseTop } from '../registry/owner';

export { tierOfNps };

/**
 * The level scale's names (RESEARCH-TOP-TIERS §7; CALIBRATION-PIANO-GRADES §5.1, owner 2026-12-11: Level N = ABRSM
 * Grade N): named T_TIER_NAME so it never reads as the badge ranks (ranks.ts TIER_NAME: Bronze … Master). One grade per
 * level, L8 "Grade 8"; index 9 is beyond Level 8 (diploma content: playable, never counted). A label reads "T8 (Grade 8)"
 * (tTierLabel). Guitar keeps its own grade mapping (contentTier.ts tierOfGrade; the doc's "Guitar: same offset?").
 */
export const T_TIER_NAME: { en: string; he: string }[] = [
  { en: 'First steps', he: 'צעדים ראשונים' },
  { en: 'Grade 1', he: 'כיתה 1' },
  { en: 'Grade 2', he: 'כיתה 2' },
  { en: 'Grade 3', he: 'כיתה 3' },
  { en: 'Grade 4', he: 'כיתה 4' },
  { en: 'Grade 5', he: 'כיתה 5' },
  { en: 'Grade 6', he: 'כיתה 6' },
  { en: 'Grade 7', he: 'כיתה 7' },
  { en: 'Grade 8', he: 'כיתה 8' },
  { en: 'Beyond Level 8 (diploma)', he: 'מעבר לרמה 8 (דיפלומה)' },
];

/**
 * A course's top tier (RESEARCH-TOP-TIERS Q11/Q12, §1.10): T8 (Diploma), voice T7 while Q11 stands. The rank bar is
 * never full below it; at the top tier the bar may show full.
 */
export const courseTopTier = (course: string): number => courseTop(course);
/** The bar to next may show full only at the course's top tier. */
export const barMayBeFull = (course: string, rank: number): boolean => rank >= courseTopTier(course);

/** SPEC-HOLISTIC-2 §1.10 course DYN: T0–1 pp, T2 p, T3 mp, T4 mf, T5–6 f, T7–8 ff (real since the T7–8 content). */
export function courseDyn(t: number, course = 'keys'): 'pp' | 'p' | 'mp' | 'mf' | 'f' | 'ff' {
  const x = Math.min(courseTopTier(course), Math.max(0, Math.round(t)));
  return x <= 1 ? 'pp' : x === 2 ? 'p' : x === 3 ? 'mp' : x === 4 ? 'mf' : x <= 6 ? 'f' : 'ff';
}

/**
 * RESEARCH-TOP-TIERS §1.2 steps 2–3: a path rating's level — r' = ⌊(r − 700) / 90⌋, then r' ≤ 0 → 0, 1 → 1, 2–3 → 2,
 * r' − 1 above, ≥ 9 → 8; capped at the course's top tier (voice T7). The skill map's axis runs to 8.
 * CALIBRATION-PIANO-GRADES §5.1 (2026-12-11): the output is already Level ≈ Grade and is kept as it is. The path ratings it
 * reads were set against the app's content, not against exam grades: the levels it derives match the boards as they are
 * (§3.22: Petzold L1, La Candeur L2, Clementi Op. 36/1 L3, Invention 8 L5 = ABRSM G5, Prelude in C minor L7), and the
 * "grade" mapping (r' − 1) would push each of them a level above its grade. The one-grade offset the doc found sits in the
 * speed tables (tierBounds.ts PIANO_GRADE_NPS) and the level names (T_TIER_NAME), both fixed there.
 */
export function tierOfRating(r: number, course = 'keys'): number {
  const g = Math.floor((r - 700) / 90);
  const t = g <= 0 ? 0 : g === 1 ? 1 : g <= 3 ? 2 : g >= 9 ? 8 : g - 1;
  return Math.min(courseTopTier(course), t);
}

/** "T8 (Grade 8)", "T9 (Beyond Level 8 (diploma))": a level with its syllabus name (§1.10). */
export const tTierLabel = (t: number, lang: 'en' | 'he'): string => {
  const i = Math.max(0, Math.min(9, Math.round(t)));
  return `T${i} (${T_TIER_NAME[i][lang]})`;
};

/**
 * An item's content tier (RESEARCH-TOP-TIERS §2.4–§2.5): its target tempo in notes per second on its instrument's table,
 * at scale-equivalent tempo (arpeggios ÷ the instrument's factor, blocked piano octaves ÷ 0.63).
 */
export function itemTier(d: Drill): number {
  if (d.untimed) return 0;
  const inst = drillInst(d);
  return tierOfNps((itemTargetBpm(d) * notesPerBeat(d)) / 60 / materialFactor(d, inst), inst);
}

/** The tier a take's tolerance uses (§2.4): the raw tempo on the instrument's table — the factor sets content only. */
export function itemToleranceTier(d: Drill, bpm = itemTargetBpm(d)): number {
  if (d.untimed) return 0;
  return tierOfNps((bpm * notesPerBeat(d)) / 60, drillInst(d));
}

/**
 * The player's tier over a set of drills: the highest tier with items clean at their target (or within 3 %) in at
 * least two keys. −1 when nothing is passed yet (unknown — grading stays as it was).
 */
export function playerTier(drills: Drill[], items: Record<string, ItemState>): number {
  const acc = playerTierAcc();
  acc.add(drills, items);
  return acc.tier();
}

/**
 * playerTier read in parts (drills perf, review 1): `add` a batch of drills at a time (a level each, between frames);
 * `tier()` is playerTier over every drill added (the keys per tier are a union, so the order and the batches don't matter).
 */
export function playerTierAcc(): { add: (drills: Drill[], items: Record<string, ItemState>) => void; tier: () => number } {
  const keysAt = new Map<number, Set<number>>();
  return {
    add: (drills, items) => {
      for (const d of drills) {
        const st = items[d.itemId];
        if (!st || st.cleanBpm <= 0) continue;
        if (st.cleanBpm < itemTargetBpm(d) * 0.97) continue;
        const t = itemTier(d);
        const ks = keysAt.get(t) ?? new Set<number>();
        ks.add(d.tonic ? d.tonic.key : d.spec.key);
        keysAt.set(t, ks);
      }
    },
    tier: () => {
      let best = -1;
      for (const [t, ks] of keysAt) if (ks.size >= 2 && t > best) best = t;
      return best;
    },
  };
}
