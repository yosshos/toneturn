// Brief 2026-12-22 (production build, measured): "By key" showed only "Getting the 12 keys ready" for 24–37 s while its
// index was built. The 12 keys and a key's own practice are known without it: they show at once; only a key page's list
// of exercises waits, with its progress bar.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { KeyGrid, KeyPage } from '../src/ui/PracticeKeys';
import { DEFAULT_DRILL_SETTINGS, type DrillSettings } from '../src/engine/drills/types';

const dsOf = (instrument: string) => ({ ...DEFAULT_DRILL_SETTINGS, instrument }) as DrillSettings;
const cards = (html: string) => new Set([...html.matchAll(/data-key-card="(\d+)"/g)].map((m) => m[1])).size;

describe('By key while its index is being built', () => {
  for (const inst of ['piano', 'guitar', 'bass'])
    for (const lang of ['en', 'he'] as const)
      it(`${inst} (${lang}): the 12 key cards show at once`, () => {
        const html = renderToStaticMarkup(h(KeyGrid, { idx: null, items: {}, lang, ds: dsOf(inst), group: 'major', onGroup: () => {}, onKey: () => {}, general: null }));
        expect(cards(html)).toBe(12);
      }, 120_000);
  it('a key opens at once: its practice button, and the bar where its rows come', () => {
    const html = renderToStaticMarkup(h(KeyPage, { idx: null, loading: h('i', { 'data-loading': 1 }), root: 7, group: 'major', items: {}, lang: 'en', ds: dsOf('piano'), onGroup: () => {}, onRun: () => {}, onCoach: () => {} }));
    expect(html).toContain('data-key-session="7"');
    expect(html).toContain('data-loading');
    expect(html).not.toMatch(/data-kp-row="(?!lang)/);
  }, 120_000);
});
