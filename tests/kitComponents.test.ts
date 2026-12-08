// SPEC-DESIGN-PASS §4.1–4.7: the one component set renders the agreed scale (sizes, variants, roles), never a wrapped
// or cut label, and the chart axes put a date about every 70 px with the first and last always (§4.8).
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Bar, Button, Card, Close, Dot, IconButton, Pill, Row, Rows, Segmented, Stats } from '../src/ui/kit';
import { anchorOf, dateTickIdx, niceTicks, yTicks } from '../src/ui/kit/charts/axis';

describe('kit components', () => {
  it('a button carries its size and variant, and one label span', () => {
    const html = renderToStaticMarkup(h(Button, { size: 'lg', variant: 'primary' }, 'Start'));
    expect(html).toContain('k-btn k-lg k-primary');
    expect(html.match(/k-btn-l/g)).toHaveLength(1);
  });
  it('an icon button has a name; Close is one', () => {
    expect(renderToStaticMarkup(h(IconButton, { icon: 'x', label: 'Table view' }))).toContain('aria-label="Table view"');
    expect(renderToStaticMarkup(h(Close, { lang: 'he', onClick: () => {} }))).toContain('aria-label="סגירה"');
  });
  it('a card names itself by its title; rows open with a chevron', () => {
    const html = renderToStaticMarkup(h(Card, { title: 'This week', caption: 'Each column: a day' }, h(Rows, null, h(Row, { name: 'Diary', hint: 'Day by day', onClick: () => {} }))));
    expect(html).toContain('k-card');
    expect(html).toMatch(/aria-labelledby="[^"]+"/);
    expect(html).toContain('k-chev');
  });
  it('a segmented control as tabs: one selected tab, panels named', () => {
    const html = renderToStaticMarkup(h(Segmented, { value: 'time', options: [{ id: 'overview', label: 'Overview' }, { id: 'time', label: 'Time' }], onChange: () => {}, label: 'Progress', role: 'tablist', idPrefix: 'ps' }));
    expect(html.match(/aria-selected="true"/g)).toHaveLength(1);
    expect(html).toContain('aria-controls="ps-panel-time"');
  });
  it('status pieces: a bar never shows a percentage as text, stats split by count, a dot has a word', () => {
    const bar = renderToStaticMarkup(h(Bar, { value: 0.66, label: 'To Level 3' }));
    expect(bar).not.toMatch(/>\s*\d+\s*%/);
    expect(renderToStaticMarkup(h(Stats, { items: [{ label: 'Minutes', value: 312 }, { label: 'Days', value: 5 }, { label: 'Streak', value: '9 bars' }] }))).toContain('k-stats-3');
    expect(renderToStaticMarkup(h(Dot, { ok: true }, 'Ready'))).toContain('Ready');
    expect(renderToStaticMarkup(h(Pill, null, 'Level 2'))).toContain('k-pill');
  });
});

describe('chart axes (§4.8)', () => {
  it('nice y ticks: 1 / 2 / 2.5 / 5 × 10ⁿ, the scale ends on the top tick', () => {
    expect(niceTicks(0, 46, 4)).toEqual([0, 20, 40]);
    const t = yTicks(0, 46, 120);
    expect(t[t.length - 1]).toBeGreaterThanOrEqual(46);
  });
  it('a date about every 70 px, the first and last always, anchored at the edges', () => {
    const idx = dateTickIdx(30, 300);
    expect(idx[0]).toBe(0);
    expect(idx[idx.length - 1]).toBe(29);
    expect(idx.length).toBeGreaterThanOrEqual(3);
    expect(idx.length).toBeLessThanOrEqual(5);
    expect(anchorOf(0, idx.length)).toBe('start');
    expect(anchorOf(idx.length - 1, idx.length)).toBe('end');
    // a week: every day fits at 340 px
    expect(dateTickIdx(7, 600)).toHaveLength(7);
  });
});
