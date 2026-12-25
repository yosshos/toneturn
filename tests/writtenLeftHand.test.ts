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
  // the tune's own left hand, or one of the solo-piano ways, whichever reads note for note
  const lhs = [undefined, ...Object.values(SOLO_WAYS).flat().map((w) => `${w.voicing}~${w.rhythm}`)];
  const lh = lhs.find((x) => leftJob(take('impressions', x))?.en === 'the marked notes, as written');
  const d = take('impressions', lh);
  it('Impressions has a left hand written note for note', () => expect(lhs.includes(lh) && leftJob(d)?.en).toBe('the marked notes, as written'));
  it('says "as written" and has the notes written, once each, on the left hand\'s staff', () => {
    const lh = d.notes.filter((n) => n.hand === 'L');
    expect(lh.length).toBeGreaterThan(8);
    expect(leftJob(d)!.en).toBe('the marked notes, as written');
    const shown = liveNotes(txSourceOf(d), givenNotes(d), [], barRoles(d), givenLeft(d)).filter((n) => n.hand === 'L');
    expect(shown.map((n) => [n.beat, n.midi])).toEqual(lh.map((n) => [n.beat, n.pitch]));
    // played as written: still once; another note (in a bar of his own) is drawn as played
    expect(barRoles(d)).toContain('improvise');
    const heard = lh.slice(0, 4).map((n) => ({ beat: n.beat + 0.05, midi: n.pitch, dur: 0.9 }));
    const at = (h: typeof heard) => liveNotes(txSourceOf(d), givenNotes(d), h, barRoles(d), givenLeft(d));
    expect(at(heard).filter((n) => n.hand === 'L').length).toBe(lh.length);
    expect(at([...heard, { beat: barRoles(d).indexOf('improvise') * (d.meter || 4) + 1.25, midi: 30, dur: 1 }]).length).toBe(at(heard).length + 1);
  });
  it('a hand whose job is in words (one note in every bar, a step\'s voicing) has nothing written out', () => {
    for (let i = 0; i < STAGES.length; i++) {
      const x = generate({ ...stageSpecOf(i, false), key: 0 } as DrillSpec);
      if (leftJob(x)?.en !== 'the marked notes, as written') expect(givenLeft(x), STAGES[i].code).toEqual([]);
    }
  });
});
