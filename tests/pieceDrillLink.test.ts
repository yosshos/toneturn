// SPEC-REPERTOIRE-READING §2.9 (c), P4: the reverse drill link — a piece in progress makes its figures' drills likely
// picks in the one selection engine ("used in your piece"), a slipping passage more so; never forced.
//   TZ=UTC npx vitest run tests/pieceDrillLink.test.ts
import { describe, expect, it } from 'vitest';
import { drillReach, FIGURE_DRILL, LINK_START, linkLines, pieceDrillLinks } from '../src/engine/piece/drillLink';
import { FIGURE_TAGS, type Figure } from '../src/engine/piece/passageFigures';
import { pieceLinkBonus, pieceLinkBonuses, PIECE_LINK_BONUS, PIECE_TROUBLE_BONUS } from '../src/engine/drills/select';
import { libraryItem } from '../src/content/classicalLibrary';
import { figuresOfLibrary } from '../src/engine/library/techSpans';
import { pickCells, type CandCell } from '../src/engine/dailyAllocation';
import { whyOf, WHY_WORD } from '../src/engine/workout2';
import { techLevel } from '../src/engine/ladderFacts';
import { TAG_FAMILY } from '../src/engine/library/schema';
import { familyOfLevel } from '../src/engine/techniqueAreas';
import type { PlanState, RepLog } from '../src/engine/piece/coach';

const fig = (o: Partial<Figure> = {}): Figure => ({ from: 4, to: 7, hand: 'L', tag: 'alberti', family: 'accomp', nps: 3.5, key: 7, minor: false, tier: 3, conf: 1, ...o });
type P = Pick<PlanState, 'log' | 'bps' | 'done' | 'chunks'>;
const plan = (o: Partial<P> = {}): P => ({ done: false, log: [], chunks: [], ...o });
// SPEC-PRACTICE-LOOP P5: the trouble memory is derived from the log (coach.troubleOf) — a bar that broke (2+ wrong notes)
// in a missed take on each of `days`, then `cleans` clean takes over it
const troubleLog = (bars: number[], days: string[], cleans = 0): RepLog[] => [
  ...days.map((d) => ({ at: `${d}T10:00:00.000Z`, chunk: 'c0', tempo: 80, acc: 0.7, clean: false, bar: bars[0], be: Object.fromEntries(bars.map((b) => [b, 3])), from: Math.min(...bars), to: Math.max(...bars) })),
  ...Array.from({ length: cleans }, (_, k) => ({ at: `2026-12-03T10:0${k}:00.000Z`, chunk: 'c0', tempo: 80, acc: 1, clean: true, from: Math.min(...bars), to: Math.max(...bars) })),
];
const DAYS = ['2026-12-01', '2026-12-02'];

describe('the figure → drill table', () => {
  it('every detector tag has a drill level, in the tag’s own family', () => {
    for (const tag of FIGURE_TAGS) {
      const id = FIGURE_DRILL[tag];
      expect(techLevel(id), `${tag} → ${id}`).toBeTruthy();
      expect(familyOfLevel(id), tag).toBe(TAG_FAMILY[tag]);
    }
  });
});

