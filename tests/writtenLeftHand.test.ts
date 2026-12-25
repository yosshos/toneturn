// "Left hand: the marked notes, as written" stood over an empty bass staff (Impressions with its own left hand, seen on a picture
// 2026-12-25). The notes were in the take, marked on the keyboard and graded; only the sheet left them out.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { generate } from '../src/engine/drills/generate';
import { givenLeft, givenNotes, leftJob, barRoles } from '../src/engine/improv/stageTask';
import { STAGES } from '../src/engine/improv/stageLadder';
import { stageSpecOf } from '../src/engine/improv/stageGen';
import { SOLO_WAYS } from '../src/engine/tuneRoleTakes';
import { liveNotes, txSourceOf } from '../src/ui/ImprovTranscript';
import type { Drill, DrillSpec } from '../src/engine/drills/types';

const take = (std: string, lh?: string): Drill => generate({ ...stageSpecOf(0, true), key: 2, minor: true, tune: { std, ...(lh ? { lh } : {}) } } as DrillSpec);
describe('a tune with its own left hand', () => {
  const way = SOLO_WAYS.bass.find((w) => take('impressions', `${w.voicing}~${w.rhythm}`).notes.some((n) => n.hand === 'L'))!;
  const d = take('impressions', `${way.voicing}~${way.rhythm}`);
  it('says "as written" and has the notes written, once each, on the left hand\'s staff', () => {
    const lh = d.notes.filter((n) => n.hand === 'L');
    expect(lh.length).toBeGreaterThan(8);
    expect(leftJob(d)!.en).toBe('the marked notes, as written');
    const shown = liveNotes(txSourceOf(d), givenNotes(d), [], barRoles(d), givenLeft(d)).filter((n) => n.hand === 'L');
    expect(shown.map((n) => [n.beat, n.midi])).toEqual(lh.map((n) => [n.beat, n.pitch]));
    // played as written: still once; another note is drawn as played
    const heard = lh.slice(0, 4).map((n) => ({ beat: n.beat + 0.05, midi: n.pitch, dur: 0.9 }));
    const live = liveNotes(txSourceOf(d), givenNotes(d), [...heard, { beat: 4, midi: 40, dur: 1 }], barRoles(d), givenLeft(d)).filter((n) => n.hand === 'L');
    expect(live.length).toBe(lh.length + 1);
  });
  it('a hand whose job is in words (one note in every bar, a step\'s voicing) has nothing written out', () => {
    for (let i = 0; i < STAGES.length; i++) {
      const x = generate({ ...stageSpecOf(i, false), key: 0 } as DrillSpec);
      if (leftJob(x)?.en !== 'the marked notes, as written') expect(givenLeft(x), STAGES[i].code).toEqual([]);
    }
  });
});
