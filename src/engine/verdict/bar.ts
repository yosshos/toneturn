// THE bar of a take and the one verdict (docs/SPEC-TAKE-VERDICT.md v1.0, owner 2026-12-23). Clean at 95 % of the notes with
// every other measure inside its limit, almost at 90 % with the others within ALMOST_SEV of it, otherwise not yet. Every
// module reads this; the errors themselves are counted in one place too (verdict/count.ts). An exercise supplies data only
// (its notes, its measures and their limits), never a pass share of its own. Pure.
//
// The only exceptions (§5), each with its reason:
//   - `sight`: reading at sight is clean from 85 %: the notes are seen for the first time and going on matters more (owner).
//   - an exercise whose unit is a decision (harmonize a melody, own chords under a held note): THE bar, of the decisions.
//   - `rulesKept`: improvisation and free comping have no written notes to divide by: the share of the rule that was kept.
// Not in this round, the same engine later: voice, drums, guitar, bass, games, My song. Their scores keep the lines they had.

import type { Verdict } from '../drills/types';

const EPS = 1e-6;
/** Past the limit but within this multiple of it: "almost" (never clean). */
export const ALMOST_SEV = 1.5;
export interface VerdictProfile {
  /** The share right a clean take needs, and an "almost". */
  clean: number;
  almost: number;
}
export const VERDICT_PROFILES = {
  /** THE bar: every take with written notes, in every module. */
  take: { clean: 0.95, almost: 0.9 },
  /** §5: reading at sight (SPEC-AREA-MEASURE §3.11): flat across levels, the excerpt's tier carries the difficulty. */
  sight: { clean: 0.85, almost: 0.7 },
  /** §5: the improvisation debrief: rules kept, solid from 85 %, "nearly there" from 60 % (a message ladder). */
  rulesKept: { clean: 0.85, almost: 0.6 },
  // ── not in this round (§5): one score 0..1, no written notes counted ──
  /** My song take / phrase stars: one score (timing + notes). */
  song: { clean: 0.85, almost: 0.7 },
  /** A single pass line (no "almost" band): a tapped tempo. */
  rhythm: { clean: 0.7, almost: 0.7 },
  /** A game round counts as correct. */
  gameRound: { clean: 0.7, almost: 0.7 },
  /** A sung song phrase without its own `need`. */
  sungPhrase: { clean: 0.7, almost: 0.7 },
  /** A sung run (engine/runs.ts; the caller adds its note checks). */
  run: { clean: 0.85, almost: 0.85 },
  /** The sung take's logged detail verdict (ui/Vocal). */
  sungTake: { clean: 0.6, almost: 0.6 },
  /** An old lesson round stored without its items: questions answered, no notes (takes/read.ts reads the row back as it was). */
  quiz: { clean: 1, almost: 0.8 },
} satisfies Record<string, VerdictProfile>;
export type VerdictProfileName = keyof typeof VERDICT_PROFILES;
/** The voice level test's "almost": within this many points under a level's own pass mark. */
export const PASS_ALMOST_MARGIN = 0.15;

export interface VerdictIn {
  /** 1 - errors / written notes (count.ts `share`), or the share of the decisions right. */
  right: number;
  /** The take's errors and its written notes (count.ts `n`, `of`): owner 2026-12-23, ONE error in an exercise of fewer than
   *  20 written notes (where the bar allows none) is always "almost", never "not" and never clean; two follow the share. Every
   *  grader that counted its notes hands them over; the other measures (a stop, time past its limit) still count as they do. */
  errors?: { n: number; of: number };
  /** The worst other measure as a multiple of its limit (0 = none measured). Never a note error: those are in `right`. */
  worst?: number;
  /** What the exercise itself asks beside the notes and was not met (a strict grace, a slow find, the rule of a sequence):
   *  keeps a take from clean, not from "almost". */
  faults?: number;
  /** Makes it a miss whatever else (the player stopped). */
  stopped?: boolean;
  profile?: VerdictProfileName;
}

/** THE verdict: clean / almost / not. Pure. */
export function verdictOf(v: VerdictIn): Verdict {
  const p: VerdictProfile = VERDICT_PROFILES[v.profile ?? 'take'];
  let right = Number.isFinite(v.right) ? v.right : 0;
  if (v.errors && v.errors.n === 1 && (v.profile ?? 'take') === 'take' && errorsAllowed(v.errors.of) === 0) right = Math.max(right, p.almost);
  const worst = v.worst ?? 0;
  if (v.stopped) return 'not';
  if (right >= p.clean - EPS && worst <= 1 + EPS && !(v.faults ?? 0)) return 'clean';
  if (right >= p.almost - EPS && worst <= ALMOST_SEV + EPS) return 'almost';
  return 'not';
}
/** Are the notes alone clean (the one bar, no other measure)? */
export const notesClean = (right: number): boolean => verdictOf({ right }) === 'clean';
/** The errors a clean take of `n` notes may hold: 0 under 20, 1 from 20, 2 from 40, 11 in 232. */
export const errorsAllowed = (n: number, profile: VerdictProfileName = 'take'): number => Math.floor(n * (1 - VERDICT_PROFILES[profile].clean) + EPS);
/** The share right of a take whose unit is a decision (§5): the ones made right, less what was added beside them. */
export const decisionShare = (kept: number, of: number, added = 0): number => (of > 0 ? Math.max(0, 1 - (of - kept + added) / of) : 1);

/** A continuous score 0..1 on a profile's two cut-offs: the one way a score-based module (My song, the voice test) reads
 *  clean / almost / not. Pure. */
export function verdictOfScore(score: number, profile: VerdictProfileName): Verdict {
  const p: VerdictProfile = VERDICT_PROFILES[profile];
  return score >= p.clean ? 'clean' : score >= p.almost ? 'almost' : 'not';
}
/** One star of a transcribed phrase: it was really tried (a 0..1 score, no verdict). */
export const TRIED_SCORE = 0.7;
/** Stars (0-3) of a free game run's share right: 3, 2 and 1 from these shares (games: not in this round). */
export const RUN_STARS = [0.95, 0.8, 0.6] as const;
export const starsOfShare = (acc: number): number => (acc >= RUN_STARS[0] ? 3 : acc >= RUN_STARS[1] ? 2 : acc >= RUN_STARS[2] ? 1 : 0);
/** A score against a profile's pass line (its `clean`). */
export const passesScore = (score: number, profile: VerdictProfileName): boolean => score >= VERDICT_PROFILES[profile].clean;
/** A score against a level's own pass mark: clean at the mark, "almost" within PASS_ALMOST_MARGIN under it. */
export const verdictAgainstPass = (score: number, pass: number): Verdict => (score >= pass ? 'clean' : score >= pass - PASS_ALMOST_MARGIN ? 'almost' : 'not');
/** A star score (0-3: the phrase and transcribe takes) on the one verdict: 3 clean, 2 almost, else not. */
export const verdictOfStars = (stars: number): Verdict => (stars >= 3 ? 'clean' : stars >= 2 ? 'almost' : 'not');
