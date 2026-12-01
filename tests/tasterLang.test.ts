// MORNING-QUESTIONS (seen 2026-11-30): a Hebrew style-taster card on the English Today. Every style card, rendered in
// English, carries no Hebrew (and in Hebrew, the card's own words are Hebrew).
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { StyleCards } from '../src/ui/StyleTaster';
import type { Settings } from '../src/storage/progress';

const base = { uiLang: 'en', courses: ['keys'], activeCourse: 'keys', styleFocus: { keys: { main: 'jazz', also: [] } }, styleTaste: { since: '2026-09-01' } } as unknown as Settings;
const noop = () => {};
const render = (s: Settings, lang: 'en' | 'he') => renderToStaticMarkup(createElement(StyleCards, { settings: s, lang, course: 'keys', today: '2026-12-01', onSettings: noop, onGroove: noop, onLick: noop, onBand: noop } as never));

describe('the style taster card speaks the screen language', () => {
  it('English: a taster is offered and has no Hebrew', () => {
    const html = render(base, 'en');
    expect(html).toContain('data-style-taster');
    expect(html).not.toMatch(/[֐-׿]/);
  });
  it('a taster started in Hebrew, shown later in English, has no Hebrew', () => {
    const s = { ...base, styleTaste: { since: '2026-09-01', cur: { style: 'soul', course: 'keys', started: '2026-11-30', done: ['groove'] } } } as unknown as Settings;
    expect(render(s, 'en')).not.toMatch(/[֐-׿]/);
  });
  it('the other style cards (the 6-month look) have no Hebrew in English either', () => {
    const s = { ...base, styleTaste: { since: '2026-04-01' } } as unknown as Settings;
    const html = render(s, 'en');
    expect(html.length).toBeGreaterThan(0);
    expect(html).not.toMatch(/[֐-׿]/);
  });
});
