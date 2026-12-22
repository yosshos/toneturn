// docs/mock-closed-step.html (owner-approved 2026-12-18): a Comping / Solo step whose Harmony prerequisite is not passed is
// closed on every browse surface (Drills step list, the level bar's gap line on the skill map and the Drills tab, the
// path) until that prerequisite passes; every surface reads the one gate (needs.ts closedSteps), the tap opens the
// Harmony step, and the line reads "Needs: <step>" / "צריך קודם: <step>".
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { families } from '../src/engine/drills/plan';
import { generate, type LevelDef } from '../src/engine/drills/generate';
import type { DrillSpec, ItemState } from '../src/engine/drills/types';
import { closedBy, closedSteps, opensWith, stepNames, stepShortName } from '../src/engine/needs';
import { harmonyNeedsOf } from '../src/engine/offer/needsEdges';
import { GapLine } from '../src/ui/LevelBar';
import { TreeLegend } from '../src/ui/TopicTree';
import { closedOfPathStep, openStep } from '../src/ui/ClosedStep';
import { WhatsNext } from '../src/ui/WhatsNext';
import { levelRange, levelSpan } from '../src/ui/TopicTree';
import { setGapOpener } from '../src/ui/gapOpen';
import type { GapTarget } from '../src/engine/practice/keyGaps';
import type { StepTarget } from '../src/engine/drills/stepSession';
import type { AreaBar } from '../src/engine/practice/levelBar';

