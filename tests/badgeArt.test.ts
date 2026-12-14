// SPEC-BADGES §5.7 / §6.3 / B1 / B2 / B9: the disc (three tonal sheets, ink glyphs on lemon / teal / sky, pips), the
// shelf and the card rendered in both languages: no "x / y" or "x of y" outside names, no bar over 92 %, no metal
// words, no emoji.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BadgeDef, BadgeEval, EarnedBadge } from '../src/engine/badgeTypes';
import { BadgeDisc, FAMILY_HUE, glyphInk } from '../src/ui/BadgeDisc';
import { BadgeShelf } from '../src/ui/BadgeShelf';
import { BadgeCard } from '../src/ui/BadgeCard';
import { RecordsStrip } from '../src/ui/BadgeRecords';
import { contrast, INK, isYellow } from '../src/ui/paper/kit';

const def = (id: string, family: BadgeDef['family'], tiers: number[] | null = null, fact = '{item} · ♩{bpm} · {date}'): BadgeDef => ({
  id,
  slug: id.toLowerCase(),
  family,
  courses: 'all',
  hidden: false,
  tiers,
  value: () => null,
  name: { en: `Badge ${id}`, he: `תג ${id}` },
  fact: { en: fact, he: fact },
  feed: 'never',
  source: 'none',
});
const e = (d: BadgeDef, at: string, tier = 1): EarnedBadge => ({ key: `${d.id}${d.tiers ? `#${tier}` : ''}`, def: d, tier, of: Array.isArray(d.tiers) ? d.tiers.length : 1, at, fact: { item: 'Snare reading in 2/4, 3/4 and 6/8', bpm: 96, date: at } });

const metals = /Bronze|Silver|Gold|Diamond|Platinum|Master|ארד|כסף|זהב|יהלום|דרגה/;
/** B2: the rendered text with every [data-name] subtree removed. */
const visible = (html: string) =>
  html
    .replace(/<(span|bdi) data-name="">[^<]*<\/\1>/g, '')
    .replace(/aria-label="[^"]*"/g, '')
    .replace(/<[^>]+>/g, ' ');

describe('the disc', () => {
  it('three sheets, a glyph, pips only for tiered badges', () => {
    const one = renderToStaticMarkup(h(BadgeDisc, { family: 'F', size: 64 }));
    expect((one.match(/class="bdg-sheet/g) ?? []).length).toBe(3);
    expect(one).not.toContain('bdg-pips');
    const tiered = renderToStaticMarkup(h(BadgeDisc, { family: 'P', tier: 2, of: 4 }));
    expect((tiered.match(/bdg-pip on/g) ?? []).length).toBe(2);
    expect((tiered.match(/class="bdg-pip"/g) ?? []).length).toBe(1); // the next tier, outlined
  });
  it('ink glyphs on lemon, teal and sky; every glyph reads on its sheet', () => {
    for (const f of ['F', 'P', 'C'] as const) expect(glyphInk(FAMILY_HUE[f])).toBe(INK);
    for (const hue of Object.values(FAMILY_HUE)) expect(contrast(glyphInk(hue), hue)).toBeGreaterThanOrEqual(3);
  });
  it('no pale yellow sheet behind a glyph (only the full lemon carries one)', () => {
    const html = renderToStaticMarkup(h(BadgeDisc, { family: 'F' }));
    const fills = [...html.matchAll(/fill="(#[0-9a-f]{6})"/g)].map((m) => m[1]);
    for (const c of fills) if (c !== '#ffd43b') expect(isYellow(c), c).toBe(false);
  });
});

describe('shelf, records and card (B1, B2, B9)', () => {
  const P02 = def('P02', 'P', [3, 12, 26, 52], '{n} weeks · {date}');
  const F04 = def('F04', 'F');
  const ev: BadgeEval = {
    earned: [e(F04, '2026-11-20T10:00:00Z'), { ...e(P02, '2026-11-25T10:00:00Z'), fact: { n: 3, date: '2026-11-25T10:00:00Z' } }],
    next: [{ def: P02, tier: 2, remains: { n: 9, unit: 'weeks' }, into: 0.99 }],
    records: { longestStreak: { n: 12, at: '2026-11-25' }, bestWeek: { ms: 5 * 3600000, week: '2026-11-23' }, fastest: [{ item: 'C major scale', family: 'scales', bpm: 120 }], kit: [], rush: 0 },
    closedMonths: [],
  };
  const log = { F04: '2026-11-20T10:00:00Z', 'P02#1': '2026-11-25T10:00:00Z' };
  for (const lang of ['en', 'he'] as const) {
    it(`renders in ${lang} without counters, metals or emoji`, () => {
      const html = renderToStaticMarkup(h(BadgeShelf, { lang, log, ev, course: 'keys', courses: ['keys'] }));
      const text = visible(html);
      expect(text).not.toMatch(/\d+\s*\/\s*\d+/);
      expect(text).not.toMatch(/\d+\s*(of|מתוך)\s*\d+/);
      expect(text).not.toMatch(metals);
      expect(html).not.toMatch(/\p{Extended_Pictographic}/u);
      // the bar is capped at 92 %
      for (const m of html.matchAll(/width:(\d+)%/g)) expect(Number(m[1])).toBeLessThanOrEqual(92);
      // names are marked, so "2/4" inside a name passes
      expect(html).toContain('data-name');
      expect(html).toContain(lang === 'en' ? 'Records' : 'שיאים');
      const card = renderToStaticMarkup(h(BadgeCard, { badge: ev.earned[1], also: [ev.earned[0]], lang, onDone: () => {} }));
      expect(card).toContain('role="dialog"');
      expect(card).toContain('aria-modal="true"');
      expect(visible(card)).not.toMatch(metals);
      expect(card).not.toMatch(/New badge|Nice!|\p{Extended_Pictographic}/u);
    });
  }
  it('a counter inside a name is not data-name free text (B2 fixture "4 / 645" fails)', () => {
    expect(visible('<span>4 / 645</span>')).toMatch(/\d+\s*\/\s*\d+/);
    expect(visible('<span data-name="">Snare reading in 2/4</span>')).not.toMatch(/\d+\s*\/\s*\d+/);
  });
  it('the empty shelf: one line and one button, no records strip without records', () => {
    const html = renderToStaticMarkup(h(BadgeShelf, { lang: 'en', log: {}, ev: null, course: 'keys', courses: ['keys'], onStart: () => {} }));
    expect(html).toContain('Your first badges come with your first exercises.');
    expect(html).toContain('Start practising');
    expect(renderToStaticMarkup(h(RecordsStrip, { records: { fastest: [], kit: [] }, lang: 'en' }))).toBe('');
  });
});
