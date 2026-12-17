// SPEC-SESSION-FRAME chunk 3: the drills adapter (By key + By topic) in the one frame. The map's cells (By key: the key
// ladder's sub-areas × hands; By topic: the level's specs × keys), readiness replayed per session from the items' own
// records (A3 rises on each axis, A9 sessions not days, never falls), today's result from the session's takes (the
// challenge segment, never a zero: A4), and the Hebrew lines (every tempo, range and English name its own isolate).
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { keySessionLadder } from '../src/engine/drills/stages';
import type { ItemState } from '../src/engine/drills/types';
import type { DrillSumTake } from '../src/engine/drills/sessionEnd';
import { cellReadiness, drillFrame, keyCells, keyPlanLead, keySessionSub, keyTitle, replayDrillSessions, topicCells } from '../src/engine/sessionFrame/drills';
import { isPianoSub } from '../src/engine/subAreas';
import { frameHeadline } from '../src/engine/sessionFrame/model';
import { SessionFrame } from '../src/ui/session/SessionFrame';

const NOW = Date.UTC(2026, 11, 13, 10);
const H = 3_600_000;
const A = 9;
const fam = keySessionLadder(families('piano'), A, 'major', 3, {}, { instrument: 'piano', now: NOW })!;
const grid = keyCells(fam);
const title = keyTitle(A, false);
const scope = { en: `${title.en} at level target`, he: `${title.he} ביעד הרמה` };

/** An item with clean tempi at the given times (history + a take per point). */
function item(id: string, pts: [number, number][]): ItemState {
  return {
    itemId: id,
    family: id.split(':')[0],
    key: A,
    hands: 'R',
    cleanBpm: Math.max(0, ...pts.map((p) => p[1])),
    goalBpm: 60,
    streak: 0,
    fails: 0,
    ewma: { cv: 0, sd: 0, vsd: 0, hands: 0, acc: 1 },
    takes: pts.length,
    last: new Date(pts[pts.length - 1]?.[0] ?? NOW).toISOString(),
    history: pts.filter((p) => p[1] > 0).map(([at, bpm]) => ({ at: new Date(at).toISOString(), bpm, cv: 0 })),
    takeLog: pts.map(([at]) => ({ at: new Date(at).toISOString(), ms: 60_000 })),
  } as ItemState;
}
const ids = grid.cells.flatMap((c) => c.items.map((i) => i.id));
const [i0, i1, i2] = [ids[0], ids[1], ids[2]];
const target = (id: string) => grid.cells.flatMap((c) => c.items).find((x) => x.id === id)!.target;
let n = 0;
const take = (unit: string, tempo: number, o: Partial<DrillSumTake> = {}): DrillSumTake => ({ at: new Date(NOW + ++n * 30_000).toISOString(), durMs: 20_000, src: 'midi', unit, tempo, clean: true, acc: 1, title: { en: 'A major scale · 1 oct · RH', he: 'סולם A מז׳ור · אוקטבה · ימין' }, before: 0, ...o });

describe('the cells', () => {
  it('By key: every ladder item in exactly one cell, rows = sub-areas, columns = hands that occur', () => {
    const all = grid.cells.flatMap((c) => c.items.map((i) => i.id));
    expect(new Set(all).size).toBe(all.length);
    expect(grid.rows.length).toBeGreaterThan(3);
    expect(grid.cols.every((c) => ['R', 'L', 'RL'].includes(c))).toBe(true);
    for (const c of grid.cells) expect(grid.rows).toContain(c.row);
    // English area names, short ("Scales", not "Technique · scales")
    expect(grid.rowLabels[0].en).toBe('Scales');
    expect(grid.rowLabels.every((l) => !l.en.includes(' · '))).toBe(true);
  });
  it('By topic: the level\'s specs × its keys in the circle of fifths (C first, then G, D …)', () => {
    const scales = families('piano').find((f) => f.id === 'scales')!;
    const t = topicCells(scales.levels[0]);
    expect(t.cols.slice(0, 3)).toEqual(['C', 'G', 'D']);
    expect(t.cells.length).toBe(t.rows.length * t.cols.length);
  });
});

describe('readiness per session (§2.1, A3, A9)', () => {
  it('A9: two sessions on one day (≥ 2 h apart) are two points; the series never falls', () => {
    const items = { [i0]: item(i0, [[NOW - 5 * H, 40], [NOW - 2 * H, 50]]), [i1]: item(i1, [[NOW - 2 * H + 60_000, 30]]) };
    const r = replayDrillSessions(grid.cells, items);
    expect(r.sessions.length).toBe(2);
    for (let k = 1; k < r.sessions.length; k++) expect(r.sessions[k].ready).toBeGreaterThanOrEqual(r.sessions[k - 1].ready);
  });
  it('A3: a new unit, a tempo rise, a unit reaching its target each raise readiness', () => {
    const base = { [i0]: item(i0, [[NOW - 50 * H, 40]]) };
    const r0 = cellReadiness(grid.cells, (id) => base[id]?.cleanBpm ?? 0);
    const added = cellReadiness(grid.cells, (id) => (id === i1 ? 30 : (base[id]?.cleanBpm ?? 0)));
    const faster = cellReadiness(grid.cells, (id) => (id === i0 ? 50 : 0));
    const reached = cellReadiness(grid.cells, (id) => (id === i0 ? target(i0) : 0));
    expect(added).toBeGreaterThan(r0);
    expect(faster).toBeGreaterThan(r0);
    expect(reached).toBeGreaterThan(faster);
    // 100 % only when every cell is at its target
    expect(cellReadiness(grid.cells, (id) => target(id))).toBe(1);
    expect(cellReadiness(grid.cells, (id) => (id === i2 ? 0 : target(id)))).toBeLessThanOrEqual(0.99);
  });
});