const byId = new Map<string, LevelDef>(families('piano').flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
const cleanOf = (stepId: string, key: number): Record<string, ItemState> => {
  const d = generate({ ...byId.get(stepId)!.specs[0], key } as DrillSpec);
  return { [d.itemId]: { itemId: d.itemId, family: d.spec.family, cleanBpm: d.startBpm, takes: 1 } as unknown as ItemState };
};
const STEP = 'k-lh-3';
const FRESH: Record<string, ItemState> = {};

describe('the one gate: closedSteps', () => {
  it('agrees with closedBy step by step, and its line names the Harmony step the tap opens', () => {
    const m = closedSteps(FRESH);
    expect(m.size).toBeGreaterThan(0);
    const c = closedBy(STEP, {})!;
    expect(m.get(STEP)).toEqual(c);
    const name = stepShortName(c.open)!;
    expect(c.line.en).toBe(`Needs: ${name.en}`);
    expect(c.line.he).toBe(`צריך קודם: ${name.he}`);
    for (const [id, x] of m) expect(harmonyNeedsOf(id), id).toContain(x.open);
  });
  it('closed until the prerequisite passes; then open (one clean take, any key)', () => {
    const need = closedSteps(FRESH).get(STEP)!.all;
    const items = Object.assign({}, ...need.map((s, i) => cleanOf(s, [0, 7, 5][i % 3]))) as Record<string, ItemState>;
    expect(closedSteps(items).has(STEP)).toBe(false);
    if (need.length > 1) expect(closedSteps(cleanOf(need[0], 0)).get(STEP)?.open).toBe(need[1]);
  });
  it('opensWith: the steps one Harmony step alone holds closed; its clean take opens every one', () => {
    const [h, list] = [...new Map([...closedSteps(FRESH)].filter(([, c]) => c.all.length === 1).map(([, c]) => [c.open, opensWith(c.open, FRESH)]))][0];
    expect(list.length).toBeGreaterThan(0);
    const after = closedSteps(cleanOf(h, 0));
    for (const id of list) expect(after.has(id), id).toBe(false);
    const n = stepNames(list)!;
    expect(n.en.length).toBeGreaterThan(0);
    if (list.length > 2) expect(n.en).toMatch(/and \d+ more$/);
  });
});

describe('the surfaces', () => {
  const c = closedBy(STEP, {})!;
  const bar = (target: GapTarget): AreaBar => ({ area: 'solo', level: 3, next: 4, segs: [{ id: 'lh', sub: null, kind: 'keys', cells: [{ id: 'C', mark: 'left', at: null, key: { pc: 0, minor: false }, target }, { id: 'G', mark: 'left', at: null, key: { pc: 7, minor: false }, target }] }], ahead: [], left: 1, fading: 0, cells: 1 });
  const target = { levelId: STEP, exerciseId: STEP, key: 0, minor: false };
  for (const lang of ['en', 'he'] as const) {
    it(`${lang}: the gap line (skill map tile, Drills tab bar) shows the closed step and its Needs line; its tap goes to the Harmony step`, () => {
      const h = renderToStaticMarkup(createElement(GapLine, { bar: bar(target), lang, open: { drill: () => {}, closed: (id: string) => closedSteps(FRESH).get(id) ?? null } }));
      expect(h).toContain(`data-lb-closed="${STEP}"`);
      expect(h).toContain(`data-closed-open="${c.open}"`);
      expect(h).toContain(lang === 'he' ? 'צריך קודם:' : 'Needs:');
      expect(h).toContain('data-icon="lock"');
      expect(h).toContain('cs-chev'); // the Needs line ends in a chevron (frame 1)
      // passed: the same line is a plain gap again
      const open = renderToStaticMarkup(createElement(GapLine, { bar: bar(target), lang, open: { drill: () => {}, closed: () => null } }));
      expect(open).not.toContain('data-lb-closed');
    });
    it(`${lang}: the lock has its legend line, and "above your level" no longer says nothing is locked`, () => {
      const h = renderToStaticMarkup(createElement(TreeLegend, { marks: new Set(['closed', 'above'] as const), lang }));
      expect(h).toContain('data-legend-closed');
      expect(h).not.toMatch(/nothing is locked|שום דבר לא נעול/);
      expect(h).toContain(lang === 'he' ? 'פתוח תמיד.' : 'Open any time.');
      // mock-lh-foundations-pending.html frame 1: beside the lock, the empty bars (new) and the filled bars (clean)
      expect(h).toContain('data-legend-open="new"');
      expect(h).toContain('data-legend-open="clean"');
      expect(h).toContain(lang === 'he' ? 'חדש: עוד לא נוגן. פתוח בכל עת.' : 'New: not played yet. Open any time.');
    });
  }
  it('a tap opens the Harmony step through the one drill route (its brief page)', () => {
    const got: StepTarget[] = [];
    setGapOpener((t) => got.push(t));
    openStep(c.open);
    setGapOpener(null);
    expect(got).toEqual([{ levelId: c.open, key: -1, minor: false }]);
  });
  it('every surface reads the one gate (closedSteps), none checks the edges itself', () => {
    for (const f of ['src/ui/Drills.tsx', 'src/ui/ClosedStep.tsx', 'src/ui/SkillMap.tsx', 'src/ui/LevelBarContexts.tsx']) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).toContain('closedSteps(');
      expect(src, f).not.toMatch(/harmonyNeedsOf\(|edgesInto\(|closedBy\(/);
    }
  });
});

// The path's live surface is Progress › What's next (IA 2026-12-07; the path screen is gone): its rows read the same gate.
describe("What's next (the path): a closed step", () => {
  const unit = (state: string) => ({ id: 'u1', n: 1, status: 'current', steps: [{ step: { id: `tech:${STEP}`, kind: 'tech', ladder: { family: 'f', level: 2, ref: STEP, instrument: 'piano' } }, state, status: 'open' }] });
  const html = (items: Record<string, ItemState>, lang: 'en' | 'he') =>
    renderToStaticMarkup(createElement(WhatsNext, { lang, units: [unit('open')] as never, title: () => 'Step', onOpen: () => {}, closed: (x) => closedOfPathStep(x, items) }));
  it('keeps its place, dimmed, one Needs line, its tap goes to the Harmony step, with the lock legend', () => {
    const c = closedBy(STEP, {})!;
    for (const lang of ['en', 'he'] as const) {
      const h = html(FRESH, lang);
      expect(h).toContain('data-next-state="closed"');
      expect(h).toContain(`data-closed-open="${c.open}"`);
      expect(h).toContain('data-legend-closed');
      expect(h).toContain(lang === 'he' ? 'צריך קודם: ' : 'Needs: ');
    }
  });
  it('opens once its Harmony step has a clean take', () => {
    const all = Object.assign({}, ...harmonyNeedsOf(STEP).map((id) => cleanOf(id, 0))) as Record<string, ItemState>;
    expect(closedBy(STEP, all)).toBeNull();
    const h = html(all, 'en');
    expect(h).not.toContain('data-next-state="closed"');
    expect(h).not.toContain('data-legend-closed');
  });
  it('App hands What\'s next the one gate', () => {
    expect(readFileSync('src/ui/App.tsx', 'utf8')).toMatch(/<WhatsNext [^\n]*closed=\{\(x\) => closedOfPathStep\(x, /);
  });
});

describe('Level 0 is never a number on screen', () => {
  const txt = (n: unknown) => renderToStaticMarkup(createElement('p', null, n as never)).replace(/<[^>]+>/g, '');
  it('row ranges and the Review fold use the chips\' name for Level 0', () => {
    expect(txt(levelRange(0, 0, 'en'))).toBe('First steps');
    expect(txt(levelRange(0, 7, 'en'))).toBe('First steps to L7');
    expect(txt(levelRange(0, 7, 'he'))).toBe('צעדים ראשונים עד רמה 7');
    expect(txt(levelRange(2, 6, 'he'))).toBe('רמה 2–6');
    expect(txt(levelSpan(0, 3, 'en'))).toBe('First steps to Level 3');
    expect(txt(levelSpan(0, 3, 'he'))).toBe('צעדים ראשונים עד רמה 3');
    expect(txt(levelSpan(2, 4, 'en'))).toBe('Level 2–4');
    expect(txt(levelSpan(3, 3, 'he'))).toBe('רמה 3');
  });
  it('every number run sits in its own isolate (a range never shown reversed in Hebrew)', () => {
    const h = renderToStaticMarkup(createElement('p', null, levelRange(1, 4, 'he') as never));
    expect(h).toContain('<bdi dir="ltr">1–4</bdi>');
  });
});
