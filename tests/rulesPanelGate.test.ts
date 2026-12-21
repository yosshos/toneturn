// The one gate of the pickable rules (pickableFor, Drills' rule picker): the textures and the hand rules only once the
// learner's stage is acquired, the blue third only on a blues form from L2. Play-along has no rules at all (owner
// 2026-12-21): no rules panel, no rule check, no rule result, no rule state.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { IMPROV_LEVELS, parseChart } from '../src/engine/charts';
import { openGoal } from '../src/engine/improv/transcript';
import { HAND_CONS, pickableFor } from '../src/engine/drills/variationAxes';

const scalesOf = (id: string) => {
  const l = IMPROV_LEVELS.find((x) => x.id === id)!;
  const p = parseChart(l.text, 4);
  return openGoal(p.chords, p.bars, 4, 1, 'swing').scales;
};

describe('the one gate of the pickable rules (pickableFor)', () => {
  it('a learner without acquired gets no hand rules and no textures; acquired opens them', () => {
    const blues = scalesOf('blues');
    const not = pickableFor({ level: 8, scales: blues }, { harris: false, acquired: false });
    for (const c of ['hands-8ve', 'hands-6th', 'hands-10th']) expect(not, c).not.toContain(c);
    const yes = pickableFor({ level: 8, scales: blues }, { harris: false, acquired: true });
    for (const c of ['hands-8ve', 'hands-6th', 'hands-10th']) expect(yes, c).toContain(c);
  });
  it('the hand rules follow the level gate (lh-line from L3, octaves from L4, sixths and tenths from L5)', () => {
    const blues = scalesOf('blues');
    const at = (level: number) => pickableFor({ level, scales: blues }, { harris: false, acquired: true });
    expect(HAND_CONS.filter((c) => at(2).includes(c))).toEqual([]);
    expect(HAND_CONS.filter((c) => at(4).includes(c))).toEqual(['lh-line', 'hands-8ve']);
    expect(HAND_CONS.filter((c) => at(5).includes(c))).toEqual([...HAND_CONS]);
  });
  it('the blue third only on a blues form, from L2', () => {
    expect(pickableFor({ level: 4, scales: scalesOf('blues') }, { harris: false })).toContain('orn-blue');
    expect(pickableFor({ level: 1, scales: scalesOf('blues') }, { harris: false })).not.toContain('orn-blue');
    expect(pickableFor({ level: 4, scales: scalesOf('two-five-one') }, { harris: false })).not.toContain('orn-blue');
  });
});

describe('Play-along is free play only (owner 2026-12-21)', () => {
  const src = readFileSync(resolve(__dirname, '../src/ui/Charts.tsx'), 'utf8');
  it('has no rules panel, rule check, rule result or rule state', () => {
    for (const w of ['RulesPanel', 'checkRules', 'pickableFor', 'rulesRep', 'setRules', 'ch-rules-result', 'data-rules-score', 'debrief', 'challengeOf', 'BAR_SCALES', 'data-scale-pick', 'ruleAcquired', 'RuleSet']) expect(src, w).not.toContain(w);
  });
  it('a take too short to write out shows one neutral line and Play again: no score card, no 0 %, no ✗', () => {
    for (const w of ['data-chart-report', 'ImprovReport', '✗', 'perf-report']) expect(src, w).not.toContain(w);
    expect(src).toContain('data-chart-few');
    expect(src).toContain('data-chart-again');
    expect(src).toMatch(/setFew\(judged\.length < 3\)/);
  });
  it('App passes Play-along no rule gate', () => {
    const app = readFileSync(resolve(__dirname, '../src/ui/App.tsx'), 'utf8');
    expect(app).not.toContain('ruleAcquired');
  });
});
