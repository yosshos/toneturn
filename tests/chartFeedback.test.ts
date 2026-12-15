// SPEC-CHART-PLAYER T8: every feedback line names a bar, a measured value, a target and a next step (en + he); a clean
// take names what held, never a zero; <bdi> around chord names, ranges and tempos, never around a list; a microphone
// comping take reads "not measured" for the voicing.
import { describe, expect, it } from 'vitest';
import { chartFeedback, segHtml, type FeedbackIn } from '../src/engine/piece/chartTake';
import { COMP_WIN } from '../src/engine/compCaller';

const base: Omit<FeedbackIn, 'fault'> = { bar: 8, sym: 'E7b9', bpm: 96, win: COMP_WIN, next: [7, 8] };

describe('chart feedback (T8)', () => {
  it('the spec’s two examples, word for word', () => {
    expect(segHtml(chartFeedback({ ...base, fault: 'voicing', missing: { tone: '3rd', name: 'G♯' } }, 'en'))).toBe('Bar 8 · <bdi dir="ltr">E7♭9</bdi>: the 3rd (<bdi dir="ltr">G♯</bdi>) was missing. Next: bars <bdi dir="ltr">7–8</bdi> without the click.');
    expect(segHtml(chartFeedback({ ...base, fault: 'voicing', missing: { tone: '3rd', name: 'G♯' } }, 'he'))).toBe('תיבה 8 · <bdi dir="ltr">E7♭9</bdi>: חסרה הטרצה (<bdi dir="ltr">G♯</bdi>). הבא: תיבות <bdi dir="ltr">7–8</bdi> בלי קליק.');
    expect(segHtml(chartFeedback({ ...base, bar: 6, fault: 'late', ms: 190, next: [5, 6] }, 'en'))).toBe('Bar 6 at <bdi dir="ltr">♩96</bdi>: the change came 190 ms late (aim within 125 ms). Next: loop bars <bdi dir="ltr">5–6</bdi>.');
    expect(segHtml(chartFeedback({ ...base, bar: 6, fault: 'late', ms: 190, next: [5, 6] }, 'he'))).toBe('תיבה 6 ב־<bdi dir="ltr">♩96</bdi>: האקורד נכנס באיחור של <bdi dir="ltr">190 ms</bdi> (יעד: עד <bdi dir="ltr">125 ms</bdi>). הבא: לופ על תיבות <bdi dir="ltr">5–6</bdi>.');
  });
  it('the timing target comes from COMP_WIN at the tempo, never a fixed number', () => {
    expect(segHtml(chartFeedback({ ...base, bpm: 120, fault: 'early', ms: 160 }, 'en'))).toContain(`aim within ${Math.round((COMP_WIN * 60000) / 120)} ms`);
  });
  it('every fault line: a bar, a target, a next step; isolates hold no list', () => {
    for (const lang of ['en', 'he'] as const)
      for (const fault of ['voicing', 'late', 'early', 'missed-change', 'rule'] as const) {
        const s = chartFeedback({ ...base, fault, ms: 150, missing: { tone: '7th', name: 'D' } }, lang);
        const h = segHtml(s);
        expect(h, h).toMatch(lang === 'en' ? /Bar 8/ : /תיבה 8/);
        expect(h, h).toMatch(lang === 'en' ? /aim|missing/ : /יעד|חסרה/);
        expect(h, h).toMatch(lang === 'en' ? /Next:/ : /הבא:/);
        for (const x of s.filter((y) => y.iso)) expect(x.t, h).not.toMatch(/,/);
      }
  });
  it('a clean take names what held, never a zero', () => {
    const en = segHtml(chartFeedback({ ...base, fault: 'clean', bars: 32, bpm: 112 }, 'en'));
    expect(en).toBe('All 32 bars on the changes · <bdi dir="ltr">♩112</bdi>');
    expect(segHtml(chartFeedback({ ...base, fault: 'clean', bars: 32, bpm: 112 }, 'he'))).toContain('<bdi dir="ltr">♩112</bdi>');
    expect(en).not.toMatch(/\b0\b/);
  });
  it('a microphone comping take: the voicing is "not measured", never guessed', () => {
    expect(segHtml(chartFeedback({ ...base, fault: 'voicing', mic: true }, 'en'))).toContain('voicing not measured');
    expect(segHtml(chartFeedback({ ...base, fault: 'voicing', mic: true }, 'he'))).toContain('לא נמדד');
  });
});
