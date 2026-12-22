import { describe, expect, it } from 'vitest';
import { chartOfRulesRef, rulesRef } from '../src/ui/ImprovRules';
import { CHALLENGES } from '../src/engine/improv/challenges';
import { parseChart } from '../src/engine/charts';
import { STANDARDS, standardById, chartText } from '../src/engine/standardsLib';

describe('a teacher assigns improvising under rules', () => {
  it('the reference opens the chart with the challenge’s rules, over a level or a standard', () => {
    const lv = chartOfRulesRef(rulesRef('bebop-test', 'lv:4'), 'en')!;
    expect(lv.rules).toEqual(CHALLENGES.find((c) => c.id === 'bebop-test')!.rules);
    expect(lv.level).toBe('two-five-one');
    const std = chartOfRulesRef(rulesRef('one-note-swing', 'std:autumn'), 'he')!;
    expect(std.text).toBe(chartText(standardById('autumn')!));
    expect(chartOfRulesRef('rules:nope@lv:1', 'en')).toBeNull();
  });
  it('every standard parses cleanly', () => {
    for (const s of STANDARDS) expect(parseChart(chartText(s), s.style === 'waltz' ? 3 : 4).errors, s.id).toEqual([]);
  });
});
