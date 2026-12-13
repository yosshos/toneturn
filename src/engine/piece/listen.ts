// On-demand listening in the piece coach (owner 2026-12-13, Applicatio bar 4: "let me HEAR the bars I'm working on").
// The score's own notes as written — the current task, any bar range, or the whole piece — at the task's tempo or
// slower, one hand or both, once or looped. Pure: what plays, and what a listen records.
//
// Reading credit (SPEC-REPERTOIRE-READING §3.1, rr-fresh): a listened passage's next take is no sight-reading attempt
// (heardPassage, the existing forfeit), and never a by-ear one either — the notation is on screen (a piece drill is
// family 'custom' with its score shown, so drills/channel.ts gives 'page-known', never 'ear-fresh'). Listening never
// moves piece progress: only the flow's `heardBars` (the forfeit) and `listened` (the map's mark) change.

import type { Drill } from '../drills/types';
import type { PlanState } from './coach';
import type { Piece } from './score';
import { heardPassage, type FlowState } from './stages';
import { chunkDrill } from './toDrill';

/** "Slower": this share of the task's tempo. */
export const LISTEN_SLOW = 0.6;
/** Never slower than this (♩): below it a figure stops sounding like music. */
export const LISTEN_MIN_BPM = 30;

export type ListenHand = 'both' | 'R' | 'L';
export interface ListenOpts {
  hand: ListenHand;
  slow: boolean;
  loop: boolean;
}
export const LISTEN_DEFAULT: ListenOpts = { hand: 'both', slow: false, loop: false };

/** The tempo a listen plays at. */
export const listenBpm = (bpm: number, slow: boolean): number => (slow ? Math.max(LISTEN_MIN_BPM, Math.round(bpm * LISTEN_SLOW)) : Math.round(bpm));

/** Bars `from`–`to` as written, one hand or both: only the score's notes (no accompaniment, no other hand). */
export function listenDrill(p: Piece, pieceId: string, from: number, to: number, bpm: number, hand: ListenHand = 'both'): Drill {
  const d = chunkDrill(p, pieceId, from, to, bpm, hand === 'both' ? {} : { hand });
  const { along: _along, ...rest } = d;
  void _along;
  return { ...rest, itemId: `${d.itemId}:listen` };
}

/** Both hands written in these bars (the hand choice is offered only then). */
export const twoHands = (p: Piece, from: number, to: number): boolean => {
  const ns = p.notes.filter((n) => n.bar >= from && n.bar <= to);
  return ns.some((n) => n.hand === 'R') && ns.some((n) => n.hand === 'L');
};

const mergeRange = (rs: readonly [number, number][], from: number, to: number): [number, number][] => {
  const all = [...rs, [from, to] as [number, number]].sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  for (const [a, b] of all) {
    const last = out[out.length - 1];
    if (last && a <= last[1] + 1) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
};

/** A listen of bars `from`–`to` (any hand, any tempo): the reading forfeit (§3.1) and the map's heard mark. */
export function recordListen(plan: Pick<PlanState, 'reads'>, f: FlowState, from: number, to: number): FlowState {
  const g = heardPassage(plan, f, from, to);
  return { ...g, listened: mergeRange(g.listened ?? [], from, to) };
}

/** Was bar `bar` listened to (on demand, or before its first read-through)? */
export const heardBar = (f: Pick<FlowState, 'listened' | 'heardBars'>, bar: number): boolean => [...(f.listened ?? []), ...(f.heardBars ?? [])].some(([a, b]) => a <= bar && b >= bar);

/** The one-time line is due (the first listen of this piece). */
export const listenNoteDue = (f: Pick<FlowState, 'listenNote'>): boolean => !f.listenNote;
export const listenNoteShown = (f: FlowState): FlowState => (f.listenNote ? f : { ...f, listenNote: true });

/** The one quiet line, the first time per piece. */
export function listenNoteLine(barsLabel: string, lang: 'en' | 'he', one = false): string {
  return lang === 'he' ? `הקשבתם ל${barsLabel}, ולכן הנגינה ${one ? 'שלה' : 'שלהן'} עכשיו נספרת כתרגול ולא כקריאה.` : `You listened to ${barsLabel}, so playing ${one ? 'it' : 'them'} now counts as practice, not as reading.`;
}
