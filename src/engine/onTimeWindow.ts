// The in-time window (EAR-UNIFY-AUDIT item 6): how far from the written onset an attack still counts "in time". One
// function for every take the app grades by onset outside the Drills take path (drills/analyze.ts keeps its own grace and
// tempo-band rules): the played hear-and-play games, the sung windows and seqTiming, the voice time items. The numbers
// are pass rules, lifted as they were (tests/ear/onTimeWindow.test.ts pins every caller's old output). Pure, a leaf.

export type TimeWindowProfile =
  /** Played Ear games (Play It Back, walking bass): 30 % of a beat, inside 80–160 ms, rounded to whole ms. */
  | 'play'
  /** Sung takes (SPEC-SUNG-TIME, SPEC-VOICE-2 levels, seqTiming): a third of a beat, at least 120 ms. */
  | 'sung'
  /** The older voice time items (before SPEC-VOICE-2): 40 % of a beat, at most 250 ms. */
  | 'sungLegacy';

/** The window in seconds, from the tempo (`bpm`) or the beat's length in seconds (`beat`). */
export function onTimeWindow(t: { bpm: number } | { beat: number }, profile: TimeWindowProfile): number {
  if (profile === 'play') {
    // kept in ms as it always was (60000 / bpm), then rounded: identical to the old instGames rule
    const beatMs = 'bpm' in t ? 60000 / t.bpm : t.beat * 1000;
    return Math.round(Math.max(80, Math.min(160, beatMs * 0.3))) / 1000;
  }
  const beat = 'beat' in t ? t.beat : 60 / t.bpm;
  return profile === 'sung' ? Math.max(0.12, beat / 3) : Math.min(0.25, beat * 0.4);
}
/** The played games' window in whole ms (the grader's unit). */
export const onTimeWindowMs = (bpm: number): number => Math.round(onTimeWindow({ bpm }, 'play') * 1000);
