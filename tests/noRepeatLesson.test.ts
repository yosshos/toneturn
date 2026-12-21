// Fix list 2026-12-02 item 17 (owner: lessons repeated themselves in the daily workout). His data, 2026-12-01: the
// concept step topic.key-read.1 at 19:54 (5 of 6) and at 19:55 its practice copy topic.key-read.1~u1p1 (6 of 6) — the
// unit's consolidation copy (path.ts practiceStep: the same lesson, a fresh set of items) served right after it, because
// the session's "done" set matched step ids, not lessons. Within one session no lesson is served twice now.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import '../src/engine/topics';
import { conceptStepOf, nextForBlock, servedLesson, stepBase, type Block } from '../src/engine/workout2';
import type { PathView, UnitStep } from '../src/engine/path';

const st = (id: string, kind = 'topic'): UnitStep => ({ step: { id, kind, domain: 'pitch', skill: 'degrees', sub: 'notes/staff', difficulty: 850, title: { en: id, he: id }, ...(id.includes('~') ? { practiceOf: stepBase(id) } : {}) }, state: 'open', stars: 0 }) as unknown as UnitStep;
const view = (steps: UnitStep[]): PathView => ({ units: [{ id: 'u1', n: 1, no: 1, steps, difficulty: 900, section: 'developing', areas: ['pitch'], status: 'current' }], history: [], current: steps[0], progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null }) as unknown as PathView;

describe('one lesson once per session (item 17)', () => {
  const v = view([st('topic.key-read.1'), st('topic.key-read.1~u1p1'), st('topic.key-read.1~u1p2'), st('topic.notes-degrees.1')]);
  it('servedLesson matches a step and its practice copies', () => {
    expect(servedLesson('topic.key-read.1~u1p1', ['topic.key-read.1'])).toBe(true);
    expect(servedLesson('topic.key-read.1', ['topic.key-read.1~u1p2'])).toBe(true);
    expect(servedLesson('topic.notes-degrees.1', ['topic.key-read.1'])).toBe(false);
  });
  it('the new daily workout’s concept block: after key-read.1, never its copy — the next lesson', () => {
    expect(conceptStepOf(v, new Set())?.step.step.id).toBe('topic.key-read.1');
    expect(conceptStepOf(v, new Set(['topic.key-read.1']))?.step.step.id).toBe('topic.notes-degrees.1');
  });
  it('the classic Path block too', () => {
    const b: Block = { id: 'path-1', target: { kind: 'path' }, minutes: 6 };
    const nx = nextForBlock(b, v, new Set(['topic.key-read.1']));
    expect(nx && 'step' in nx ? nx.step.step.id : null).toBe('topic.notes-degrees.1');
  });
  it('source: the workout’s fallback (the path’s current step) skips a lesson already served', () => {
    // 64143082d: the served set is workout2.servedSteps (the run's steps and the steps opened without passing, plus the skips)
    expect(readFileSync('src/ui/App.tsx', 'utf8')).toMatch(/stepOpens\(cur\.step\) && !servedLesson\(cur\.step\.id, \[\.\.\.servedSteps\(r, s\.conceptSkips\)\]\)/);
  });
});
