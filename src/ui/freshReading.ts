// The one way a reading take gets its passage (docs/SPEC-SIGHT-READING-LADDER.md §1.3; owner 2026-12-22: a sight-reading
// passage once SHOWN is never served again for reading measurement — the level test, practice, the daily workout and the
// promotion rounds all come here). The take is salted for this showing (a new salt draws a new generated passage), takes a
// library / exercise excerpt not seen before when one is left, and notes that excerpt as seen at once, when it is served,
// not when the take ends: leaving, a reload or re-entering then draws another.
import { READ_FAMILIES } from '../engine/drills/channel';
import { generate } from '../engine/drills/generate';
import type { Drill, DrillSpec, ItemState } from '../engine/drills/types';
import { readingItemPassage, type PassageSources } from '../engine/reading/itemPassage';
import { FRESH_KINDS, isFreshCall, withFreshCall } from '../storage/freshCall';
import { noteSeen, seenSources } from '../storage/readingSeen';
import { readingExercises } from './useReadingSources';

/** A salted reading take (a passage read at first sight), as against a by-ear call or an improvisation stage. */
export const isReadingCall = (s: Pick<DrillSpec, 'family' | 'ear'> & { kind?: string }): boolean =>
  isFreshCall(s) && (READ_FAMILIES.has(String(s.family)) || FRESH_KINDS.has(`${s.family}|${s.kind ?? ''}`));

/** A salt belongs to a showing: the screen's run id leads it (`newSalt(run, take)`, storage/freshCall.ts). */
export const saltOfShowing = (run: string) => (salt: string): boolean => salt.startsWith(`${run}.`);

/**
 * The reading take as served under `salt` (one showing). An already salted take (a promotion round's `rd…` salt) is
 * re-salted: the caller passes a salt that extends it, so the round's tier still reads from it. Not a reading take: as is.
 */
export function servedReading(base: Drill, salt: string, o: { sources: PassageSources | null; items: Readonly<Record<string, ItemState | undefined>> }): Drill {
  if (!base || !isReadingCall(base.spec)) return base;
  let d = withFreshCall(base, salt, generate, true);
  if (o.sources && READ_FAMILIES.has(String(d.spec.family))) {
    // the sources other showings put on the screen, and every exercise the learner has played (its notes are known)
    const seen = seenSources(salt);
    for (const [id, st] of Object.entries(o.items)) if (st && st.takes > 0 && READ_FAMILIES.has(String(st.family))) seen.add(`ex:${id}`);
    const rp = readingItemPassage(d, { ...o.sources, exercises: readingExercises(), seen });
    if (rp.source) noteSeen(rp.source, salt);
    d = rp.drill;
  }
  return d;
}
