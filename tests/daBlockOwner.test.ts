// Fix list 2026-12-02 item 7 (owner, held-notes drill in the daily workout): "block ended, we'll come back to it", then
// the same exercise again; and "now let's raise the tempo", then at once another exercise. The data (2026-12-01): a
// technique session of 306 s (5 takes, k-indep-1 "hold 1 and 3") ended on the coach's wall clock, the workout's active
// clock still showed minutes left, so the block reopened a fresh full-length coach on its first cell (a 68 s session,
// 1 take, clean at ♩50) — and the live clock then cut it right after its "Faster.". One decision owner now: the coach.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { keyMatrix } from '../src/engine/drills/keyMatrix';
import { planFamily } from '../src/engine/drills/todayPlan';
import { coachAfter, coachStart, coachTake, type CoachState } from '../src/engine/drills/coach';
import type { ItemState, TakeMetrics } from '../src/engine/drills/types';

const order = 'fifths-up' as const;
const DAY = '2026-12-01';
const mk = (v: 'clean' | 'not', bpm: number): TakeMetrics => ({ verdict: v, wrong: v === 'not' ? 2 : 0, missing: 0, hesitations: 0, accuracy: v === 'not' ? 0.8 : 1, bpm, timingSD: 28, handsAbs: null }) as unknown as TakeMetrics;
// today's cells of the held-notes level (k-indep-1), one key each, as the daily workout's technique block walks them
const cells = keyMatrix(families('piano'), 3, {}, { day: DAY }).filter((c) => c.rung.endsWith('k-indep-1') && c.group === 'major');
const plan = (n: number) => planFamily(cells.slice(0, n).map((cell) => ({ cell, why: 'strengthen' as const })));
// past the free-time stages: every item of the first cell played rubato
const items: Record<string, ItemState> = {};
/** Misses until the exercise is parked: its first hand after three, then the other hand's form of it (practice/handTurn.ts, owner
 *  2026-12-24: a hand at its limit gives the turn to the other hand before the exercise is left), item by item. */
const missUntilParked = (fam: ReturnType<typeof plan>, c0: CoachState) => {
  let c = c0;
  let nx = null as ReturnType<typeof coachAfter> | null;
  for (let k = 0; k < 6 * fam.levels[0].specs.length; k++) {
    const t = coachTake(fam, c, items, order);
    nx = coachAfter(fam, c, { ...t, stage: null }, mk('not', t.bpm), items, order, 1000);
    c = nx.state;
    if (/from the start/.test(nx.line.en) || (/come back/.test(nx.line.en) && c.step !== c0.step)) break;
  }
  return nx!;
};

describe('"we\'ll come back to it" never serves the same exercise at once (item 7)', () => {
  it('the cells exist (k-indep-1 in several keys)', () => expect(cells.length).toBeGreaterThan(1));
  it('a parked cell in a walk moves to the next cell', () => {
    const fam = plan(3);
    const c = coachStart(fam, items, order, 0, { noProbe: true, walk: true, minutes: 5 });
    const nx = missUntilParked(fam, c);
    expect(nx.line.en).toMatch(/We'll come back to this\. (Now|Next):/);
    expect(nx.state.step).toBe(c.step + 1);
  });
  it('with nothing else to go to it stays — slower, and without the promise', () => {
    const fam = plan(1);
    const c = coachStart(fam, items, order, 0, { noProbe: true, walk: true, minutes: 5 });
    const nx = missUntilParked(fam, c);
    expect(nx.line.en).not.toMatch(/come back/);
    expect(nx.line.en).toMatch(/Slower, from the start/);
  });
});

describe('the session\'s last line never announces a step it will not take (item 7)', () => {
  it('time up after a clean take: praise and the summary, no "Faster" / "New step" / "Now at the target"', () => {
    const fam = plan(3);
    let c = coachStart(fam, items, order, 0, { noProbe: true, walk: true, minutes: 5 });
    const t = coachTake(fam, c, items, order);
    const nx = coachAfter(fam, c, { ...t, stage: null }, mk('clean', t.bpm), items, order, 6 * 60_000);
    expect(nx.end).toBe(true);
    expect(nx.line.en).toMatch(/That's the session/);
    expect(nx.line.en).not.toMatch(/Faster|New step|Now at the target|Same tempo|On above it|Up to/);
    c = nx.state;
    void c;
  });
});

describe('one decision owner: the coach ends its block (App source guards, item 7)', () => {
  const app = readFileSync('src/ui/App.tsx', 'utf8');
  it('the live clock credits a coach block but never cuts it', () => {
    expect(app).toMatch(/if \(wrunRef\.current\?\.between === lb\.id && lb\.route && !lb\.coach\) liveTimeUp\.current/);
    expect(app).toMatch(/startLive\(b\.id, undefined, !!fam\)/);
  });
  it('a coach run that reached its end closes its block (never reopened for the minutes left on the other clock)', () => {
    const wk = app.slice(app.indexOf("if (from === 'workout') {"), app.indexOf("if (from === 'repertoire') {"));
    expect(wk).toMatch(/!hasCoachRun\(blockRunKey\(wr, b\), undefined, undefined, \{ as: 'day' \}\)[\s\S]*saveRun\(\{ \.\.\.nextBlock\(r2\), between: lb\.id \}\)/);
  });
  it('a fresh coach run gets what is left of its block', () => {
    expect(app).toMatch(/coachInit\.current = fam \? \{ fam, minutes: leftMin,/);
  });
});
