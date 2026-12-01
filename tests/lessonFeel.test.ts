// Lesson feel (owner 2026-12-01): swing-context lesson examples swing, over the band when the example gives its chord;
// everything else plays exactly as written.
import { describe, expect, it } from 'vitest';
import { MINI_LESSONS } from '../src/content/minilessons';
import type { MiniLesson } from '../src/content/miniTypes';
import { renderStimulus, type NoteEvent, type Stimulus } from '../src/engine/lesson';
import { BAND_GAIN, bandPlan, chordOfMidis, lessonFeel, lessonUsesBand, renderLessonExample, swingRatioAt } from '../src/engine/lessonFeel';

const L = (id: string): MiniLesson => {
  const l = MINI_LESSONS[id];
  if (!l) throw new Error(`no lesson ${id}`);
  return l;
};
const allSteps = (l: MiniLesson) => [...l.steps, ...(l.more ?? [])];
const melodyOf = (ev: NoteEvent[]) => ev.filter((e) => !e.perc && !e.inst && !e.fx);

describe('swing lines without a known chord', () => {
  const lesson = L('bh-chromatic');
  const step = lesson.steps[0]; // C C♯ D D♯ E, 8ths 0.27 s apart, no chord given
  it('plays the off-beat 8ths late, at the tempo’s swing ratio; the beats stay', () => {
    const r = renderLessonExample(step.play!, lesson, step.say.en);
    expect(r.band).toBe(false);
    const each = (step.play![0] as Extract<Stimulus, { kind: 'notes' }>).each;
    const beat = 2 * each;
    const ratio = swingRatioAt(60 / beat);
    expect(ratio).toBeCloseTo(2 / 3, 3); // ♩ ≈ 111: a triplet swing
    const on = r.events.map((e) => e.start);
    on.forEach((t, i) => expect(t).toBeCloseTo(Math.floor(i / 2) * beat + (i % 2 ? ratio * beat : 0), 6));
    // the long-short pair: the on-beat note longer than the off-beat one
    expect(r.events[0].duration).toBeGreaterThan(r.events[1].duration * 1.5);
    // the same notes as written, only re-timed
    expect(r.events.map((e) => e.midi)).toEqual(renderStimulus(step.play!).events.map((e) => e.midi));
  });
});

describe('swing lines over the band when the example sounds the chord', () => {
  const lesson = L('bh-chromatic');
  const step = lesson.steps.find((s) => s.play?.some((p) => p.kind === 'chord'))!; // C7, then the dominant chromatic line
  const r = renderLessonExample(step.play!, lesson, step.say.en);
  const plan = bandPlan(step.play!)!;
  const beat = 60 / plan.bpm;
  it('schedules the band: walking bass, ride and hi-hat, rootless comping on the piano', () => {
    expect(r.band).toBe(true);
    expect(plan.chart.chords.every((c) => c.sym === 'C7')).toBe(true);
    const bass = r.events.filter((e) => e.inst === 'bass');
    const ride = r.events.filter((e) => e.perc === 'ride');
    const comp = r.events.filter((e) => e.inst === 'piano');
    expect(bass.length).toBeGreaterThanOrEqual(plan.total - 1); // a note on (nearly) every beat
    expect(ride.length).toBeGreaterThan(plan.total);
    expect(r.events.some((e) => e.perc === 'hat-foot')).toBe(true);
    expect(comp.length).toBeGreaterThan(0);
    // quietly under the line
    for (const e of [...bass, ...ride, ...comp]) expect(e.velocity).toBeLessThanOrEqual(BAND_GAIN + 1e-9);
    // nothing after the plan's end
    for (const e of r.events) expect(e.start).toBeLessThan(plan.total * beat);
  });
  it('the line enters after a bar of the band, swung, with the same notes as written', () => {
    const mel = melodyOf(r.events);
    const written = (step.play!.find((p) => p.kind === 'notes') as Extract<Stimulus, { kind: 'notes' }>).midis;
    expect(mel.map((e) => e.midi)).toEqual(written);
    const ratio = swingRatioAt(plan.bpm);
    mel.forEach((e, i) => expect(e.start).toBeCloseTo((4 + Math.floor(i / 2) + (i % 2 ? ratio : 0)) * beat, 6));
  });
  it('the lesson asks for the band’s recorded sets', () => expect(lessonUsesBand(lesson)).toBe(true));
});