describe('pieceDrillLinks', () => {
  it('one link per figure: its drill, the passage’s key, 0.8 × its speed', () => {
    const [l] = pieceDrillLinks(plan(), [fig()]);
    expect(l).toMatchObject({ levelId: 'accomp-1', family: 'accomp', key: 7, minor: false, from: 4, to: 7, trouble: false });
    expect(l.startNps).toBeCloseTo(LINK_START * 3.5, 2);
  });
  it('a passage over ≥ 2 trouble bars (failed on ≥ 2 days, < 3 cleans since) is a trouble link, listed first', () => {
    const ls = pieceDrillLinks(plan({ log: troubleLog([5, 6], DAYS) }), [fig({ from: 0, to: 2, tag: 'scales', family: 'scales', hand: 'R' }), fig()]);
    expect(ls[0]).toMatchObject({ levelId: 'accomp-1', trouble: true });
    expect(ls[1].trouble).toBe(false);
    // one trouble bar, or bars cleaned 3 times since: not trouble
    expect(pieceDrillLinks(plan({ log: troubleLog([5], DAYS) }), [fig()])[0].trouble).toBe(false);
    expect(pieceDrillLinks(plan({ log: troubleLog([5, 6], DAYS, 3) }), [fig()])[0].trouble).toBe(false);
  });
  it('a learned piece links only its slipping passages', () => {
    expect(pieceDrillLinks(plan({ done: true }), [fig()])).toEqual([]);
    expect(pieceDrillLinks(plan({ done: true, log: troubleLog([4, 5], DAYS) }), [fig()])).toHaveLength(1);
  });
  it('the piece page’s list: one line per drill and key, at most 3', () => {
    const ls = pieceDrillLinks(plan(), [fig(), fig({ from: 10, to: 12 }), fig({ key: 2, from: 20, to: 21 }), fig({ tag: 'scales', family: 'scales' }), fig({ tag: 'octaves', family: 'advanced' })]);
    const lines = linkLines(ls);
    expect(lines).toHaveLength(3);
    expect(new Set(lines.map((l) => `${l.levelId}|${l.key}`)).size).toBe(3);
    // the hardest figures make the list, shown in bar order
    const ranked = linkLines(pieceDrillLinks(plan(), [fig({ tier: 1, from: 0, to: 1, tag: 'leaps', family: 'advanced' }), fig({ tier: 7, from: 8, to: 12, tag: 'scales', family: 'scales' }), fig({ tier: 3 }), fig({ tier: 2, from: 2, to: 9, tag: 'independence', family: 'k-indep' })]));
    expect(ranked.map((l) => l.tag)).toEqual(['independence', 'alberti', 'scales']);
  });
});

