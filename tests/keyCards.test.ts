// Owner 2026-12-13 (By key cards: colours and dots unclear): 3 card states, 5 fixed dot slots in CORE order on every card
// (a faint dash where the row has nothing at this level), 3 dot fills from the one pass rule, and a legend under the grid.
import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { families, itemTargetBpm } from '../src/engine/drills/plan';
import { buildKeyIndex, cleanAt, type KeyEntry } from '../src/engine/drills/keyIndex';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { CORE, KeyCardLegend, KeyGrid, keyCardView, slotsText } from '../src/ui/PracticeKeys';
import type { Drill, DrillSettings, ItemState } from '../src/engine/drills/types';
import type { FacetRole } from '../src/engine/drills/keyFacet';

const fams = families('piano');
const idx = buildKeyIndex(fams, 'fifths-up');
const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as unknown as DrillSettings;

/** An item played (2 takes, under the target) or closed by the one rule (as topTiers / harrisHS close an item). */
function played(d: Drill, how: 'tried' | 'closed'): ItemState {
  const bpm = Math.ceil(itemTargetBpm(d));
  if (how === 'tried') return { itemId: d.itemId, family: d.spec.family, key: 0, hands: d.spec.hands, cleanBpm: Math.round(bpm * 0.7), goalBpm: bpm, streak: 0, fails: 1, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 0.9 }, takes: 2, last: '2026-12-12T10:00:00Z', history: [], passLog: [], activeMs: 90000 } as unknown as ItemState;
  return { itemId: d.itemId, family: d.spec.family, key: 0, hands: d.spec.hands, cleanBpm: bpm, goalBpm: bpm, streak: 3, fails: 0, ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 }, takes: 3, last: '2026-11-02T10:00:00Z', history: [], passLog: ['2026-11-01T10:00:00Z', '2026-11-01T11:00:00Z', '2026-11-02T10:00:00Z'].map((at) => ({ at, bpm })), activeMs: 240000 } as unknown as ItemState;
}

describe('keyCardView: 3 states, fixed slots', () => {
  it('every key and tab has exactly CORE.length slots, in CORE order', () => {
    for (const root of Object.keys(idx.pages).map(Number))
      for (const g of ['major', 'minor'] as const) {
        const v = keyCardView(idx.pages[root][g], {});
        expect(v.slots.map((x) => x.role)).toEqual(CORE);
        expect(v.card).toBe('none');
      }
  });

  it('a row with no content is a dash; a played row is in progress; a row all closed is passed', () => {
    const rows = idx.pages[0].major;
    const scale = (rows.scale ?? []) as KeyEntry[];
    const items: Record<string, ItemState> = {};
    for (const d of scale.flatMap((e) => e.drills)) items[d.itemId] = played(d, 'closed');
    const someArp = (rows.arpeggio ?? [])[0]?.drills[0];
    if (someArp) items[someArp.itemId] = played(someArp, 'tried');
    // (the fixture's closed items really are closed by the one rule)
    expect(scale.flatMap((e) => e.drills).every((d) => cleanAt(items[d.itemId], d))).toBe(true);
    const v = keyCardView({ ...rows, cadence: [] }, items);
    const by = Object.fromEntries(v.slots.map((x) => [x.role, x.state])) as Record<FacetRole, string>;
    expect(by.scale).toBe('passed');
    if (someArp) expect(by.arpeggio).toBe('progress');
    expect(by.cadence).toBe('empty');
    expect(v.card).toBe('progress');
    expect(slotsText(v.slots, 'en')).toMatch(/^Scales: passed at your level; Arpeggios: (in progress|not started); Cadences: nothing at your level/);
  });

  it('with the key matrix: the cells at the player’s level decide (closed = passed), a row with no cell there is a dash', () => {
    const rows = idx.pages[0].major;
    const scaleIds = (rows.scale ?? []).map((e) => e.level);
    const cells = [{ rung: scaleIds[0].id, need: { s: 2 as const, share: 1, last: '' } }];
    const v = keyCardView(rows, {}, cells);
    expect(v.slots[0]).toEqual({ role: 'scale', state: 'passed' });
    for (const x of v.slots.slice(1)) expect(x.state).toBe('empty');
    expect(v.card).toBe('passed');
    // the real matrix at tier 1: no arpeggio rung at that level — its slot is a dash, the others are there
    const real = keyMatrix(fams, 1, {}, { groups: ['major'] }).filter((c) => c.root === 9 && c.group === 'major');
    const r = keyCardView(idx.pages[9].major, {}, real);
    expect(r.slots.map((x) => x.state)).toEqual(['none', 'empty', 'none', 'none', 'none']);
    expect(r.card).toBe('none');
  });
});

describe('KeyGrid renders the same number of dot slots on every card, and the legend', () => {
  const items: Record<string, ItemState> = {};
  // real-looking progress: C major scales closed, G major half played, nothing elsewhere
  for (const d of (idx.pages[0].major.scale ?? []).flatMap((e) => e.drills)) items[d.itemId] = played(d, 'closed');
  for (const d of (idx.pages[7].major.arpeggio ?? []).slice(0, 1).flatMap((e) => e.drills)) items[d.itemId] = played(d, 'tried');
  const cellsList = keyMatrix(fams, 1, items, { groups: ['major'] });

  for (const lang of ['en', 'he'] as const)
    it(lang, () => {
      const html = renderToStaticMarkup(createElement(KeyGrid, { idx, items, lang, ds, group: 'major', onGroup: () => {}, onKey: () => {}, general: null, matrix: { cells: cellsList.length, closed: 0, minutesLeft: 0, byKey: [], byRung: [], cellsList, perDay: 10, days: null } }));
      const cards = html.match(/data-key-card="\d+"/g) ?? [];
      expect(cards.length).toBe(12);
      const slots = [...html.matchAll(/data-kc-slots="(\d+)"/g)].map((m) => Number(m[1]));
      expect(slots.length).toBe(12);
      for (const n of slots) expect(n).toBe(CORE.length);
      expect((html.match(/data-kc-slot="/g) ?? []).length).toBe(12 * CORE.length);
      // only the 3 card states
      for (const m of html.matchAll(/class="key-card st-(\w+)/g)) expect(['none', 'progress', 'passed']).toContain(m[1]);
      expect(html).toContain('data-kc-legend="1"');
      // the old hint ("control and dynamics") is gone; the legend names the real rows, in English
      expect(html).not.toMatch(/dynamics|דינמיקה/);
      expect(html).toContain('Scales · Arpeggios · Cadences · Patterns · Control');
    });
});

describe('the legend', () => {
  it('names the 3 card colours and the 3 dot fills + the dash, in he and en', () => {
    const en = renderToStaticMarkup(createElement(KeyCardLegend, { lang: 'en' }));
    for (const w of ['Card:', 'not started', 'in progress', 'passed at your level', 'nothing at your level', 'Dots, in order:']) expect(en).toContain(w);
    const he = renderToStaticMarkup(createElement(KeyCardLegend, { lang: 'he' }));
    for (const w of ['כרטיס:', 'לא התחלתם', 'בתהליך', 'עבר ברמה שלכם', 'אין ברמה שלכם', '<bdi dir="ltr"']) expect(he).toContain(w);
  });
});
