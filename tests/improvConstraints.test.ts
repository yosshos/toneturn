import { describe, expect, it } from 'vitest';
import { RULE_CARDS, cardKept, checkCard, checkRules, type CNote, type CSpan, type CardCtx, type CardOpt } from '../src/engine/ruleCards';
import { parseChart } from '../src/engine/charts';

// B11 (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §5.3–§5.4): the constraint cards, one rule engine for the studio and the stages.

const MAJ7 = [0, 4, 7, 11];
const S = (at: number, beats: number, root: number, iv: number[]): CSpan => ({ at, beats, root, iv });
const C4 = (bars = 4) => [S(0, bars * 4, 0, MAJ7)];
type N = [beat: number, midi: number, dur?: number];
const ctx = (ns: N[], spans: CSpan[], opt?: CardOpt, bpm = 120): CardCtx => ({ notes: ns.map(([beat, midi, dur = 0.5]) => ({ beat, midi, dur }) as CNote), spans, meter: 4, bpm, opt });
const seq = (start: number, ps: number[], step = 0.5): N[] => ps.map((p, i) => [start + i * step, p, step]);
const kept = (id: string, c: CardCtx) => cardKept(id, checkCard(id, c));

describe('B11a: the interval rules are cards', () => {
  it('every studio interval rule is a rule card (no second checker)', () => {
    for (const r of ['steps', 'chromatic', 'thirds', 'fourths', 'sixths', 'leaps', 'wide', 'small', 'recover', 'zigzag', 'no-repeats', 'skip-step', 'skip-step-rev']) expect(RULE_CARDS[r]?.fam, r).toBe('interval');
  });
  it('steps, thirds, fourths: the share of linked moves in the set', () => {
    const steps = ctx(seq(0, [60, 62, 64, 65, 67, 65, 64, 62]), C4());
    const thirds = ctx(seq(0, [60, 64, 67, 71, 67, 64, 60, 64]), C4());
    const fourths = ctx(seq(0, [60, 65, 70, 65, 60, 55, 60, 65]), C4());
    expect(kept('steps', steps)).toBe(true);
    expect(kept('steps', thirds)).toBe(false);
    expect(kept('thirds', thirds)).toBe(true);
    expect(kept('thirds', fourths)).toBe(false);
    expect(kept('fourths', fourths)).toBe(true);
    expect(kept('fourths', steps)).toBe(false);
    expect(RULE_CARDS.steps.pass).toBe(0.85);
  });
  it('a rest longer than a beat starts a new phrase: the move across it is not judged', () => {
    const c = checkCard('steps', ctx([...seq(0, [60, 62, 64]), ...seq(4, [72, 74, 76])], C4()));
    expect(c).toMatchObject({ ok: 4, total: 4 });
  });
  it('skip up, step down (and the reverse): each leap the right way, then a step back', () => {
    const up = ctx(seq(0, [60, 64, 62, 67, 65, 69, 67, 72, 71]), C4());
    const down = ctx(seq(0, [72, 67, 69, 64, 65, 60, 62, 57, 59]), C4());
    expect(kept('skip-step', up)).toBe(true);
    expect(kept('skip-step', down)).toBe(false);
    expect(kept('skip-step-rev', down)).toBe(true);
    expect(kept('skip-step-rev', up)).toBe(false);
    // no leap at all: nothing kept (the rule asks for skips)
    expect(checkCard('skip-step', ctx(seq(0, [60, 62, 64, 65]), C4())).total).toBe(0);
  });
  it('the studio checks them through the same card (checkRules and ruleCheck agree)', () => {
    const chart = parseChart('Cmaj7 | Cmaj7 | Cmaj7 | Cmaj7', 4);
    const bpm = 120;
    const played = [60, 64, 62, 67, 65, 69, 67].map((m, i) => ({ start: i * 0.25, end: i * 0.25 + 0.2, midi: m }));
    const viaStudio = checkRules(played, chart, 4, bpm, ['skip-step']).checks[0];
    const c = ctx(seq(0, [60, 64, 62, 67, 65, 69, 67]), C4());
    const card = checkCard('skip-step', c);
    expect(viaStudio).toMatchObject({ ok: card.ok, total: card.total });
    expect(RULE_CARDS.thirds.check(c)).toEqual(checkCard('thirds', c));
  });
});


