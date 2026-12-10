// SPEC-REPERTOIRE-READING §2.9 (c), P4: the learner's pieces in progress → their drill links (engine/piece/drillLink.ts)
// for the screens: the daily plan's picks (extra need), the Drills level rows ("Used in your piece") and the piece page.
// A piece is in progress when it is not done and was practised in the last 21 days; a done piece links only the
// passages that keep slipping. Pure over the stored pieces.

import type { StoredPiece } from '../storage/pieceStore';
import { pieceDrillLinks, type DrillReach, type PieceLink } from '../engine/piece/drillLink';
import { pieceFigures } from '../engine/repertoireArea';
import { pieceInstrument } from '../engine/piece/instrument';
import { daysSince } from '../engine/drills/select';

export const LINK_RECENT_DAYS = 21;

export interface PieceLinkOf extends PieceLink {
  /** The stored piece (its id) and its title. */
  pieceId: string;
  title: string;
}

/** The links of one stored piece (its figures: the library table, or an upload's own notes); with the learner's reach
 *  (drillLink.drillReach) each opens a stage the learner has reached. */
export function linksOfPiece(sp: StoredPiece, reach?: DrillReach): PieceLink[] {
  const inst = pieceInstrument(sp.instrument).id === 'guitar' ? 'guitar' : 'piano';
  return pieceDrillLinks(sp.plan, pieceFigures(sp), { instrument: inst, ...(reach ? { reach } : {}) });
}

/** Every piece in progress' links (trouble first), for one instrument. */
export function pieceLinksOf(ps: readonly StoredPiece[], today: string, instrument: 'piano' | 'guitar' = 'piano', reach?: DrillReach): PieceLinkOf[] {
  const out: PieceLinkOf[] = [];
  for (const sp of ps) {
    if ((pieceInstrument(sp.instrument).id === 'guitar' ? 'guitar' : 'piano') !== instrument) continue;
    const last = sp.plan.log?.length ? sp.plan.log[sp.plan.log.length - 1].at.slice(0, 10) : sp.addedAt.slice(0, 10);
    if (daysSince(last, today) > LINK_RECENT_DAYS) continue;
    for (const l of linksOfPiece(sp, reach)) out.push({ ...l, pieceId: sp.id, title: sp.piece.title });
  }
  return out.sort((a, b) => Number(b.trouble) - Number(a.trouble));
}

/** The Drills level rows' mark: level id → the piece it is used in (the first). */
export function pieceLevelsOf(links: readonly PieceLinkOf[]): Map<string, string> {
  const m = new Map<string, string>();
  for (const l of links) if (!m.has(l.levelId)) m.set(l.levelId, l.title);
  return m;
}