describe('ENTRY and EXIT', () => {
  const past = { [i0]: item(i0, [[NOW - 80 * H, 40], [NOW - 30 * H, 46]]) };
  const since = NOW;
  const after = { ...past, [i0]: item(i0, [[NOW - 80 * H, 40], [NOW - 30 * H, 46], [NOW + 60_000, 52]]), [i1]: item(i1, [[NOW + 90_000, 30]]) };
  const takes = [take(i0, 52, { before: 46 }), take(i1, 30), take(i1, 32, { clean: false, acc: 0.7 })];
  const entry = drillFrame({ module: 'key', mode: 'entry', title, scope, grid, items: past, now: NOW, plan: { text: { en: 'A major scale · then 2 more exercises', he: 'סולם A מז׳ור · ועוד 2 תרגילים' }, brief: { en: 'Key session · 26 min', he: 'סשן סולם · 26 דק׳' } }, focus: [i0] });
  const exit = drillFrame({ module: 'key', mode: 'exit', title, scope, grid, items: after, now: NOW + 10 * 60_000, takes, since, focus: [i0] });

  it('ENTRY: the past sessions, today\'s slot, the plan cell outlined; EXIT: today\'s point added, the moved cells marked', () => {
    expect(entry.sessions.length).toBe(2);
    expect(entry.session).toBe(3);
    expect(entry.units.filter((u) => u.today === 'focus').length).toBe(1);
    expect(exit.sessions.length).toBe(3);
    expect(exit.session).toBe(3);
    expect(exit.sessions[2].ready).toBeGreaterThan(exit.sessions[1].ready);
    expect(exit.units.some((u) => u.today === 'new' || u.today === 'up')).toBe(true);
    // A11-style: ENTRY's last point is the readiness of the material as it stood (one metric)
    expect(entry.sessions[1].ready).toBeCloseTo(cellReadiness(grid.cells, (id) => past[id]?.cleanBpm ?? 0), 6);
  });

  it('EXIT headline: the tempo rise with its item, the new item; the challenge segment only for a clean challenge', () => {
    const he = frameHeadline(exit.today!, 'he', { noun: 'items' });
    const en = frameHeadline(exit.today!, 'en', { noun: 'items' });
    expect(en.join(' · ')).toMatch(/♩46 → ♩52/);
    expect(he.join(' · ')).toMatch(/♩46 ← ♩52/);
    const chal = drillFrame({ module: 'key', mode: 'exit', title, scope, grid, items: after, now: NOW, takes: [...takes, take(i0, 52, { chal: true })], since });
    expect(frameHeadline(chal.today!, 'en', { noun: 'items' })).toContain('challenge passed');
    const missed = drillFrame({ module: 'key', mode: 'exit', title, scope, grid, items: after, now: NOW, takes: [...takes, take(i0, 60, { chal: true, clean: false })], since });
    expect(frameHeadline(missed.today!, 'en', { noun: 'items' })).not.toContain('challenge passed');
  });

  it('A4: no zero on the face after real practice (he + en), the headline never empty', () => {
    // a session that changed nothing timed: the fallback names what it did
    const stall = drillFrame({ module: 'key', mode: 'exit', title, scope, grid, items: past, now: NOW, takes: [take(i0, 0, { before: 46 })], since });
    for (const f of [exit, stall])
      for (const lang of ['en', 'he'] as const) {
        expect(frameHeadline(f.today!, lang, { noun: 'items' }).join('').length).toBeGreaterThan(0);
        const text = renderToStaticMarkup(h(SessionFrame, { mode: 'exit', frame: f, lang, onBack: () => {}, onDone: () => {} })).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]+>/g, ' ');
        expect(text).not.toMatch(/(^|[^\d])0 ?%|\+0\b|(^|[^\d])0 (clean|min|נקיים|דק׳)/);
      }
  });

  it('Hebrew: every tempo, range and English name is its own isolate; no isolate holds a list', () => {
    for (const f of [entry, exit]) {
      const html = renderToStaticMarkup(h(SessionFrame, { mode: f.mode, frame: f, lang: 'he', onBack: () => {}, onStart: () => {}, onDone: () => {} })).replace(/<svg[\s\S]*?<\/svg>/g, ' ');
      const outside = html.replace(/<bdi[^>]*>.*?<\/bdi>/g, ' ').replace(/<[^>]+>/g, ' ');
      expect(outside.match(/[A-Za-z♩][A-Za-z♭♯]*/g) ?? [], f.mode).toEqual([]);
      const isolates = [...html.matchAll(/<bdi[^>]*>(.*?)<\/bdi>/g)].map((m) => m[1]);
      for (const x of isolates) expect(x, `isolate "${x}"`).not.toMatch(/[,;]/);
    }
  });
});

