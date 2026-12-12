// Owner 2026-12-11 (SPEC-SESSION-FRAME): Licks and Encore end on the shared session exit — "Session done", the drills'
// summary block (engine/drills/sessionEnd.ts), one button back. A take as the summary keeps it (sumTakeOf): its tempo,
// its untimed stages without a tempo mark, the miss named, never a zero after real practice.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SessionExit, exitLog, sumTakeOf } from '../src/ui/SessionExit';
import type { Drill, ItemState, TakeMetrics } from '../src/engine/drills/types';

const drill = { itemId: 'lick:min-arp:5', startBpm: 60, beats: 8, meter: 4, spec: { family: 'licks', key: 5 }, notes: [], title: { en: 'Minor arpeggio · F', he: 'ארפג׳יו מינורי · F' } } as unknown as Drill;
const st = (cleanBpm: number): ItemState => ({ itemId: drill.itemId, cleanBpm, goalBpm: cleanBpm || 60, takes: 0, passLog: [] }) as unknown as ItemState;
const m = (verdict: 'clean' | 'not', bpm: number): TakeMetrics => ({ verdict, bpm, accuracy: verdict === 'clean' ? 1 : 0.8, wrong: verdict === 'clean' ? 0 : 2, missing: 0, src: 'midi' }) as unknown as TakeMetrics;
const title = { en: 'Minor arpeggio · F', he: 'ארפג׳יו מינורי · F' };

describe('the session exit of Licks and Encore', () => {
  it('a take as the shared summary keeps it: tempo, before, miss line; untimed stages carry no tempo', () => {
    const t = sumTakeOf({ drill, m: m('clean', 92), bpm: 92, before: st(80), after: st(92), target: 120, title });
    expect(t).toMatchObject({ unit: drill.itemId, tempo: 92, clean: true, before: 80, acc: 1 });
    expect(t.why).toBeUndefined();
    const miss = sumTakeOf({ drill, m: m('not', 96), bpm: 96, before: st(92), after: st(92), target: 120, title });
    expect(miss.clean).toBe(false);
    expect(miss.why?.en).toBeTruthy();
    expect(sumTakeOf({ drill, m: m('clean', 0), bpm: 60, before: st(0), after: st(0), target: 120, title, untimed: true }).tempo).toBe(0);
  });
  for (const lang of ['en', 'he'] as const)
    it(`renders "Session done", what rose, the takes and XP — no zero (${lang})`, () => {
      const log = exitLog('min-arp');
      log.takes.push(sumTakeOf({ drill, m: m('not', 80), bpm: 80, before: st(76), after: st(76), target: 120, title }));
      log.takes.push(sumTakeOf({ drill, m: m('clean', 84), bpm: 84, before: st(76), after: st(84), target: 120, title }));
      log.xp = 6;
      const html = renderToStaticMarkup(h(SessionExit, { lang, log, course: null, items: {}, onDone: () => {}, module: 'lick' }));
      const text = html.replace(/<[^>]+>/g, ' ');
      expect(html).toContain('data-session-exit="lick"');
      expect(text).toContain(lang === 'en' ? 'Session done' : 'סוף הסשן');
      expect(text).toMatch(/♩76\s*→\s*♩84/);
      expect(text).toContain('+6 XP');
      expect(text).not.toMatch(/(^|\s)0 (clean|נקיות)/);
    });
});
