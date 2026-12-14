// The level bar's exit line (AdvanceLine): the Hebrew reads right (the app's "you" is plural: סגרתם; the verb agrees with
// what is left; a count of one is "תת־תחום אחד"; the area name follows the "ב־" without a gap) and the bidi holds (every
// key its own <bdi dir="ltr">, never a list inside one isolate; the commas and "ועוד" outside).
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { areaBar } from '../src/engine/practice/levelBar';
import { AdvanceLine } from '../src/ui/LevelBar';
import { KEY_GAP_PASSES } from './fixtures/keyGapLearner';

const T0 = Date.UTC(2026, 10, 1, 9);
const DAY = 86_400_000;
const bar = areaBar({ area: 'technique', level: 3, next: 4, learner: { passes: KEY_GAP_PASSES, now: T0 + 30 * DAY } });
const rows = [{ course: 'keys', area: 'technique', level: 3, levelBar: bar }] as never;
const render = (lang: 'he' | 'en', extra: Record<string, unknown> = {}) => renderToStaticMarkup(createElement(AdvanceLine, { rows, since: T0 + 2 * DAY, lang, ...extra } as never));
/** The text of every <bdi>: an isolate that holds a list has a comma in it. */
const bdis = (html: string) => [...html.matchAll(/<bdi[^>]*>([^<]*)<\/bdi>/g)].map((m) => m[1]);

describe('AdvanceLine, By topic (the arpeggios): closed keys and the keys left', () => {
  it('Hebrew: "סגרתם", the verb agrees with the keys left, no isolate holds a list', () => {
    const h = render('he', { cur: 'arpeggios' });
    expect(h).toContain('סגרתם את ');
    expect(h).not.toContain('סגרת את');
    expect(h).toMatch(/נשארו /); // G and D are left: two
    expect(bdis(h).filter((t) => t.includes(','))).toEqual([]);
    // the keys left, each in its own isolate
    expect(bdis(h)).toEqual(expect.arrayContaining(['G', 'D']));
  });
  it('English reads as before', () => {
    const h = render('en', { cur: 'arpeggios' });
    expect(h).toContain('You closed ');
    expect(h).toContain(' left.');
    expect(bdis(h).filter((t) => t.includes(','))).toEqual([]);
  });
  it('Hebrew: "toward Level 4 in" ends in a maqaf, the area name follows with no space', () => {
    const h = render('he', { cur: 'arpeggios' });
    expect(h).toMatch(/ב־<\/span><bdi[^>]*data-axis="keys:technique"/);
    expect(h).not.toMatch(/ב־(<\/span>)? <bdi/);
  });
});

describe('AdvanceLine, By key: the sub-areas closed in a key', () => {
  it('Hebrew: סגרתם את C, "בתת־תחום אחד" for one; the keys in isolates', () => {
    const h = render('he', { inKey: { pc: 0, minor: false } });
    expect(h).toContain('סגרתם את ');
    expect(h).toContain('בתת־תחום אחד');
    expect(h).not.toMatch(/1 תת/);
    expect(h).not.toMatch(/ב־<bdi>1<\/bdi>/);
    expect(bdis(h).filter((t) => t.includes(','))).toEqual([]);
  });
});