type G = [beat: number, midis: number[], dur?: number];
const groups = (gs: G[], spans: CSpan[], opt?: CardOpt): CardCtx => ctx(gs.flatMap(([b, ms, d = 1]) => ms.map((m) => [b, m, d] as N)), spans, opt);

describe('B11b: texture and dyads', () => {
  it('arpeggios only: every onset a chord tone', () => {
    expect(kept('arpeggio', ctx(seq(0, [60, 64, 67, 71, 72, 71, 67, 64]), C4()))).toBe(true);
    expect(kept('arpeggio', ctx(seq(0, [60, 62, 64, 65, 67, 69, 71, 72]), C4()))).toBe(false);
  });
  it('block chords: 3+ chord tones together; sevenths need the 3rd and the 7th', () => {
    const triads = groups([[0, [60, 64, 67]], [1, [64, 67, 72]], [2, [67, 72, 76]], [3, [60, 64, 67]]], C4());
    const sevenths = groups([[0, [64, 67, 71]], [1, [59, 64, 67]], [2, [64, 71, 72]], [3, [52, 59, 64]]], C4());
    expect(kept('block-triads', triads)).toBe(true);
    expect(kept('block-triads', ctx(seq(0, [60, 64, 67, 71]), C4()))).toBe(false);
    expect(kept('block-7ths', sevenths)).toBe(true);
    expect(kept('block-7ths', triads)).toBe(false);
  });
  it('dyads at a set interval, both notes in the scale', () => {
    const thirds = groups([[0, [64, 67]], [1, [65, 69]], [2, [67, 71]], [3, [69, 72]]], C4());
    const sixths = groups([[0, [64, 72]], [1, [65, 74]], [2, [67, 76]], [3, [69, 77]]], C4());
    expect(kept('dyad-3rds', thirds)).toBe(true);
    expect(kept('dyad-3rds', sixths)).toBe(false);
    expect(kept('dyad-6ths', sixths)).toBe(true);
    // mixed: at least two kinds
    expect(kept('dyad-mixed', thirds)).toBe(false);
    expect(kept('dyad-mixed', groups([[0, [64, 67]], [1, [64, 72]], [2, [67, 71]], [3, [65, 74]]], C4()))).toBe(true);
  });
  it('inversions: each chord on another chord tone, every position used', () => {
    const inv = groups([[0, [60, 64, 67]], [1, [64, 67, 72]], [2, [67, 72, 76]], [3, [64, 67, 72]]], C4());
    const root = groups([[0, [60, 64, 67]], [1, [60, 64, 67]], [2, [60, 64, 67]], [3, [60, 64, 67]]], C4());
    expect(kept('inversions', inv)).toBe(true);
    expect(kept('inversions', root)).toBe(false);
  });
  it('the split keeps the left hand out of the texture', () => {
    const withLh = groups([[0, [36, 64, 67]], [1, [43, 65, 69]], [2, [36, 67, 71]], [3, [43, 69, 72]]], C4(), { split: 60 });
    expect(kept('dyad-3rds', withLh)).toBe(true);
  });
});

const M7 = [0, 3, 7, 10];
const DOM = [0, 4, 7, 10];
/** A bar of n even onsets from bar b (scale notes from C5). */
const bar = (b: number, n: number): N[] => Array.from({ length: n }, (_, i) => [b * 4 + (i * 4) / n, [72, 74, 76, 77, 79, 77, 76, 74][i % 8], Math.min(0.9, 4 / n)] as N);

