// Improvisation inside By key (docs/AUDIT-IMPROV-FINAL-2026-12-13.md §5, build item 6; SPEC-PRACTICE-BY-SUBAREA §3.6,
// §5.6): the CLOSER of a key session and the lead rotation of the improvisation frontier. Pure: no engine imports
// beyond the ladder's data.
//
//   • The closer: in a By key session of CLOSER_MIN_MINUTES or more, the last slot (before the closing return to the
//     scale) is the lowest given-changes lines stage of the learner's Lines level not yet passed in the key (a minor key
//     takes the stage's minor twin; a stage that does not run in the key's mode is skipped). Every CLOSER_UNSEEN_EVERY-th
//     closer is that level's unseen stage instead (a fresh chart: key-free credit). When the session had a vocabulary
//     slot, the closer is the lick bridge (§3.6): the same given stage, its brief naming the session's lick.
//     The closer is always last and never leads; when it is on, lines is not a slot of the same session.
//   • The frontier's lead rotation (owner 2026-12-12, memory lead-rotation-rule): among the open stages, the frontier
//     is the first not at its target — but not the stage that led the last session in this key, unless (1) its tempo
//     build is mid-climb (started, within LEAD_TEMPO_GAP of its target) or (2) the hierarchy gate holds (no other open
//     stage is useful: the rest need this one's pass).

import { STAGES, stageRunsIn, type ImprovStage } from './stageLadder';

/** §3.6: the closer runs in sessions of this many minutes or more (under it, lines is an ordinary candidate). */
export const CLOSER_MIN_MINUTES = 20;
/** §3.6: every third closer is the level's unseen stage. */
export const CLOSER_UNSEEN_EVERY = 3;
/** §3.6: the closer's time, 10 % of the session within 2–5 minutes: 2 at 20, 3 at 30, 4 at 40, 5 from 50. The spec
 *  says "the last 3–5 minutes"; at 20–29 minutes a 3-minute closer pushes Technique · hands out of the key round's
 *  4-session window at Level 5 and 7 (tests/keySessionSubArea), so it gets 2 there (owner question). */
export const closerMs = (minutes: number): number => Math.max(2, Math.min(5, Math.round(minutes * 0.1))) * 60_000;

export type CloserKind = 'given' | 'unseen' | 'lick';
export interface CloserPick {
  /** The stage's index in STAGES. */
  i: number;
  kind: CloserKind;
}

/** Is the n-th closer (0-based count of the closers played before it) an unseen one? The 3rd, 6th, 9th … */
export const closerIsUnseen = (n: number): boolean => (Math.max(0, Math.floor(n)) + 1) % CLOSER_UNSEEN_EVERY === 0;

const runsIn = (s: ImprovStage, minor: boolean) => stageRunsIn(s, minor);

/**
 * The closer's stage (§3.6). `linesLevel` = the learner's gate level in Improvisation · lines; `passed(i)` = stage i is
 * passed (at its target) in this key; `n` = closers played before this one; `vocab` = the session has a vocabulary slot
 * (the lick bridge: the same given stage, its brief naming the session's lick — kind `lick`). Levels without a fitting
 * stage climb to the next level that has one (the challenge keeps rising); when every given stage up to Level 8 is
 * passed, the last given stage of the Lines level (a review). Null when the mode has no stage at all.
 */
export function closerStage(o: { linesLevel: number; minor: boolean; passed: (i: number) => boolean; n: number; vocab?: boolean }): CloserPick | null {
  const L = Math.max(0, Math.min(8, Math.floor(o.linesLevel)));
  const lines = (level: number) => STAGES.map((s, i) => ({ s, i })).filter((x) => x.s.level === level && x.s.sub === 'lines' && runsIn(x.s, o.minor));
  if (closerIsUnseen(o.n)) {
    for (let lv = L; lv <= 8; lv++) {
      const u = lines(lv).filter((x) => !x.s.given && x.s.form.kind === 'unseen');
      if (u.length) return { i: u[0].i, kind: 'unseen' };
    }
  }
  const kind: CloserKind = o.vocab ? 'lick' : 'given';
  // (a level with no given stage in the key's mode — a minor key below Level 4 — takes its lowest "either" stage that is
  // not an unseen chart, §5.6: the motif or the quick study on K as tonic)
  const fixed = (lv: number) => {
    const xs = lines(lv);
    const g = xs.filter((x) => x.s.given);
    return g.length ? g : xs.filter((x) => x.s.form.kind !== 'unseen');
  };
  for (let lv = L; lv <= 8; lv++) {
    const open = fixed(lv).find((x) => !o.passed(x.i));
    if (open) return { i: open.i, kind };
  }
  for (let lv = L; lv >= 0; lv--) {
    const g = fixed(lv);
    if (g.length) return { i: g[g.length - 1].i, kind };
  }
  return null;
}

/** Lead rotation's tempo-build window (keyCoach LEAD_TEMPO_GAP's value): within this share of the target, leading again
 *  finishes the climb. */
export const STAGE_TEMPO_GAP = 0.1;
export type FrontierWhy = 'first' | 'rotated' | 'tempo' | 'gate' | 'other' | 'done';
export interface FrontierCand {
  /** The candidate's position (its index in the caller's list). */
  k: number;
  /** At its target in this key (s 2), played below it (1), never played (0). */
  s: 0 | 1 | 2;
  /** 1 − the slowest item's clean share of its target (0 at the target). */
  gap: number;
  /** A clean timed take exists (the climb has started). */
  started: boolean;
  /** When it was last played in this key (ISO), '' = never. */
  last: string;
}

/**
 * The improvisation frontier with lead rotation (§5 point 3). `cands` in teaching order (a, b, c … then the next
 * level's); `coldGap` ms: a stage played less than this before `now` is this same session (nothing to rotate). The last
 * session's lead = the candidate played most recently (before this session). Returns the chosen position and why.
 */
export function stageFrontier(cands: readonly FrontierCand[], now: number, coldGap: number): { k: number; why: FrontierWhy } | null {
  if (!cands.length) return null;
  const open = cands.filter((x) => x.s !== 2);
  if (!open.length) return { k: cands[cands.length - 1].k, why: 'done' };
  const played = cands.filter((x) => x.last).sort((a, b) => (a.last < b.last ? 1 : a.last > b.last ? -1 : 0));
  const lastLead = played[0];
  const first = open[0];
  if (!lastLead) return { k: first.k, why: 'first' };
  const at = Date.parse(lastLead.last);
  // (it led this same session: started over within the cold gap)
  if (Number.isFinite(at) && at > now - coldGap) return { k: lastLead.s !== 2 ? lastLead.k : first.k, why: 'first' };
  if (first.k !== lastLead.k) return { k: first.k, why: 'other' };
  // (1) the tempo build: mid-climb and within the window of its target
  if (first.started && first.gap > 0 && first.gap <= STAGE_TEMPO_GAP + 1e-9) return { k: first.k, why: 'tempo' };
  const alt = open.find((x) => x.k !== lastLead.k);
  // (2) the hierarchy gate: nothing else useful is open
  if (!alt) return { k: first.k, why: 'gate' };
  return { k: alt.k, why: 'rotated' };
}

/** The closers played (DrillSettings.keyCloser): a count and the start of the session that played the last one. */
export interface CloserCount {
  n: number;
  at: number;
}
/** The count after a session's closer was played (once per session: a resumed run of the same session keeps it). */
export function withCloser(prev: CloserCount | undefined, at: number): CloserCount {
  if (prev && prev.at >= at) return prev;
  return { n: (prev?.n ?? 0) + 1, at };
}
