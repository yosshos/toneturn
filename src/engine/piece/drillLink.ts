// SPEC-REPERTOIRE-READING §2.9 (c), P4: the reverse direction — a piece in progress points at the drills of its own
// figures. Each technique passage of the piece (passageFigures / the library's techSpans) links to the drill level that
// trains that figure, in the passage's local key, starting at 0.8 × the passage's speed:
//   • the selection engine gets the link as extra need (select.ts `pieceLinkBonus`): the figure's family in the
//     passage's key is a likely pick while the piece is being learned ("used in your piece"), and a passage that keeps
//     slipping (it overlaps ≥ 2 trouble bars of the coach's trouble memory: failed on ≥ 2 days, < 3 cleans since) more so.
//     Offered in mode 'plan' through the usual gate, never forced; a clean run of the span closes the trouble (the
//     coach's trouble memory counts the cleans);
//   • the piece page shows "Bars 12–15 · Alberti bass = Alberti bass in G" with one tap into that drill.
// Pure.

import type { Figure, FigureTag } from './passageFigures';
import type { PlanState } from './coach';
import { troubleBars } from './coach';

/** The drill level that trains each figure (Drills → the family's level whose title names the figure). */
export const FIGURE_DRILL: Readonly<Record<FigureTag, string>> = {
  scales: 'scales-1',
  arpeggios: 'arpeggios-1',
  'broken-chords': 'arpeggios-8',
  alberti: 'accomp-1',
  'five-finger': 'fingers-1',
  octaves: 'advanced-1',
  'double-notes': 'advanced-4',
  trills: 'fingers-4',
  ornaments: 'fingers-9',
  'repeated-notes': 'fingers-5',
  leaps: 'advanced-5',
  'hand-crossing': 'advanced-8',
  voicing: 'control-6',
  'polyphony-hand': 'k-indep-3',
  independence: 'k-indep-4',
  'cross-rhythm': 'k-indep-5',
};
/** Guitar figures (the families passageFigures gives a guitar piece). */
const GUITAR_DRILL: Partial<Record<FigureTag, string>> = { scales: 'g-scales-1', arpeggios: 'g-arps-1', 'broken-chords': 'g-arps-1' };

/** §2.9 (c): the link's starting speed share of the passage's own. */
export const LINK_START = 0.8;

export interface PieceLink {
  tag: FigureTag;
  family: string;
  levelId: string;
  /** The passage's local key. */
  key: number;
  minor: boolean;
  from: number;
  to: number;
  tier: number;
  /** The passage overlaps ≥ 2 trouble bars. */
  trouble: boolean;
  /** Notes a second to start the drill at (0.8 × the passage's speed at the target; 0 = the drill's own start). */
  startNps: number;
}

/** The links of one piece's figures (one per figure; trouble ones first, then by bar). A piece that is done links only
 *  its trouble passages (a learned piece needs no "used in your piece" push). */
export function pieceDrillLinks(plan: Pick<PlanState, 'trouble' | 'bps' | 'done'>, figs: readonly Figure[], o: { instrument?: 'piano' | 'guitar' } = {}): PieceLink[] {
  const trouble = new Set(troubleBars(plan as PlanState));
  const out: PieceLink[] = [];
  for (const f of figs) {
    const levelId = o.instrument === 'guitar' ? GUITAR_DRILL[f.tag] : FIGURE_DRILL[f.tag];
    if (!levelId) continue;
    let n = 0;
    for (let b = f.from; b <= f.to; b++) if (trouble.has(b)) n++;
    const isTrouble = n >= 2;
    if (plan.done && !isTrouble) continue;
    out.push({ tag: f.tag, family: f.family, levelId, key: f.key, minor: f.minor, from: f.from, to: f.to, tier: f.tier, trouble: isTrouble, startNps: Math.round(LINK_START * f.nps * 100) / 100 });
  }
  return out.sort((a, b) => Number(b.trouble) - Number(a.trouble) || a.from - b.from || (a.tag < b.tag ? -1 : 1));
}

/** The piece page's short list: one line per drill (its hardest passage, the earliest of those), at most `max`.
 *  Chosen by trouble, then by how much of the piece the figure fills (its bars over all passages), then its tier;
 *  shown in bar order. */
export function linkLines(links: readonly PieceLink[], max = 3): PieceLink[] {
  const seen = new Set<string>();
  const out: PieceLink[] = [];
  const bars = new Map<string, number>();
  for (const l of links) bars.set(l.levelId, (bars.get(l.levelId) ?? 0) + l.to - l.from + 1);
  const ranked = [...links].sort((a, b) => Number(b.trouble) - Number(a.trouble) || bars.get(b.levelId)! - bars.get(a.levelId)! || b.tier - a.tier || a.from - b.from);
  for (const l of ranked) {
    const k = l.levelId;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(l);
    if (out.length >= max) break;
  }
  return out.sort((a, b) => a.from - b.from || b.tier - a.tier);
}