describe('straight stays straight', () => {
  it('a lesson outside the swing context plays exactly as written', () => {
    const out = Object.values(MINI_LESSONS).filter((l) => lessonFeel(l) === 'straight');
    expect(out.length).toBeGreaterThan(100);
    let n = 0;
    for (const l of out)
      for (const s of allSteps(l)) {
        if (!s.play?.length) continue;
        const r = renderLessonExample(s.play, l, s.say.en);
        expect(r).toEqual({ ...renderStimulus(s.play), band: false });
        n++;
      }
    expect(n).toBeGreaterThan(300);
  });
  it('a written-out comparison (straight, then swung) is left as written', () => {
    const lesson = L('jazz-2');
    const step = allSteps(lesson).find((s) => s.play?.filter((p) => p.kind === 'melody').length === 2 && s.play.some((p) => p.kind === 'melody' && p.beats.some((b) => Math.abs(b - 2 / 3) < 1e-6)))!;
    expect(step).toBeTruthy();
    expect(renderLessonExample(step.play!, lesson, step.say.en)).toEqual({ ...renderStimulus(step.play!), band: false });
  });
  it('quarter-note runs stay on the beat; a step about even 8ths keeps them even', () => {
    const lesson = L('jazz-1');
    const q: Stimulus[] = [{ kind: 'notes', midis: [60, 64, 67, 71], each: 0.5 }];
    expect(renderLessonExample(q, lesson).events.map((e) => e.start)).toEqual([0, 0.5, 1, 1.5]);
    const e8: Stimulus[] = [{ kind: 'notes', midis: [60, 62, 64, 65], each: 0.3 }];
    expect(renderLessonExample(e8, lesson, 'Keep the eighths even.').events.map((e) => e.start)).toEqual(renderStimulus(e8).events.map((e) => e.start));
    expect(renderLessonExample(e8, lesson, 'Swing them.').events[1].start).toBeCloseTo(0.6 * swingRatioAt(100), 6);
  });
  it('the walking-bass lessons and ballads are not swung', () => {
    for (const id of ['bass-swing', 'walk-approach', 'gig-ballad', 'ctx-ballad']) if (MINI_LESSONS[id]) expect(lessonFeel(MINI_LESSONS[id])).toBe('straight');
  });
});

describe('the chord an example sounds', () => {
  it('reads shells, rootless and full voicings; refuses what is not clearly one chord', () => {
    expect(chordOfMidis([43, 59, 65, 67])?.sym).toBe('G7');
    expect(chordOfMidis([50, 60, 65, 69])?.sym).toBe('Dm7');
    expect(chordOfMidis([46, 62, 68, 72])?.sym).toBe('Bb9');
    expect(chordOfMidis([48, 64, 67, 71])?.sym).toBe('Cmaj7');
    expect(chordOfMidis([60, 63, 67, 69])?.sym).toBe('Cm6');
    expect(chordOfMidis([36, 43])).toBeNull();
    expect(chordOfMidis([41])).toBeNull();
    expect(chordOfMidis([60, 61, 62])).toBeNull();
  });
  it('no harmony is invented: no chord before the line, no band; two chords in a row, no band', () => {
    expect(bandPlan([{ kind: 'notes', midis: [60, 62, 64, 65], each: 0.3 }])).toBeNull();
    expect(bandPlan([{ kind: 'notes', midis: [60, 62, 64, 65], each: 0.3 }, { kind: 'chord', midis: [48, 52, 55, 59], duration: 1 }])).toBeNull();
    expect(bandPlan([{ kind: 'chord', midis: [60, 64, 67, 69], duration: 1 }, { kind: 'chord', midis: [59, 62, 65, 68], duration: 1 }, { kind: 'notes', midis: [60, 62, 64, 65], each: 0.3 }])).toBeNull();
  });
  it('every band in every lesson plays only the chords its own example sounds', () => {
    let bands = 0;
    const lessons = new Set<string>();
    for (const l of Object.values(MINI_LESSONS)) {
      if (lessonFeel(l) !== 'swing') continue;
      for (const s of allSteps(l)) {
        if (!s.play?.length) continue;
        const r = renderLessonExample(s.play, l, s.say.en);
        if (!r.band) continue;
        bands++;
        lessons.add(l.id);
        const own = new Set(s.play.filter((p): p is Extract<Stimulus, { kind: 'chord' }> => p.kind === 'chord').map((p) => chordOfMidis(p.midis)!.sym));
        for (const c of bandPlan(s.play)!.chart.chords) expect(own.has(c.sym)).toBe(true);
        // the line's notes are exactly the example's
        const written = s.play.flatMap((p) => (p.kind === 'notes' || p.kind === 'melody' ? p.midis : []));
        expect(melodyOf(r.events).map((e) => e.midi)).toEqual(written);
      }
    }
    expect(bands).toBeGreaterThanOrEqual(50);
    expect(lessons.size).toBeGreaterThanOrEqual(20);
  });
});
