// The workout map (owner 2026-12-20, docs/mockups/workout-map.html): one 44 px line at the top of every workout screen
// (mini bar of the blocks by minutes, area · sub-area, the block clock, a chevron) that opens a panel (numbered areas,
// done / now / next sub-area chips, minutes, the total, a legend). It replaces the old strip and the between-blocks bar.
import { readFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { mapTotals, subNow, WorkoutMap, type MapBlock } from '../src/ui/WorkoutMap';
import { blockSubNames } from '../src/ui/Workout';

const BLOCKS: MapBlock[] = [
  { id: 't', area: 'Technique', subs: ['Scales', 'Arpeggios'], minutes: 6 },
  { id: 'h', area: 'Harmony', subs: ['Building chords', 'Connecting chords'], minutes: 6 },
  { id: 'e', area: 'By ear', subs: ['Melody by ear', 'Transposition'], minutes: 7 },
  { id: 's', area: 'Sight-reading', subs: ['Sight-reading'], minutes: 5 },
  { id: 'i', area: 'Improvisation', subs: ['Lines', 'Vocabulary'], minutes: 6 },
  { id: 'r', area: 'Repertoire', subs: ['Minuet in G'], minutes: 8 },
];
const map = (o: Partial<Parameters<typeof WorkoutMap>[0]> = {}) => renderToStaticMarkup(h(WorkoutMap, { lang: 'en', blocks: BLOCKS, at: 2, used: 0.4, ...o }));

describe('collapsed: one line', () => {
  it('mid-session: the mini bar by minutes (done / now / next), area · sub-area, the clock, closed', () => {
    const html = map({ leftMs: () => 252_000, plannedMs: 420_000 });
    expect(html).toContain('data-wm="on"');
    expect(html).toContain('data-wm-open="0"');
    expect(html).toContain('aria-expanded="false"');
    expect(html.match(/<i class="done" style="flex-grow:6/g)).toHaveLength(2);
    expect(html).toMatch(/<i class="cur" style="flex-grow:7;--used:40%"/);
    expect(html).toContain('<bdi>By ear</bdi>');
    expect(html).toContain('<bdi>Melody by ear</bdi>');
    expect(html).toContain('4:12');
    expect(html).not.toContain('data-wm-panel');
  });
  it('the end: "Workout done" and the total, no clock', () => {
    const html = map({ at: BLOCKS.length });
    expect(html).toContain('data-wm="end"');
    expect(html).toContain('Workout done');
    expect(html).toContain('<bdi dir="ltr">38</bdi> min');
    expect(html).not.toContain('data-wm-time');
    expect(html.match(/<i class="done"/g)).toHaveLength(6);
  });
});

describe('open: the panel', () => {
  it('numbered areas, sub-area chips done / now / next, minutes, total and a legend', () => {
    const html = map({ defaultOpen: true, leftMs: () => 252_000, plannedMs: 420_000 });
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('data-wm-panel="1"');
    expect(html).toContain('data-wm-scrim="1"');
    expect(html.match(/data-wm-block="done"/g)).toHaveLength(2);
    expect(html.match(/data-wm-block="cur"/g)).toHaveLength(1);
    expect(html.match(/data-wm-block="next"/g)).toHaveLength(3);
    // block 3 is 40 % in: its first sub-area is now, the second next; the blocks before are done
    expect(html).toMatch(/data-wm-sub="cur"><svg[^>]*>.*?<bdi>Melody by ear<\/bdi>/);
    expect(html).toMatch(/data-wm-sub="next"><svg[^>]*>.*?<bdi>Transposition<\/bdi>/);
    expect(html.match(/data-wm-sub="done"/g)).toHaveLength(4);
    expect(html).toContain('<bdi dir="ltr">4:12</bdi> left');
    expect(html).toContain('<bdi dir="ltr">15</bdi> of <bdi dir="ltr">38</bdi> min');
    for (const k of ['done', 'cur', 'next', 'bar']) expect(html).toContain(`data-wm-key="${k}"`);
    expect(html).toContain('Bar: by minutes');
  });
  it('first block: no "Done" in the legend; the end: only Done and the bar', () => {
    expect(map({ at: 0, used: 0, defaultOpen: true })).not.toContain('data-wm-key="done"');
    const end = map({ at: BLOCKS.length, defaultOpen: true });
    expect(end).toContain('data-wm-key="done"');
    expect(end).not.toContain('data-wm-key="cur"');
  });
  it('Hebrew: English area names in their own isolates, the legend in Hebrew', () => {
    const html = map({ lang: 'he', defaultOpen: true });
    expect(html).toContain('<bdi>Technique</bdi>');
    for (const w of ['האימון של היום', 'בוצע', 'עכשיו', 'בהמשך', 'הפס: לפי דקות']) expect(html).toContain(w);
  });
  it('totals and the sub-area now', () => {
    expect(mapTotals(BLOCKS, 2, 0.4)).toEqual({ used: 15, total: 38 });
    expect(mapTotals(BLOCKS, 6, 0)).toEqual({ used: 38, total: 38 });
    expect([subNow(2, 0), subNow(2, 0.49), subNow(2, 0.5), subNow(2, 1), subNow(1, 0.9)]).toEqual([0, 0, 1, 1, 0]);
  });
});

describe('a block\'s sub-areas', () => {
  it('a block without a sub-line has none; a topic block names its topic', () => {
    expect(blockSubNames({ kind: 'practice' } as never, 'en')).toEqual([]);
    expect(blockSubNames({ kind: 'topic', topic: 'intervals-all', level: 1 } as never, 'en')).toHaveLength(1);
  });
});

describe('one display: the old strip and the between-blocks bar are gone', () => {
  it('no WorkoutStrip, BlockBar, wk-strip, wk-bar or wk-seg anywhere', () => {
    const files = ['src/ui/App.tsx', 'src/ui/Workout.tsx', 'src/ui/handoff.tsx', 'src/todayplan.css'].map((f) => readFileSync(f, 'utf8')).join('\n');
    expect(files).not.toMatch(/WorkoutStrip|BlockBar|wk-strip|\.wk-bar|wk-seg|has-wk-strip/);
    expect(readFileSync('src/ui/Workout.tsx', 'utf8').match(/<WorkoutMap\b/g)?.length).toBeGreaterThanOrEqual(4);
    expect(readFileSync('src/ui/App.tsx', 'utf8')).toContain('<WorkoutMap');
  });
});