describe('the one selection engine: a piece in progress makes its figures’ drills likely picks', () => {
  it('pieceLinkBonus: the family in the passage’s key; the other mode half; a slipping passage more', () => {
    const links = [{ family: 'accomp', key: 7, minor: false, trouble: false }];
    expect(pieceLinkBonus(links, 'accomp', 7, false)).toBe(PIECE_LINK_BONUS);
    expect(pieceLinkBonus(links, 'accomp', 7, true)).toBe(PIECE_LINK_BONUS / 2);
    expect(pieceLinkBonus(links, 'accomp', 0, false)).toBe(0);
    expect(pieceLinkBonus(links, 'scales', 7, false)).toBe(0);
    expect(pieceLinkBonus([{ ...links[0], trouble: true }], 'accomp', 7, false)).toBe(PIECE_TROUBLE_BONUS);
    expect(pieceLinkBonus(undefined, 'accomp', 7, false)).toBe(0);
  });
  const cell = (key: string, fam: string, root: number, i: number): CandCell => ({ key, axis: 'solo', fam, rung: `${fam}-r`, root, group: 'major', i, offered: true, s: 1, share: 0.5, last: '2026-12-05', minutes: 5, week: 1 });
  it('pickCells: with the link the piece’s key comes first; without it the teaching order decides', () => {
    const cands = [cell('alb-C', 'accomp', 0, 1), cell('alb-G', 'accomp', 7, 2)];
    expect(pickCells(cands, 'solo', 5, { day: '2026-12-10' })[0]).toBe('alb-C');
    expect(pickCells(cands, 'solo', 5, { day: '2026-12-10', pieceLinks: [{ family: 'accomp', key: 7, minor: false, trouble: false }] })[0]).toBe('alb-G');
  });
  it('never forced: a cell the gate did not offer stays out, link or not', () => {
    const cands = [{ ...cell('alb-G', 'accomp', 7, 2), offered: false }, cell('alb-C', 'accomp', 0, 1)];
    expect(pickCells(cands, 'solo', 10, { day: '2026-12-10', pieceLinks: [{ family: 'accomp', key: 7, minor: false, trouble: true }] })).toEqual(['alb-C']);
  });
  it('the stage choice: a link with stages boosts only the closest stage present, never one above it or another figure', () => {
    const link = { family: 'scales', key: 0, minor: false, trouble: false, stages: ['scales-10', 'scales-9', 'scales-8', 'scales-3', 'scales-1'] };
    const c = (id: string, level: string, root = 0) => ({ id, fam: 'scales', root, minor: false, level });
    // scales-8 is the closest stage present: it alone gets the bonus; scales-12 (jazz, above the passage) and scales-1 do not
    const b = pieceLinkBonuses([link], [c('a', 'scales-1'), c('b', 'scales-8'), c('d', 'scales-12'), c('e', 'scales-8', 7)]);
    expect([...b.entries()]).toEqual([['b', PIECE_LINK_BONUS]]);
    // the per-candidate form: a level outside the stages never, one of them yes
    expect(pieceLinkBonus([link], 'scales', 0, false, 'scales-12')).toBe(0);
    expect(pieceLinkBonus([link], 'scales', 0, false, 'scales-3')).toBe(PIECE_LINK_BONUS);
    // a link without stages (or a cell without a level): the family, as before
    expect(pieceLinkBonuses([{ ...link, stages: undefined }], [c('a', 'scales-1'), c('d', 'scales-12')]).size).toBe(2);
    expect(pieceLinkBonus([link], 'scales', 0, false)).toBe(PIECE_LINK_BONUS);
  });
  it('pickCells: the cell of the passage’s stage comes before the family’s other cells in the key', () => {
    const at = (key: string, level: string, i: number): CandCell => ({ ...cell(key, 'scales', 0, i), level, rung: level });
    // (the passage's stage scales-9; scales-8 — a 3rd apart, Level 7 since CALIBRATION-PIANO-GRADES — left the line)
    const cands = [at('s1', 'scales-1', 1), at('s12', 'scales-12', 2), at('s9', 'scales-9', 3)];
    const links = pieceDrillLinks(plan(), [fig({ tag: 'scales', family: 'scales', key: 0, tier: 5 })]);
    expect(links[0].stages[0]).toBe('scales-9');
    expect(pickCells(cands, 'solo', 5, { day: '2026-12-10' })[0]).toBe('s1');
    expect(pickCells(cands, 'solo', 5, { day: '2026-12-10', pieceLinks: links })[0]).toBe('s9');
  });
  it('Mozart K. 545 i: the Level-7 scale run opens the 4-octave scales stage, a fresh learner the first stage (the gate)', () => {
    const figs = figuresOfLibrary(libraryItem('mozart-545-i')!);
    // (the run rates Level 7–8 on the ABRSM speed table since CALIBRATION-PIANO-GRADES — techSpans regenerated)
    const run = pieceDrillLinks(plan(), figs).find((l) => l.tag === 'scales' && l.tier >= 7 && !l.minor)!;
    expect(run.levelId).toBe('scales-10');
    const fresh = pieceDrillLinks(plan(), figs, { reach: drillReach({}, 'fifths-up', {}) }).find((l) => l.from === run.from && l.tag === 'scales')!;
    expect(fresh.levelId).toBe('scales-1');
    const along = pieceDrillLinks(plan(), figs, { reach: drillReach({}, 'fifths-up', { scales: 10 }) }).find((l) => l.from === run.from && l.tag === 'scales')!;
    expect(along.levelId).toBe('scales-10');
    const part = pieceDrillLinks(plan(), figs, { reach: drillReach({}, 'fifths-up', { scales: 9 }) }).find((l) => l.from === run.from && l.tag === 'scales')!;
    expect(part.levelId).toBe('scales-9');
  });
  it('a block holding one says why: "Used in your piece"', () => {
    expect(whyOf({ kind: 'rung', rung: 'r', group: 'major', axis: 'solo', cells: ['x'], piece: true })).toBe('piece');
    expect(whyOf({ kind: 'rung', rung: 'r', group: 'major', axis: 'solo', cells: ['x'] })).toBe('strengthen');
    expect(WHY_WORD.piece).toEqual({ en: 'Used in your piece', he: 'מופיע ביצירה שלך' });
  });
});