// Owner Q5 2026-12-14: the numbered plan (approved 12-13) is back as a short list under the frame's one plan line — in the
// frame's own Lead (one layer), names only, the closer last. Owner 2026-12-14: the Hebrew map rows read the sub-areas'
// Hebrew names.
describe('the plan list under the plan line (Q5)', () => {
  const r = (kind: 'warm' | 'set' | 'short' | 'fresh' | 'closer' | 'closing', en: string, he: string) => ({ kind, title: { en, he } });
  const rows = [r('warm', 'Warm-up scale', 'סולם חימום'), r('set', 'A major scale', 'סולם A מז׳ור'), r('set', 'Broken triads', 'משולשים שבורים'), r('fresh', 'Read 8 new bars', 'לקרוא 8 תיבות חדשות'), r('closer', 'Improvise: modal vamp', 'לאלתר: ואמפ מודאלי'), r('closing', 'Back to the scale, faster', 'חזרה לסולם, מהר יותר')];
  const first = { en: 'First', he: 'ראשון' };

  it('one step per exercise the line counts: the lead first, the closer last; no warm-up, no closing', () => {
    const p = keyPlanLead(rows, first);
    expect(p.text.en).toBe('A major scale · then 2 more exercises, then improvise');
    expect(p.text.he).toBe('סולם A מז׳ור · ועוד 2 תרגילים, ואז אלתור');
    // the session's length is the header's subtitle, not a small line under the list
    expect(p.brief.en).toBe('');
    expect(keySessionSub(3, 26)).toEqual({ en: 'Session 3 · 26 min', he: 'סשן 3 · 26 דק׳' });
    expect(p.steps.map((s) => s.en)).toEqual(['A major scale', 'Broken triads', 'Read 8 new bars', 'Improvise: modal vamp']);
    expect(p.steps.map((s) => s.he).at(-1)).toBe('לאלתר: ואמפ מודאלי');
    // the closer is last even when the plan lists it before another exercise
    const shuffled = keyPlanLead([rows[1], rows[4], rows[2]], first);
    expect(shuffled.steps.map((s) => s.en)).toEqual(['A major scale', 'Broken triads', 'Improvise: modal vamp']);
  });

  it('a plan of one exercise has no list (it would repeat the line); no plan: the first take names it', () => {
    expect(keyPlanLead([rows[1], rows[5]], first).steps).toEqual([]);
    expect(keyPlanLead([], first)).toMatchObject({ text: first, steps: [] });
  });

  it('ENTRY renders the steps numbered under the plan line, each name its own text (he + en), no duration', () => {
    const p = keyPlanLead(rows, first);
    const f = drillFrame({ module: 'key', mode: 'entry', title, scope, grid, items: {}, now: NOW, plan: p });
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(h(SessionFrame, { mode: 'entry', frame: f, lang, onBack: () => {}, onStart: () => {} })).replace(/<svg[\s\S]*?<\/svg>/g, ' ');
      const ol = /<ol class="sf-steps"[^>]*>(.*?)<\/ol>/.exec(html)?.[1] ?? '';
      const items = [...ol.matchAll(/<li[^>]*>(.*?)<\/li>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
      expect(items).toEqual(p.steps.map((s, i) => `${i + 1}${s[lang]}`));
      expect(ol).not.toMatch(/′|min|דק׳/);
      // the list sits inside the lead, after the plan line
      expect(html.indexOf('data-sf-headline')).toBeLessThan(html.indexOf('sf-steps'));
      if (lang === 'he') {
        const isolates = [...ol.matchAll(/<bdi[^>]*>(.*?)<\/bdi>/g)].map((m) => m[1]);
        expect(isolates).toContain('A');
        for (const x of isolates) expect(x, `isolate "${x}"`).not.toMatch(/[,;]/);
        expect(ol.replace(/<bdi[^>]*>.*?<\/bdi>/g, ' ').replace(/<[^>]+>/g, ' ')).not.toMatch(/[A-Za-z]/);
      }
    }
    // EXIT has no plan list
    const exitF = drillFrame({ module: 'key', mode: 'exit', title, scope, grid, items: {}, now: NOW, takes: [], since: NOW });
    expect(renderToStaticMarkup(h(SessionFrame, { mode: 'exit', frame: exitF, lang: 'en', onBack: () => {}, onDone: () => {} }))).not.toContain('sf-steps');
  });

  it('the map rows read the sub-areas\' Hebrew names in Hebrew (English in English)', () => {
    grid.rows.forEach((row, i) => {
      const l = grid.rowLabels[i];
      expect(l.en).toMatch(/^[A-Z]/);
      if (isPianoSub(row) || row === 'touch' || row === 'time') {
        expect(l.he, row).toMatch(/[\u0590-\u05ff]/);
        expect(l.he, row).not.toMatch(/[A-Za-z]/);
      }
    });
  });
});