describe('B11c: density contrast', () => {
  it('1:1 dense and sparse bars keep it, either kind first; an even line breaks it', () => {
    const alt = ctx([...bar(0, 8), ...bar(1, 2), ...bar(2, 8), ...bar(3, 2)], C4());
    const alt2 = ctx([...bar(0, 1), ...bar(1, 6), ...bar(2, 2), ...bar(3, 6)], C4());
    const even = ctx([0, 1, 2, 3].flatMap((b) => bar(b, 4)), C4());
    expect(kept('density-contrast', alt)).toBe(true);
    expect(kept('density-contrast', alt2)).toBe(true);
    expect(kept('density-contrast', even)).toBe(false);
  });
  it('2:2 blocks from L5, and an unbroken eighth line for a dense bar from L6', () => {
    const two = ctx([...bar(0, 8), ...bar(1, 8), ...bar(2, 2), ...bar(3, 2), ...bar(4, 8), ...bar(5, 8), ...bar(6, 1), ...bar(7, 2)], C4(8));
    expect(kept('density-contrast', two)).toBe(false);
    expect(kept('density-contrast', { ...two, opt: { density: { block: 2, dense: 5 } } })).toBe(true);
    // seven onsets with a hole of a beat and a half: dense by count, not an unbroken line
    const holed: N[] = [0, 0.5, 1, 2.5, 3, 3.25, 3.5].map((b) => [b, 72, 0.4]);
    const c = ctx([...holed, ...bar(1, 2), ...holed.map(([b, m, d]) => [b + 8, m, d] as N), ...bar(3, 2)], C4(), { density: { block: 1, dense: 7, unbroken: true } });
    expect(kept('density-contrast', c)).toBe(false);
    expect(kept('density-contrast', { ...c, opt: { density: { block: 1, dense: 7 } } })).toBe(true);
  });
});

describe('B11d: device duties every N bars', () => {
  // a chord tone on the beat reached from a half step below, in bar `b` (D minor 7 chart: C♯ to D)
  const duty = (b: number): N[] => [[b * 4 + 0.5, 61, 0.45], [b * 4 + 1, 62, 0.45], [b * 4 + 1.5, 65, 0.45], [b * 4 + 2, 69, 0.45]];
  const DM = (bars: number) => [S(0, bars * 4, 2, M7)];
  const filler = (b: number): N[] => [[b * 4, 69, 0.9], [b * 4 + 2, 65, 0.9]];
  it('N is a parameter: a hit every 8 bars keeps N = 8, not N = 4', () => {
    const notes = [...duty(0), ...[1, 2, 3, 4, 5, 6, 7].flatMap(filler), ...duty(8), ...[9, 10, 11, 12, 13, 14, 15].flatMap(filler)];
    expect(kept('chrom-below', ctx(notes, DM(16), { every: 8 }))).toBe(true);
    expect(kept('chrom-below', ctx(notes, DM(16)))).toBe(false);
    expect(checkCard('chrom-below', ctx(notes, DM(16), { every: 4 })).total).toBe(4);
  });
  it('every chord (L8): a hit in each new chord span', () => {
    const spans = [S(0, 4, 2, M7), S(4, 4, 7, DOM), S(8, 8, 0, MAJ7)];
    // D (C♯→D), G7: F♯→G... B (A♯→B), C: B→C
    const each: N[] = [[0.5, 61, 0.45], [1, 62, 0.45], [4.5, 70, 0.45], [5, 71, 0.45], [8.5, 71, 0.45], [9, 72, 0.45]];
    expect(kept('chrom-below', ctx(each, spans, { every: 'chord' }))).toBe(true);
    expect(kept('chrom-below', ctx(each.slice(0, 2), spans, { every: 'chord' }))).toBe(true); // only spans with notes count
    expect(kept('chrom-below', ctx([...each.slice(0, 2), [5, 74, 1], [9, 76, 1]], spans, { every: 'chord' }))).toBe(false);
  });
  it('any enclosure counts for the enclosure duty', () => {
    const enc: N[] = [[0, 63, 0.45], [0.5, 61, 0.45], [1, 62, 0.45]];
    expect(kept('enclose-any', ctx(enc, DM(4)))).toBe(true);
    expect(kept('enclose-any', ctx(filler(0), DM(4)))).toBe(false);
  });
});
