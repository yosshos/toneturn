import { describe, expect, it } from 'vitest';
import { InputLog } from '../src/engine/activeTime';
import { addSession, blockLeftMs, creditLive, startRun, type Block, type WorkoutRun } from '../src/engine/workout2';

// Replay of the owner's morning (2026-12-08): the new daily workout on the piano, block 1 the concept lesson (2 min).
// About 4.5 minutes of answering (an answer every 6–9 s, a few longer looks at the staff) were credited 16 s: the block
// read 2:00 → 1:44 and the daily goal 1/30. A lesson block is now a live block — its active time is booked while it is
// answered — and the result adds its items only.
const blocks: Block[] = [
  { id: 'da-concept', target: { kind: 'path', gated: true }, minutes: 2 },
  { id: 'da-technique', target: { kind: 'rung', rung: 'k-scale-1', group: 'major' }, minutes: 10 },
];

function replay(answersAt: number[], end: number) {
  const log = new InputLog();
  const t0 = 1_000_000;
  let r: WorkoutRun = startRun('2026-12-08', blocks, { id: 'run', course: 'keys', focus: 'plan' });
  let credited = 0;
  let i = 0;
  // the app's 5-second live tick (flushLive), with the inputs noted as they come (each graded answer is one)
  for (let t = t0; t <= t0 + end; t += 5000) {
    while (i < answersAt.length && t0 + answersAt[i] <= t) log.note(t0 + answersAt[i++]);
    const c = creditLive(r, 'da-concept', log.activeSince(t0, t), credited);
    r = c.run;
    credited = c.credited;
  }
  return r;
}

describe('workout: a lesson block books its active minutes in full', () => {
  // 4.5 min: answers every 6–9 s, two 25-s looks (counted as 15 s each, W3)
  const answers: number[] = [];
  for (let t = 4000, k = 0; t < 270_000; k++) {
    answers.push(t);
    t += k === 10 || k === 25 ? 25_000 : 6000 + (k % 4) * 1000;
  }

  it('4.5 min of answering credits ≥ 4 min to the lesson block (never 16 s)', () => {
    const r = replay(answers, 270_000);
    expect(r.used['da-concept']).toBeGreaterThanOrEqual(4 * 60_000);
    expect(r.used['da-concept']).toBeLessThanOrEqual(270_000);
  });

  it('the block’s time runs out mid-lesson: the run moves on (between), the lesson keeps booking on its block', () => {
    const r = replay(answers, 270_000);
    expect(blockLeftMs(r, 0)).toBe(0);
    expect(r.at).toBe(1);
    expect(r.between).toBe('da-concept');
    // nothing of the lesson leaked into the next block
    expect(r.used['da-technique'] ?? 0).toBe(0);
  });

  it('the result adds the lesson’s items to its own block (ms 0: the live clock booked the minutes)', () => {
    const r0 = replay(answers, 270_000);
    const r = addSession(r0, 0, 12, 9, undefined, 'da-concept');
    expect(r.items['da-concept']).toEqual([12, 9]);
    expect(r.items['da-technique']).toBeUndefined();
    expect(r.used).toEqual(r0.used);
    expect(r.at).toBe(r0.at);
  });

  it('walking away mid-lesson stops the clock (W3: one 15-s gap, then nothing)', () => {
    const r = replay([3000, 9000], 180_000);
    expect(r.used['da-concept']).toBe(9000 + 15_000);
  });
});
