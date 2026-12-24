// A hostile first-year beginner's review, 2026-12-24 (item 4): when the due reviews ended before the review block's time, the
// workout opened the weakest skill; for a skill with no lessons of its own that was the weekly puzzle, again and again. The
// block ends, its time goes to the next block, and no workout filler is ever the weekly puzzle.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { blockLeftMs, creditBlock, endBlockEarly, reviewsDone, runLeftMs, startRun, type Block } from '../src/engine/workout2';
import { recommendFor, workoutSkill } from '../src/engine/recommend';
import { SKILLS, type Ratings } from '../src/engine/rating';

const B = (id: string, kind: 'warmup' | 'keys', minutes: number): Block => ({ id, target: { kind } as Block['target'], minutes });
const run = (bs: Block[]) => startRun('2026-12-24', bs);

describe('a review block whose reviews are done', () => {
  it('ends, and its time joins the next block (the workout keeps its length)', () => {
    let r = run([B('da-review', 'warmup', 5), B('da-tech', 'keys', 10)]);
    expect(reviewsDone(r, true)).toBe(false);
    r = creditBlock(r, 'da-review', 2 * 60_000);
    expect(reviewsDone(r, false)).toBe(true);
    const e = endBlockEarly(r);
    expect(e.blocks[e.at].id).toBe('da-tech');
    expect(e.blocks[e.at].minutes).toBe(13);
    expect(runLeftMs(e)).toBe(runLeftMs(r));
    expect(reviewsDone(e, false)).toBe(false);
  });
  it('never started (nothing can be asked): it leaves the run with all its time', () => {
    const e = endBlockEarly(run([B('da-review', 'warmup', 5), B('da-tech', 'keys', 10)]));
    expect(e.blocks.map((b) => [b.id, b.minutes])).toEqual([['da-tech', 15]]);
    expect(blockLeftMs(e)).toBe(15 * 60_000);
  });
  it('the last block: the workout ends', () => {
    const r = creditBlock(run([B('da-review', 'warmup', 5)]), 'da-review', 60_000);
    expect(endBlockEarly(r).finished).toBe(true);
  });
});

describe('a workout filler is never the weekly puzzle', () => {
  it('for any weakest skill', () => {
    for (const k of SKILLS) {
      const ratings = Object.fromEntries(SKILLS.map((x) => [x, { r: x === k ? 700 : 1000, n: 5 }])) as unknown as Ratings;
      const got = workoutSkill(ratings, () => true);
      expect(got, k).not.toBeNull();
      expect(recommendFor(got!, ratings, () => true).kind, k).not.toBe('puzzle');
    }
    expect(workoutSkill({} as Ratings, () => true, ['instrument'])).toBeNull();
  });
  it('the app opens no bare weakest skill inside the workout, and the puzzle once a week', () => {
    const app = readFileSync('src/ui/App.tsx', 'utf8');
    const body = app.slice(app.indexOf('const workoutNext ='), app.indexOf('const runTargetBlock ='));
    expect(body.length).toBeGreaterThan(1000);
    expect(body).not.toMatch(/weakestSkill\(/);
    expect(body).toMatch(/if \(reviewsDone\(r, reviewsLeft\(\)\)\) return endEarly\(r, o\)/);
    expect(app.slice(app.indexOf('const practiceSkill ='), app.indexOf('const openLesson ='))).toMatch(/puzzles\?\.\[weekId/);
  });
});
