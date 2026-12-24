// A hostile first-year beginner's review, 2026-12-24 (item 6): a new player's first takes are in free time and in quarters
// (drills/rubato.ts stageLog), and after a day of them the app said "Session 1", "not started" and "Your line starts today".
// The sweep: after any practised take, of any kind, no screen's words say that nothing was done.
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families, itemTargetBpm, levelDrills, levelProgress, specDrills } from '../src/engine/drills/plan';
import { newItem } from '../src/engine/drills/ladder';
import { withStageTake } from '../src/engine/drills/rubato';
import { keyLine, measure, rungHandTakes, shownStatus } from '../src/engine/drills/keyIndex';
import { keyMastery } from '../src/engine/analysis/keyMastery';
import { levelLadder } from '../src/engine/statusLadder';
import { rowBar } from '../src/engine/practice/rowBar';
import { drillFrame, topicCells } from '../src/engine/sessionFrame/drills';
import { courseView } from '../src/engine/progressView';
import { SessionFrame } from '../src/ui/session/SessionFrame';
import { nothingMeasured } from '../src/ui/Workout';
import type { Drill, ItemState, TakeMetrics } from '../src/engine/drills/types';

const DAY1 = Date.UTC(2026, 11, 23, 10);
const NOW = Date.UTC(2026, 11, 24, 10);
const iso = (t: number) => new Date(t).toISOString();
const take = (verdict: 'clean' | 'not') => ({ verdict }) as TakeMetrics;
type Kind = 'free, clean' | 'free, missed' | 'quarters' | 'notes shown' | 'timed, missed';
const KINDS: Kind[] = ['free, clean', 'free, missed', 'quarters', 'notes shown', 'timed, missed'];
function after(kind: Kind, d: Drill, at: number): ItemState {
  const st = newItem(d);
  if (kind === 'free, clean') return withStageTake(st, 'free', take('clean'), iso(at));
  if (kind === 'free, missed') return withStageTake(st, 'free', take('not'), iso(at));
  if (kind === 'quarters') return withStageTake(st, 'quarters', take('clean'), iso(at));
  if (kind === 'notes shown') return { ...st, last: iso(at), notesLog: [{ at: iso(at), v: 'clean' }] };
  return { ...st, takes: 1, last: iso(at), takeLog: [{ at: iso(at), ms: 20_000 }] };
}
const EMPTY = /not started|Not started|Your line starts today|לא התחלתם|הקו שלך מתחיל היום/;

describe('after any practised take no screen says nothing was done', () => {
  for (const id of ['scales', 'arpeggios', 'cadences'] as const) {
    const fam = families('piano').find((f) => f.id === id)!;
    const lv = fam.levels[0];
    for (const kind of KINDS)
      it(`${id}: a take ${kind}`, () => {
        const ds = levelDrills(lv, 'fifths-up').filter((d) => d.spec.key === 0);
        const items: Record<string, ItemState> = Object.fromEntries(ds.map((d, i) => [d.itemId, after(kind, d, DAY1 + i * 60_000)]));
        // the key card and the key strip
        const m = measure(ds, items, NOW);
        expect(keyLine(m, 'en')).not.toMatch(EMPTY);
        expect(keyLine(m, 'he')).not.toMatch(EMPTY);
        expect(shownStatus(m)).not.toBe('untried');
        expect(keyMastery(items, NOW)[0].cells[0].takes).toBeGreaterThan(0);
        expect([...rungHandTakes({ ...lv, keys: [0] }, items).values()].some((n) => n > 0)).toBe(true);
        // the topic row, the ladder's word, the course's areas
        expect(rowBar([{ level: 0, prog: levelProgress(lv, items, 'fifths-up') }], 0).started).toBe(true);
        expect(levelLadder({ ...lv, keys: [0] }, items, 'fifths-up').lit).toContain('learning');
        const view = courseView('keys', { items, vocalPassed: [], vocalTakes: [], now: NOW } as never);
        expect(view.areas.some((a) => a.status !== 'not-started' && a.status !== 'not-measured')).toBe(true);
        expect(nothingMeasured({ drillItems: items })).toBe(false);
        // the session frame the day after: session 2, a chart of the first, nothing "not started" where every cell was played
        const grid = topicCells({ ...lv, keys: [0] });
        const f = drillFrame({ module: 'topic', mode: 'entry', title: fam.title, scope: fam.title, grid, items, now: NOW });
        expect(f.session).toBe(2);
        expect(f.totals.sessions).toBe(1);
        for (const lang of ['en', 'he'] as const) {
          const html = renderToStaticMarkup(h(SessionFrame, { mode: 'entry', frame: f, lang, onBack: () => {} } as never)).replace(/<[^>]+>/g, ' ');
          expect(html, lang).not.toMatch(EMPTY);
          // (no discouraging zero for the free takes either)
          expect(html, lang).not.toMatch(/(^|\s)0%/);
        }
      });
  }
  it('a material with no take keeps its first-session words', () => {
    const lv = families('piano').find((f) => f.id === 'scales')!.levels[0];
    const f = drillFrame({ module: 'topic', mode: 'entry', title: lv.title, scope: lv.title, grid: topicCells(lv), items: {}, now: NOW });
    expect(f.session).toBe(1);
    expect(f.sessions).toHaveLength(0);
  });
  it('the measured record is not touched: no take at a tempo, no pass, the same readiness', () => {
    const d = specDrills(families('piano').find((f) => f.id === 'scales')!.levels[0], 0, 'fifths-up')[0];
    const st = after('free, clean', d, DAY1);
    expect(st.takes).toBe(0);
    expect(itemTargetBpm(d)).toBeGreaterThan(0);
    expect(measure([d], { [d.itemId]: st }, NOW).status).toBe('untried');
  });
});
