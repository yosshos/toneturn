// 0.179 spec gap 2 (SPEC-PROGRESS-MODEL §5.1–5.3): the Path runs on the PM step statuses, not the old 5 stars.
// Principle sweep over every Path step kind: stars cap at 3 (the internal 5 only marks 3★ + secured = "closed", never a
// literal 4); every opened step's status comes from pathLadder.pathStepStatus; a game step is never closed by play;
// the seal is the one sealState rule (bonus never required, an introduced game step done); no "Mastered" copy.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { MASTER_STARS, masteryStars, type PathFacts, type PathStep, type PathView, type StepKind, type UnitStep } from '../src/engine/path';
import { decorateMastery, missingFor, stepStatusOf, unitMastery, type MasteryCtx } from '../src/engine/pathMastery';

const KINDS: StepKind[] = ['lesson', 'topic', 'check', 'review', 'game', 'tech', 'vocal'];
const iso = (daysAgo: number) => new Date(Date.parse('2026-12-05T12:00:00Z') - daysAgo * 86_400_000).toISOString();
const stepOf = (kind: StepKind, i = 0, x: Partial<PathStep> = {}): PathStep => ({ id: `${kind}:${i}`, kind, skill: 'intervals', sub: 'intervals/melodic', domain: 'pitch', difficulty: 900, choices: 4, title: { en: kind, he: kind }, ...x }) as PathStep;

describe('Path step statuses (PM §5.1)', () => {
  it('sweep: every step kind × every stored star count gives 0–3 or the closed mark, never 4', () => {
    for (const kind of KINDS)
      for (let stars = 0; stars <= 5; stars++)
        for (const times of [1, 2])
          for (const ev of [undefined, { n: 20, ewma: 0.9 }, { n: 3, ewma: 1 }]) {
            const s = stepOf(kind, 0, kind === 'tech' ? { ladder: { family: 'scales', level: 1, ref: 'scales-1' } } as Partial<PathStep> : {});
            const ms = masteryStars(s, { stars, at: iso(0), times, firstAt: iso(6) }, ev, undefined);
            expect(ms === MASTER_STARS || (ms >= 0 && ms <= 3), `${kind} ${stars}★ ${times}x`).toBe(true);
            if (kind === 'game') expect(ms).toBeLessThanOrEqual(3);
            const x: UnitStep = { step: s, state: stars > 0 ? 'done' : 'open', mstars: ms };
            const st = stepStatusOf(x);
            if (kind === 'game') expect(['new', 'introduced']).toContain(st);
            else if (stars === 0) expect(st).toBe('new');
            // a checkpoint closes only by its take (passed = opened), never by stars
            else if (kind === 'check') expect(st).toBe('closed');
            else if (ms === MASTER_STARS) expect(st).toBe('closed');
            else expect(['learning', 'near']).toContain(st);
          }
  });

  it('the seal: an introduced game step counts, a bonus step is never required (G5 fixture)', () => {
    const topic = stepOf('topic', 1);
    const game = stepOf('game', 2);
    const bonus = stepOf('topic', 3, { bonus: true } as Partial<PathStep>);
    const check = stepOf('check', 4);
    const facts: PathFacts = { steps: { [topic.id]: { stars: 3, at: iso(0), times: 2, firstAt: iso(6) }, [check.id]: { stars: 2, at: iso(0) } } };
    const steps: UnitStep[] = [
      { step: topic, state: 'done', mstars: masteryStars(topic, facts.steps![topic.id], { n: 20, ewma: 0.9 }, undefined) },
      { step: game, state: 'done', mstars: 1 },
      { step: bonus, state: 'open' },
      { step: check, state: 'done' },
    ];
    const view = { units: [{ id: 'u1', n: 1, no: 1, steps, difficulty: 900, section: 'developing', areas: ['pitch'], status: 'past' }], history: [], current: null, progress: { done: 0, checked: 0, total: 0 }, sections: {}, freeze: null } as unknown as PathView;
    const ctx: MasteryCtx = { items: {}, order: 'fifths-up', now: iso(0), facts };
    const v = decorateMastery(view, ctx);
    expect(v.units[0].steps[1].status).toBe('introduced');
    expect(v.units[0].steps[1].state).not.toBe('mastered');
    expect(unitMastery(v.units[0], facts)).toMatchObject({ sealed: true });
    expect(missingFor(v.units[0].steps[1], ctx).text.en).toBe('Introduced.');
  });

  it('no "Mastered" / "נשלט" copy and no speed need left on the Path', () => {
    for (const f of ['src/engine/pathMastery.ts', 'src/ui/Path.tsx']) {
      const src = readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
      expect(src, f).not.toMatch(/'Mastered|נשלט|is mastered|need: 'speed'/);
    }
    expect(readFileSync('src/ui/Path.tsx', 'utf8')).toContain("x.status === 'closed' ? 'mastered'");
  });
});
