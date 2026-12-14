import { describe, expect, it } from 'vitest';
import { RULE_CARDS, cardKept, checkCard, type CNote, type CSpan, type CardCtx, type CardOpt } from '../src/engine/ruleCards';
import { INTERVAL_RULES, checkRules, isCardRule, ruleCheck } from '../src/engine/improvRules';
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
    for (const r of INTERVAL_RULES) expect(isCardRule(r), r).toBe(true);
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
    const viaStudio = checkRules(played, chart, 4, bpm, { note: null, interval: 'skip-step', rhythm: null }).checks[0];
    const c = ctx(seq(0, [60, 64, 62, 67, 65, 69, 67]), C4());
    const card = checkCard('skip-step', c);
    expect(viaStudio).toMatchObject({ ok: card.ok, total: card.total });
    expect(ruleCheck('thirds', c)).toEqual(checkCard('thirds', c));
  });
});

