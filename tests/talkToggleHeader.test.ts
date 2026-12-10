// Review 2026-12-10: the Hebrew drill header lacked the book icon the English one has. The header's TalkToggle (drills,
// lessons, games) shows the book in both languages: a toggle in English, a plain reading-mode mark in Hebrew (there is
// no Hebrew narration to switch).
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { search: '', hash: '', href: 'http://localhost/', pathname: '/' };
});
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { TalkToggle } from '../src/ui/TalkToggle';

describe('header reading-mode book in both languages', () => {
  it('English: a button; Hebrew: the same book as a mark (no button), so the headers match', () => {
    const en = renderToStaticMarkup(createElement(TalkToggle, { lang: 'en', compact: true }));
    const he = renderToStaticMarkup(createElement(TalkToggle, { lang: 'he', compact: true }));
    expect(en).toMatch(/^<button/);
    expect(he).not.toMatch(/<button/);
    expect(he).toContain('data-talk="he"');
    expect(he).toContain('aria-label="מצב קריאה"');
    // the same icon as the English reading-mode state
    const icon = (s: string) => s.slice(s.indexOf('<svg'), s.indexOf('</svg>'));
    if (en.includes('data-talk="off"')) expect(icon(he)).toBe(icon(en));
  });
  it('the full-size toggle stays off in Hebrew (nothing to switch)', () => {
    expect(renderToStaticMarkup(createElement(TalkToggle, { lang: 'he' }))).toBe('');
  });
});
