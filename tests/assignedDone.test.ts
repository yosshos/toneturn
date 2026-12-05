// Owner 2026-11-27: a done assignment vanished from the Home card; it stays a week with a check, and the card counts it.
// Fix list 2026-12-02 item 6: open work stays on top; the week's done ones fold under "Done (n)" / "בוצעו (n)".
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AssignedCard, doneLately } from '../src/ui/Classes';
import { STRINGS } from '../src/i18n/strings';
import type { AssignItem } from '../src/cloud/teacher';

const day = 86_400_000;
const now = Date.now();
const iso = (ms: number) => new Date(ms).toISOString();
const item = (id: string, sub: { score: number; ago: number } | null, created: number): AssignItem => ({
  id, kind: 'drill', lessonId: 'drill', ref: 'drill:scales-3@0/10', dueOn: null, strictness: 'moderate', targetBpm: null, note: null,
  createdAt: iso(now - created), className: 'כיול',
  submissions: sub ? [{ id: `s-${id}`, createdAt: iso(now - sub.ago), score: sub.score, comment: null, mark: null }] : [],
});

describe('the Home homework card keeps what was done', () => {
  const done = item('a1', { score: 0.9, ago: day }, 5 * day);
  const open = item('a2', null, 4 * day);
  const old = item('a3', { score: 0.9, ago: 9 * day }, 20 * day);
  it('done = passed, however long ago (2026-12-05: the week-old homework dropped out of "Done")', () => {
    expect(doneLately(done, now)).toBe(true);
    expect(doneLately(open, now)).toBe(false);
    expect(doneLately(old, now)).toBe(true);
  });
  it('every done one shows checked, folded under the count, newest first', () => {
    const html = renderToStaticMarkup(h(AssignedCard, { t: STRINGS.he, items: [done, open, old], lang: 'he', onOpen: () => {} }));
    expect(html).toContain('data-assigned-state="done"');
    expect(html).toContain('data-assigned-state="open"');
    expect(html).toContain('<summary>בוצעו (2)</summary>');
    // the open one sits above the folded done list; the done ones live inside it
    const fold = html.indexOf('data-assigned-done="2"');
    expect(fold).toBeGreaterThan(html.indexOf('data-assigned="a2"'));
    expect(html.indexOf('data-assigned="a1"')).toBeGreaterThan(fold);
    expect(html.indexOf('data-assigned="a3"')).toBeGreaterThan(html.indexOf('data-assigned="a1"'));
  });
  it('sweep: every passed assignment is counted and listed — the newest 10, the rest behind "Show all (n)"', () => {
    const many = Array.from({ length: 13 }, (_, i) => item(`d${i}`, { score: 0.95, ago: (i + 1) * 2 * day }, 40 * day));
    const html = renderToStaticMarkup(h(AssignedCard, { t: STRINGS.en, items: [...many, open], lang: 'en', onOpen: () => {} }));
    expect(html).toContain('<summary>Done (13)</summary>');
    for (const a of many.slice(0, 10)) expect(html).toContain(`data-assigned="${a.id}" data-assigned-state="done"`);
    for (const a of many.slice(10)) expect(html).not.toContain(`data-assigned="${a.id}"`);
    expect(html).toContain('data-assigned-show-all="13"');
    expect(html).toContain('Show all (13)');
    // ten or fewer: all listed, no toggle
    const few = renderToStaticMarkup(h(AssignedCard, { t: STRINGS.he, items: many.slice(0, 10), lang: 'he', onOpen: () => {} }));
    for (const a of many.slice(0, 10)) expect(few).toContain(`data-assigned="${a.id}"`);
    expect(few).not.toContain('data-assigned-show-all');
  });
});
