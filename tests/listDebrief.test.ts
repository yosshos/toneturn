// Engine unification wave 1 (SPEC-SESSION-FRAME §3.3): Licks and Encore end on the ONE session frame. A take as the
// summary keeps it (sumTakeOf): its tempo, its level target, its untimed stages without a tempo mark, the miss named; the
// frame (listCells + drillFrame) shows today's rise in the lead, the map of what was played and never a zero.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ListDebrief, exitLog, sumTakeOf } from '../src/ui/session/ListDebrief';
import { listCells } from '../src/engine/sessionFrame/drills';
import type { Drill, ItemState, TakeMetrics } from '../src/engine/drills/types';

const drill = { itemId: 'lick:min-arp:5', startBpm: 60, beats: 8, meter: 4, spec: { family: 'licks', key: 5 }, notes: [], title: { en: 'Minor arpeggio · F', he: 'ארפג׳יו מינורי · F' } } as unknown as Drill;
const st = (cleanBpm: number): ItemState => ({ itemId: drill.itemId, cleanBpm, goalBpm: cleanBpm || 60, takes: 0, passLog: [] }) as unknown as ItemState;
const m = (verdict: 'clean' | 'not', bpm: number): TakeMetrics => ({ verdict, bpm, accuracy: verdict === 'clean' ? 1 : 0.8, wrong: verdict === 'clean' ? 0 : 2, missing: 0, src: 'midi' }) as unknown as TakeMetrics;
const title = { en: 'Minor arpeggio · F', he: 'ארפג׳יו מינורי · F' };

describe('the session exit of Licks and Encore (the one frame)', () => {
  it('a take as the shared summary keeps it: tempo, before, target, miss line; untimed stages carry no tempo', () => {
    const t = sumTakeOf({ drill, m: m('clean', 92), bpm: 92, before: st(80), after: st(92), target: 120, title });
    expect(t).toMatchObject({ unit: drill.itemId, tempo: 92, clean: true, before: 80, acc: 1, target: 120 });
    expect(t.why).toBeUndefined();
    const miss = sumTakeOf({ drill, m: m('not', 96), bpm: 96, before: st(92), after: st(92), target: 120, title });
    expect(miss.clean).toBe(false);
    expect(miss.why?.en).toBeTruthy();
    expect(sumTakeOf({ drill, m: m('clean', 0), bpm: 60, before: st(0), after: st(0), target: 120, title, untimed: true }).tempo).toBe(0);
  });
  it('the map: one row per lick, one column per key played, the take\'s target', () => {
    const t1 = sumTakeOf({ drill, m: m('clean', 84), bpm: 84, before: st(76), after: st(84), target: 120, title });
    const g = listCells([t1, { ...t1, unit: 'lick:min-arp:7', title: { en: 'Minor arpeggio · G', he: 'ארפג׳יו מינורי · G' } }], {});
    expect(g.rows).toEqual(['Minor arpeggio']);
    expect(g.cols).toEqual(['F', 'G']);
    expect(g.cells[0].items[0].target).toBe(120);
  });
  for (const lang of ['en', 'he'] as const)
    it(`renders the shared EXIT: today's rise, the map, Done — no zero (${lang})`, () => {
      const log = exitLog('min-arp');
      log.since = Date.now() - 60_000;
      log.takes.push(sumTakeOf({ drill, m: m('not', 80), bpm: 80, before: st(76), after: st(76), target: 120, title }));
      log.takes.push(sumTakeOf({ drill, m: m('clean', 84), bpm: 84, before: st(76), after: st(84), target: 120, title }));
      log.xp = 6;
      const items = { [drill.itemId]: { ...st(84), takes: 2, history: [] } as unknown as ItemState };
      const html = renderToStaticMarkup(h(ListDebrief, { lang, title: { en: 'Minor arpeggio', he: 'ארפג׳יו מינורי' }, log, course: null, items, onDone: () => {}, module: 'lick' }));
      const text = html.replace(/<[^>]+>/g, ' ');
      expect(html).toContain('data-session-exit="lick"');
      expect(html).toContain('data-session-frame="exit"');
      expect(html).toContain('data-session-exit-done="1"');
      expect(text).toMatch(lang === 'en' ? /Today(&#x27;|')s result/ : /מה השתנה היום/);
      expect(text).toMatch(lang === 'en' ? /♩76\s*→\s*♩84/ : /♩76\s*←\s*♩84/);
      expect(text).not.toMatch(/(^|\s)(0 (clean|נקיים)|\+0|0%)(\s|$)/);
    });
});
