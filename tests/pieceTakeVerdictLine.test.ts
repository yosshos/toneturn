// Owner 2026-12-21 (piece coach, "N notes wrong" and then it moved on): the line after a take with wrong notes names what was
// measured against the target, the verdict and what happens next. The bar is the pass rule's (CLEAN_ACC), read, never restated.
import { describe, expect, it } from 'vitest';
import { takeFeedbackParts, measureLine } from '../src/engine/piece/feedback';
import { takeTransition } from '../src/engine/piece/transition';
import { CLEAN_ACC } from '../src/engine/piece/coach';

const base = { issue: null, result: null, recovery: null };
const bar = CLEAN_ACC;
const pct = Math.round(bar * 100);

describe('the line after a take with wrong notes', () => {
  it('a clean take with a few wrong notes: the count of the total, the percent, "clean enough", moving on', () => {
    const l = takeFeedbackParts({ ...base, wrong: 7, clean: true, same: false, measure: { total: 212, acc: 205 / 212, bar } }, 'en');
    expect(l).toEqual(['7 of 212 notes wrong, 96% right — clean enough, moving on.']);
  });
  it('under the bar: the verdict names the bar from the pass rule; again when the same passage follows', () => {
    const l = takeFeedbackParts({ ...base, wrong: 14, clean: false, same: true, measure: { total: 212, acc: 198 / 212, bar } }, 'en');
    expect(l).toEqual([`14 of 212 notes wrong, 93% right — under the ${pct}% bar, again.`]);
  });
  it('under the bar and moving on: where it comes back', () => {
    const l = takeFeedbackParts({ ...base, wrong: 14, clean: false, same: false, back: 'bars 12–14', measure: { total: 212, acc: 198 / 212, bar } }, 'en');
    expect(l).toEqual([`14 of 212 notes wrong, 93% right — under the ${pct}% bar, we'll return to bars 12–14 later.`]);
  });
  it('the percent is floored: 94.6 % never reads as the bar', () => {
    expect(measureLine({ wrong: 11, clean: false, issue: null, same: true, measure: { total: 204, acc: 0.946, bar } }, 'en')).toContain(`94% right — under the ${pct}% bar`);
  });
  it('the coach step rides after the measure line (the result is kept)', () => {
    const l = takeFeedbackParts({ ...base, result: 'A touch slower: ♩ = 58.', wrong: 3, clean: false, same: true, measure: { total: 60, acc: 0.9, bar } }, 'en');
    expect(l).toEqual([`3 of 60 notes wrong, 90% right — under the ${pct}% bar, again.`, 'A touch slower: ♩ = 58.']);
  });
  it('no measure: the plain count as before; a recovery keeps its own line', () => {
    expect(takeFeedbackParts({ ...base, wrong: 2, clean: false, same: true }, 'en')).toEqual(['2 wrong notes — again.']);
    expect(takeFeedbackParts({ ...base, wrong: 2, clean: true, same: false, recovery: 'Two slips, back on the beat both times.', measure: { total: 60, acc: 0.97, bar } }, 'en')).toEqual(['Two slips, back on the beat both times.']);
  });
  it('Hebrew: count, percent, verdict, next, with the tempo-free numbers', () => {
    const l = takeFeedbackParts({ ...base, wrong: 14, clean: false, same: false, back: 'תיבות 12–14', measure: { total: 212, acc: 198 / 212, bar } }, 'he');
    expect(l[0]).toBe(`14 מתוך 212 צלילים שגויים, 93% נכונים — מתחת לרף ה־${pct}%, נחזור אל תיבות 12–14 בהמשך.`);
    expect(takeFeedbackParts({ ...base, wrong: 1, clean: true, same: true, measure: { total: 80, acc: 79 / 80, bar } }, 'he')[0]).toBe('1 מתוך 80 צלילים שגוי, 98% נכונים — נקי מספיק.');
  });
  it('the transition carries it into the line and the toast', () => {
    const t = takeTransition({ lang: 'en', take: true, rest: false, wrong: 14, clean: false, issue: null, recovery: null, coachLine: null, same: true, flowOn: true, brief: null, ahead: false, short: null, twice: false, stepLine: false, measure: { total: 212, acc: 198 / 212, bar } });
    expect(t.line).toBe(`14 of 212 notes wrong, 93% right — under the ${pct}% bar, again.`);
    expect(t.toast).toBe(t.line);
  });
});
