// Hands apart in the piece coach (hostile classical review, finding 6; owner 2026-12-25). Until now the coach decided hands apart once,
// at the untimed read-through (stages.ts `s.hands`), and a timed take that kept failing never reopened it. Two failed takes in a row of
// the same part now OFFER one hand alone (the one quiet button of the result strip); nothing switches by itself and no bar or tempo moves
// (SPEC-PIECE-PAUSE §0: a run the player holds is his). The player can also choose right / left / both at any time.
//
// A one-hand take of this detour is practice: it is graded and shown like any take, but it never enters the plan (no pass, no tempo, no
// clean-take count: SPEC-PIECE-PAUSE §7 row 6, "never evidence for the two hands' tempo"). After two clean one-hand takes of an OFFERED
// hand the coach goes back to both hands; a hand the player chose himself stays until he changes it.
// Pure. The instrument decides whether it applies (`PieceInstrument.hands`, never a name) and the bars decide whether both parts are written.

export type PartHand = 'R' | 'L';

/** One timed take of a part, as the offer reads it. `hand` null = both parts played. `errs` = wrong or missed notes per part. */
export interface PartTake {
  /** The passage: "from-to" bars. */
  part: string;
  clean: boolean;
  hand: PartHand | null;
  errs: { R: number; L: number };
}

export interface HandsState {
  /** The last takes of the current part (a new part starts the list again). */
  hist: PartTake[];
  /** The hand the next takes play alone; null = both. */
  pick: PartHand | null;
  /** The pick came from the coach's offer (it ends after CLEAN_BACK clean takes); a pick the player made himself stays. */
  viaOffer: boolean;
  /** Clean one-hand takes in a row since the pick. */
  cleanRun: number;
}

/** Failed takes in a row of the same part that make the offer. */
export const FAILS_FOR_OFFER = 2;
/** Clean one-hand takes after an offered hand, then both hands again. */
export const CLEAN_BACK = 2;

export const HANDS_NONE: HandsState = { hist: [], pick: null, viaOffer: false, cleanRun: 0 };

const KEEP = 6;

/** A take played: both-hand takes feed the offer, one-hand takes feed the way back. Returns the new state and whether it went back to both hands. */
export function handsNote(s: HandsState, t: PartTake): { state: HandsState; back: boolean } {
  if (t.hand) {
    // a one-hand take of this part
    if (!s.pick) return { state: s, back: false };
    const cleanRun = t.clean ? s.cleanRun + 1 : 0;
    if (s.viaOffer && cleanRun >= CLEAN_BACK) return { state: { ...HANDS_NONE }, back: true };
    return { state: { ...s, cleanRun }, back: false };
  }
  const same = s.hist.length === 0 || s.hist[s.hist.length - 1].part === t.part;
  const hist = [...(same ? s.hist : []), t].slice(-KEEP);
  return { state: { ...s, hist }, back: false };
}

/** The offer after the last takes: null, or the hand to name first. `onlyOne`: the other hand had no wrong notes in those takes. */
export function handsOffer(s: HandsState, o: { hands: boolean; both: boolean }): { hand: PartHand; onlyOne: boolean } | null {
  if (!o.hands || !o.both || s.pick) return null;
  const last = s.hist.slice(-FAILS_FOR_OFFER);
  if (last.length < FAILS_FOR_OFFER) return null;
  if (!last.every((t) => !t.clean && !t.hand && t.part === last[0].part)) return null;
  const r = last.reduce((a, t) => a + t.errs.R, 0);
  const l = last.reduce((a, t) => a + t.errs.L, 0);
  if (r === 0 && l === 0) return null; // no note to blame on a hand (a stop, a slip of time): hands apart is no answer
  if (r > 0 && l === 0) return { hand: 'R', onlyOne: true };
  if (l > 0 && r === 0) return { hand: 'L', onlyOne: true };
  return { hand: l > r ? 'L' : 'R', onlyOne: false };
}

/**
 * The bars the offered hand is named on: the next take's (the coach narrows a failed part to the bar that broke, and the hand is played
 * there), else the failed take's. The strip's own "Next: Bars 3–4" and the offer must say the same bars (played run 2026-12-25).
 */
export function handsOfferBars(task: { from: number; to: number }, next: { from: number; to: number } | null): { from: number; to: number } {
  return next ?? task;
}

/** The offer taken (via: the coach's button) or a hand chosen by the player (null = both hands again). */
export function handsPick(s: HandsState, hand: PartHand | null, viaOffer: boolean): HandsState {
  return { hist: hand ? s.hist : [], pick: hand, viaOffer: !!hand && viaOffer, cleanRun: 0 };
}
