// Walk 2026-12-20, findings 5 and 6.
//  5. The between-blocks screen and the hand-over show whole minutes the way the plan counts them (541 s = 9 min, not 10).
//  6. A result line's count agrees with its noun: Hebrew "1 נקיות" is "נקייה אחת" (the shared countNoun / plural engine).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement as h } from 'react';
import { minutesOf, startRun, type Block } from '../src/engine/workout2';
import { runLeftMs } from '../src/engine/workout2';
import { countNoun, oneCount } from '../src/engine/plural';
import { drillSummaryWords, type DrillSummary } from '../src/engine/drills/sessionEnd';
import { keyLine } from '../src/engine/drills/keyIndex';
import { CoachClock } from '../src/ui/Drills';

describe('finding 5: minutes left, the way the plan counts', () => {
  it('541 s is 9 min; whole minutes stay; a little left is never 0; nothing left is 0', () => {
    expect(minutesOf(541_000)).toBe(9);
    expect(minutesOf(540_000)).toBe(9);
    expect(minutesOf(569_000)).toBe(9);
    expect(minutesOf(571_000)).toBe(10);
    expect(minutesOf(20_000)).toBe(1);
    expect(minutesOf(0)).toBe(0);
  });
  it('the run\'s time left reads through it: a 9-minute block with 541 s left says 9', () => {
    const blocks: Block[] = [{ id: 'da-harmony', target: { kind: 'rung', rung: 'cadences-1', group: 'major', axis: 'harmony', cells: [] }, minutes: 9 }];
    const r = startRun('2026-12-20', blocks);
    expect(minutesOf(runLeftMs({ ...r, used: { 'da-harmony': 0 } }))).toBe(9);
    expect(minutesOf(runLeftMs({ ...r, used: { 'da-harmony': -1000 } }))).toBe(9);
  });
  it('no screen rounds the time left up: the run screen, the hand-over and the continue button all use minutesOf', () => {
    for (const f of ['src/ui/Workout.tsx', 'src/ui/App.tsx']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/Math\.ceil\([^)]*runLeftMs/);
    expect(readFileSync('src/ui/Workout.tsx', 'utf8')).toMatch(/minutesOf\(runLeftMs\(run\)\)/);
    expect(readFileSync('src/ui/App.tsx', 'utf8')).toMatch(/minutesLeft: minutesOf\(runLeftMs\(wrun\)\)/);
  });
});

describe('finding 6: a result line\'s count agrees with its noun in Hebrew', () => {
  it('countNoun / oneCount: one clean, one take', () => {
    expect(countNoun(1, 'נקיות', 'he')).toBe('נקייה אחת');
    expect(countNoun(2, 'נקיות', 'he')).toBe('2 נקיות');
    expect(countNoun(1, 'נגינות', 'he')).toBe('נגינה אחת');
    expect(countNoun(5, 'נגינות', 'he')).toBe('5 נגינות');
    expect(countNoun(1, 'takes', 'en')).toBe('1 take');
    expect(oneCount('1 נקיות', 'he')).toBe('נקייה אחת');
    expect(oneCount('12 נקיות', 'he')).toBe('12 נקיות');
  });
  it('the coach clock line', () => {
    const at = (takes: number, clean: number, lang: 'he' | 'en') => renderToStaticMarkup(h(CoachClock, { startedAt: Date.now(), minutes: 5, takes, clean, lang }));
    expect(at(4, 1, 'he')).toContain('נקייה אחת (25%)');
    expect(at(4, 1, 'he')).not.toMatch(/1 נקיות/);
    expect(at(4, 3, 'he')).toContain('3 נקיות (75%)');
    expect(at(1, 0, 'he')).toContain('נגינה אחת');
    expect(at(3, 0, 'he')).toContain('3 נגינות');
    expect(at(1, 0, 'en')).toContain('1 take');
    expect(at(4, 1, 'en')).toContain('1 clean (25%)');
  });
  it('the key line and the session summary', () => {
    expect(keyLine({ takes: 3, cleanTakes: 1, clean: 0, tried: true, activeMs: 0 } as never, 'he')).toBe('נקייה אחת');
    expect(keyLine({ takes: 1, cleanTakes: 0, clean: 0, tried: true, activeMs: 0 } as never, 'he')).toBe('נגינה אחת');
    const base: DrillSummary = { rose: [], fresh: [], passed: [], work: [], minutes: 4, takes: 1, clean: 1, closest: null, spark: null };
    expect(drillSummaryWords(base, 'he').small).toBe('4 דק׳ · נגינה אחת · נקייה אחת');
    expect(drillSummaryWords({ ...base, takes: 6, clean: 3 }, 'he').small).toBe('4 דק׳ · 6 נגינות · 3 נקיות');
    expect(drillSummaryWords(base, 'en').small).toBe('4 min · 1 take · 1 clean');
  });
  it('no result line builds "<n> נקיות" or "<n> נגינות" by hand any more', () => {
    for (const f of ['src/ui/Drills.tsx', 'src/engine/drills/keyIndex.ts', 'src/engine/drills/sessionEnd.ts']) expect(readFileSync(f, 'utf8'), f).not.toMatch(/\$\{[^}]*\} (נקיות|נגינות)/);
  });
});
