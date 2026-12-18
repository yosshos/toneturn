// Owner 2026-12-14: the count-in is ONE device setting ('auto' | 1 | 2, read only by timeline.ts countInBarsFor) and it is
// always said — "Count-in 2 bars" before the take, "Count-in 2 bars · 1/2" while it runs (one CountInTag for every
// module). A pickup or an odd-meter partial bar stays on top of the bars.
import { afterEach, describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { clickPlan, countInBarsFor, countInPref, setCountInPref } from '../src/engine/drills/timeline';
import { CountInTag, countInBarAt, countInBarsOf, countInWords } from '../src/ui/CountInTag';
import { PocketMeter } from '../src/ui/PocketMeter';
import { BeatDots } from '../src/ui/NewGameBits';
import type { Drill } from '../src/engine/drills/types';

afterEach(() => setCountInPref('auto'));

const plain = (meter: number, extra: Partial<Drill> = {}) =>
  ({ itemId: 't', meter, beats: meter * 2, notes: [{ pitch: 60, beat: 0, dur: 1, hand: 'R' }], spec: { family: 'scales', kind: 'scale', hands: 'R', key: 0 }, ...extra }) as unknown as Drill;

describe('clickPlan and the count-in setting', () => {
  it('auto: the meter rule, the same at every tempo (owner 2026-12-18); 1 and 2: always those bars', () => {
    const d = plain(4);
    expect(clickPlan(d, 100)).toMatchObject({ countIn: 4, bars: 1 });
    expect(clickPlan(d, 50)).toMatchObject({ countIn: 4, bars: 1 });
    setCountInPref(2);
    expect(countInPref()).toBe(2);
    expect(clickPlan(d, 100)).toMatchObject({ countIn: 8, bars: 2 });
    setCountInPref('auto');
    expect(clickPlan(plain(3), 100)).toMatchObject({ countIn: 6, bars: 2 });
    setCountInPref(2);
    expect(clickPlan(d, 100).responseAt).toBeCloseTo((8 * 60) / 100, 9);
    setCountInPref(1);
    expect(clickPlan(d, 50)).toMatchObject({ countIn: 4, bars: 1 });
    expect(clickPlan(plain(3), 100)).toMatchObject({ countIn: 3, bars: 1 }); // the setting beats the meter rule (3/4: two bars)
    expect(countInBarsFor(5)).toBe(1);
  });

  it('odd groups (7/8 as 2+2+3): whole bars of the meter, the first click of each bar accented', () => {
    const d = plain(7, { groups: [2, 2, 3], pulse: 8 } as Partial<Drill>);
    for (const pref of [1, 2] as const) {
      setCountInPref(pref);
      const p = clickPlan(d, 200);
      expect(p.bars).toBe(pref);
      expect(p.countIn).toBe(7 * pref);
      const counted = p.clicks.slice(0, p.countIn);
      expect(counted.filter((c) => c.accent).length).toBe(pref);
    }
  });

  it('a pickup: the partial bar stays on top of the setting’s bars (3/4 with a one-beat pickup)', () => {
    const d = plain(3, { beats: 7, notes: [{ pitch: 67, beat: 0, dur: 1, hand: 'R' }, { pitch: 72, beat: 1, dur: 3, hand: 'R' }], meters: [{ bar: 0, meter: { num: 1, den: 4, pickup: true } }, { bar: 1, meter: { num: 3, den: 4 } }] } as Partial<Drill>);
    setCountInPref(1);
    const one = clickPlan(d, 100);
    expect(one.bars).toBe(1);
    expect(one.countIn).toBe(3 + 2); // a full bar, then the two beats before the pickup
    setCountInPref(2);
    const two = clickPlan(d, 100);
    expect(two.bars).toBe(2);
    expect(two.countIn).toBe(3 + 3 + 2);
    expect(countInBarsOf(two.countIn, 3)).toBe(2);
    expect(countInBarAt(7, 3, 2)).toBe(2); // the partial bar belongs to the last
  });
});

describe('CountInTag', () => {
  const html = (bars: number, lang: 'en' | 'he', at?: number) => renderToStaticMarkup(createElement(CountInTag, { bars, lang, at }));
  it('English: the bars before the take, the bar now while it runs', () => {
    expect(html(2, 'en')).toContain('Count-in 2 bars');
    expect(html(1, 'en')).toContain('Count-in 1 bar');
    expect(html(2, 'en', 1)).toContain('Count-in 2 bars · 1/2');
    expect(html(1, 'en', 1)).not.toContain('1/1');
    expect(countInWords(2, 'en', 2)).toBe('Count-in 2 bars · 2/2');
  });
  it('Hebrew: "ספירה: 2 תיבות", the numbers in their own isolates, no emoji', () => {
    const h = html(2, 'he');
    expect(h).toMatch(/ספירה: <bdi>2<\/bdi> תיבות/);
    expect(html(1, 'he')).toContain('ספירה: תיבה אחת');
    expect(html(2, 'he', 1)).toContain('<bdi dir="ltr">1/2</bdi>');
    expect(countInWords(2, 'he')).toBe('ספירה: 2 תיבות');
    for (const s of [h, html(2, 'en', 2)]) expect(s).not.toMatch(/\p{Emoji_Presentation}/u);
  });
  it('the take chrome says it before Play (with the toggle) and during the count-in', () => {
    const ready = renderToStaticMarkup(createElement(PocketMeter, { live: null, phase: 'ready', beat: -1, meter: 4, countIn: 8, lang: 'en', idle: null, ciBars: 2 }));
    expect(ready).toContain('Count-in 2 bars');
    const counting = renderToStaticMarkup(createElement(PocketMeter, { live: null, phase: 'count', beat: 5, meter: 4, countIn: 8, lang: 'he', idle: null, ciBars: 2 }));
    expect(counting).toContain('<bdi dir="ltr">2/2</bdi>');
    const dots = renderToStaticMarkup(createElement(BeatDots, { countIn: 8, beats: 4, now: 2, lang: 'en' }));
    expect(dots).toContain('Count-in 2 bars · 1/2');
    // after the count-in the tag goes (the beats are the take's)
    expect(renderToStaticMarkup(createElement(BeatDots, { countIn: 8, beats: 4, now: 9, lang: 'en' }))).not.toContain('Count-in');
  });
});
