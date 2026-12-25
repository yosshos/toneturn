// Owner 2026-12-25: an area stays at the lowest of its sub-areas, and the page says which one holds it. "Technique: Level 0" beside
// "Scales: Level 7" read as a fault. A sub-area not checked yet is named as that, never as a zero.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'fs';
import '../src/engine/topics';
import { areaHold, rowHold } from '../src/engine/areaHold';
import { AreaLine } from '../src/ui/SkillMap';
import { HeldBack } from '../src/ui/HeldBack';
import { SubName } from '../src/ui/AxisName';
import { registerProgressStores } from '../src/ui/courseProgress';
import { axisReaders, axisStoreRow, mergeAxisRows } from '../src/storage/axisRows';
import { courseView, type AreaRow } from '../src/engine/progressView';

const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const row = (subs: Record<string, number>): AreaRow => {
  const t = Math.min(...Object.values(subs));
  const rows = mergeAxisRows({}, axisStoreRow('keys', { placedTier: { technique: { t, src: 'test', at: '2026-12-01T10:00:00.000Z', subs } } } as never)) as never;
  const ax = axisReaders(rows);
  registerProgressStores({ axis: ax, earTrials: ax, earRounds: ax, levelUps: ax, improv: ax, track: 'jazz', tracks: ['jazz'] } as never);
  return courseView('keys', { items: {}, axis: ax, track: 'jazz' } as never).areas.find((a) => a.area === 'technique')!;
};

describe('which sub-area holds an area', () => {
  it('the lowest ones while another stands higher; none when they are level', () => {
    expect(areaHold(0, [{ id: 'scales', level: 7 }, { id: 'fingers', level: 0 }, { id: 'hands', level: 0 }])).toEqual({ kind: 'low', ids: ['fingers', 'hands'] });
    expect(areaHold(4, [{ id: 'scales', level: 4 }, { id: 'fingers', level: 4 }])).toBeNull();
    expect(areaHold(null, [{ id: 'scales', level: 4 }])).toBeNull();
  });
  it('one not checked yet is never named as low', () => {
    expect(areaHold(0, [{ id: 'scales', level: 7 }, { id: 'fingers', level: 0 }, { id: 'hands', level: null }])).toEqual({ kind: 'low', ids: ['fingers'] });
    expect(areaHold(2, [{ id: 'scales', level: 7 }, { id: 'hands', level: null }])).toEqual({ kind: 'unchecked', ids: ['hands'] });
  });
  it("Progress says it beside the area's level, in both languages", () => {
    const a = row({ scales: 7, arpeggios: 6, fingers: 1, hands: 1 });
    expect(rowHold(a)).toEqual({ kind: 'low', ids: ['fingers', 'hands'] });
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(h(AreaLine, { a, lang }));
      const line = /<p[^>]*data-held-back="fingers hands"[\s\S]*?<\/p>/.exec(html)?.[0] ?? '';
      expect(text(line)).toMatch(lang === 'en' ? /^Fingers and .+ hold it back$/ : /^מה מעכב: Fingers ו־/);
      expect((line.match(/<bdi/g) ?? []).length).toBe(2);
    }
    expect(renderToStaticMarkup(h(AreaLine, { a: row({ scales: 4, arpeggios: 4, fingers: 4, hands: 4 }), lang: 'en' }))).not.toContain('data-held-back');
  });
  it('in a Hebrew line the English names are joined outside their isolates, and the rest is counted', () => {
    const he = (ids: string[]) => renderToStaticMarkup(h(HeldBack, { hold: { kind: 'low', ids }, name: (sub: string) => h(SubName, { sub, lang: 'he' }), lang: 'he' }));
    expect(text(he(['fingers', 'hands']))).toBe('מה מעכב: Fingers ו־Hands apart');
    expect(text(he(['scales', 'arpeggios', 'fingers', 'hands']))).toBe('מה מעכב: Scales, Arpeggios ועוד 2');
    for (const m of he(['fingers', 'hands']).matchAll(/<bdi[^>]*>([^<]*)<\/bdi>/g)) expect(m[1]).not.toMatch(/,| ו/);
  });
  it("the level test's result says it under the area's level", () => {
    const src = readFileSync('src/ui/Drills.tsx', 'utf8');
    const result = src.slice(src.indexOf('function LevelTestResultView'));
    expect(result.slice(0, result.indexOf('const legend'))).toMatch(/<HeldBack hold=\{areaHold\(a\.t,/);
  });
});
