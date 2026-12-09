// A full piece that begins with an excerpt the learner already practised (content/classicalLibrary.ts
// FULL_PIECE_EXCERPT): the full piece's first plan carries what was learned on the excerpt, so nothing is lost (owner
// rule "never lose progress") and the full piece opens at the excerpt's bars. Pure.
//
// The excerpt's bars are the full piece's bars fromBar … fromBar + excerptBars − 1, bar for bar (checked per pair in
// tests/classicalExcerpts.test.ts). Each bar's reached share of the target is read from the excerpt's plan (the best
// tempo of the chunks covering it; all bars at the target once the excerpt is learned). A base chunk of the full plan
// that lies wholly inside the excerpt takes the lowest share across its bars: at the target it is done, otherwise it
// opens at that tempo. The chunk after the carried ones opens as the coach would open it (70 % of the target), and the
// cursor goes to the first open chunk in learning order. The excerpt's own record is never changed.

import { floorOf, type Chunk, type PlanState } from './coach';
import { CATCH_UP, missBpm } from '../drills/tempoRule';

const UNLOCK_AT = 0.7;
const r = (x: number) => Math.round(x);

/** The excerpt's reached share of its target, per excerpt bar (0..1). */
export function excerptBarShares(ex: PlanState, bars: number): number[] {
  const out = new Array<number>(bars).fill(ex.done ? 1 : 0);
  if (ex.done) return out;
  for (const c of ex.chunks)
    for (let b = Math.max(0, c.from); b <= c.to && b < bars; b++) out[b] = Math.max(out[b], Math.min(1, (c.status === 'done' ? ex.target : c.best) / ex.target));
  return out;
}

export function carryExcerpt(full: PlanState, ex: PlanState, fromBar: number, excerptBars: number): PlanState {
  const shares = excerptBarShares(ex, excerptBars);
  if (!shares.some((x) => x > 0)) return full;
  const s: PlanState = { ...full, chunks: full.chunks.map((c) => ({ ...c, recent: [...c.recent] })), order: [...full.order] };
  const byId = (id: string) => s.chunks.find((c) => c.id === id)!;
  const base = s.order.map(byId);
  let lastCarried = -1;
  base.forEach((c: Chunk, i) => {
    if (c.from < fromBar || c.to > fromBar + excerptBars - 1) return;
    let sh = 1;
    for (let b = c.from; b <= c.to; b++) sh = Math.min(sh, shares[b - fromBar]);
    if (sh <= 0) return;
    const tempo = Math.min(s.target, Math.max(c.tempo, r(sh * s.target)));
    c.best = Math.max(c.best, tempo);
    c.tempo = tempo;
    c.status = sh >= 1 ? 'done' : 'open';
    lastCarried = Math.max(lastCarried, i);
  });
  if (lastCarried < 0) return full;
  const prev = base[lastCarried];
  const next = base[lastCarried + 1];
  if (next && next.status === 'locked' && (prev.status === 'done' || prev.best / s.target >= UNLOCK_AT)) {
    next.status = 'open';
    // §9.2b: two of the one rule's drops under the passage before; a spot chunk starts at the catch-up share
    next.tempo = Math.max(next.tempo, Math.min(Math.max(floorOf(s, next), missBpm(prev.tempo, s.npb ?? 2, { grade: 'two' })), s.target));
    if (next.kind === 'spot') next.tempo = Math.max(floorOf(s, next), r(next.tempo * CATCH_UP));
  }
  if (!base.some((c) => c.status === 'open')) {
    const first = base.find((c) => c.status === 'locked');
    if (first) first.status = 'open';
  }
  const cur = base.find((c) => c.status === 'open');
  if (cur) s.cursor = cur.id;
  s.upsInRow = 0;
  s.repsOnCursor = 0;
  return s;
}
