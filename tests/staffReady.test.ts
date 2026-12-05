// SPEC-EAR-SUNG-CHORD §3.2.4: the lesson controller waits for the sung staff (staffReady) before a staffed question's
// stimulus — at most 1.5 s on its own clock — and only with waitForStaff. A manual clock tells "waited" from "did not":
// every sleep but 1500 resolves at once (feedback pauses, settleMs), sleep(1500) only on advance(1500), abort rejects.
import { describe, expect, it } from 'vitest';
import { LessonController, type LessonView } from '../src/game/controller';
import { FakeAudio, FakeMic, FakeTTS, ScriptedPitch, ScriptedTranscriber } from '../src/game/fakes';
import { Cancelled, type Clock } from '../src/game/adapters';
import { makeLesson, type LessonDef, type SingSeqQuestion } from '../src/engine/lesson';

function manualClock() {
  const sleeps: number[] = [];
  const pending = new Set<{ resolve: () => void }>();
  const clock: Clock = {
    sleep(ms, signal) {
      sleeps.push(ms);
      if (signal.aborted) return Promise.reject(new Cancelled());
      if (ms !== 1500)
        return Promise.resolve().then(() => {
          if (signal.aborted) throw new Cancelled();
        });
      return new Promise<void>((resolve, reject) => {
        const e = {
          resolve: () => {
            signal.removeEventListener('abort', onAbort);
            pending.delete(e);
            resolve();
          },
        };
        const onAbort = () => {
          pending.delete(e);
          reject(new Cancelled());
        };
        signal.addEventListener('abort', onAbort, { once: true });
        pending.add(e);
      });
    },
  };
  return { clock, sleeps, pending, advance: (ms: number) => ms >= 1500 && [...pending].forEach((e) => e.resolve()) };
}

const tick = () => new Promise((r) => setTimeout(r, 0));
async function until(pred: () => boolean, max = 800) {
  for (let i = 0; i < max; i++) {
    if (pred()) return;
    await tick();
  }
  throw new Error('condition not reached');
}

/**
 * A lesson run on the manual clock. `host(v, c)` plays the screen: it sees every view (the staff's signal goes from
 * there). `played` = the question indexes whose stimulus started (phase 'playback' reached).
 */
function run(lesson: LessonDef, opts: { waitForStaff?: boolean; host?: (v: LessonView, c: LessonController) => void } = {}) {
  const mc = manualClock();
  const audio = new FakeAudio();
  const pitch = new ScriptedPitch(lesson.questions.map((q) => ('midis' in q && Array.isArray(q.midis) ? { midis: q.midis } : 0)));
  const c = new LessonController(
    lesson,
    { audio, tts: new FakeTTS(), stt: new ScriptedTranscriber([]), mic: new FakeMic(), pitch, clock: mc.clock, simulated: true },
    { inputLang: 'en', outputLang: 'en', naming: 'letter', course: 'ear', ...(opts.waitForStaff ? { waitForStaff: true } : {}) },
    'voice',
  );
  pitch.target = () => {
    const q = c.getView().question;
    return q.kind === 'sing' ? q.targetMidi : 60;
  };
  const played = new Set<number>();
  /** v.staffWait as each question's stimulus starts (it is reset to null when the next question begins). */
  const waits = new Map<number, LessonView['staffWait']>();
  c.subscribe(() => {
    const v = c.getView();
    if (v.stage === 'question' && v.phase === 'playback' && !played.has(v.index)) {
      played.add(v.index);
      waits.set(v.index, v.staffWait ?? null);
    }
    opts.host?.(v, c);
  });
  return { c, mc, audio, played, waits };
}

/** A sung-degree lesson (sing-seq on the paired grid: seqPulse !== null), its intro dropped. */
function seqLesson(): LessonDef {
  const l = makeLesson('sing-degrees', 5);
  return { ...l, intro: [] };
}
/** The host signalling each question's own staff as soon as it shows (VexFlow cached: drawn a microtask after). */
const ownSignal = () => {
  const sent = new Set<string>();
  return (v: LessonView, c: LessonController) => {
    if (v.stage !== 'question' || sent.has(v.question.id)) return;
    sent.add(v.question.id);
    c.staffReady(v.question.id);
  };
};

describe('staffReady: the controller waits for the sung staff', () => {
  it("(1) the signal comes before the wait: no wait, staffWait 'latched'", async () => {
    const { c, mc, played, waits } = run(seqLesson(), { waitForStaff: true, host: ownSignal() });
    await c.start();
    await until(() => played.has(0));
    expect(mc.sleeps).not.toContain(1500);
    expect(waits.get(0)).toBe('latched');
    c.dispose();
  });

  it('(2) a question with no drawn staff never waits: a single sung note, and a sing-seq the player taps the beat of', async () => {
    const sing = run({ ...makeLesson('sing-home-five', 5), intro: [] }, { waitForStaff: true });
    await sing.c.start();
    await until(() => sing.played.has(1));
    expect(sing.mc.sleeps).not.toContain(1500);
    sing.c.dispose();
    const l = seqLesson();
    const tapped = { ...l, questions: l.questions.map((q) => ({ ...(q as SingSeqQuestion), tapBeat: { bpm: 80 } })) };
    const t = run(tapped, { waitForStaff: true });
    await t.c.start();
    await until(() => t.played.has(0));
    expect(t.mc.sleeps).not.toContain(1500);
    expect(t.waits.get(0)).toBeNull();
    t.c.dispose();
  });

  it("(5) only the previous question's signal: waits, no stimulus before advance(1500), then 'timeout'", async () => {
    let first: string | null = null;
    const { c, mc, played, audio, waits } = run(seqLesson(), {
      waitForStaff: true,
      host: (v, ctl) => {
        // the staff of question 1 signals; question 2's never does (its screen sends nothing)
        if (v.stage === 'question' && v.index === 0 && !first) ctl.staffReady((first = v.question.id));
      },
    });
    await c.start();
    await until(() => c.getView().index === 1 && mc.pending.size === 1);
    const plays = audio.log.length;
    for (let i = 0; i < 20; i++) await tick();
    expect(played.has(1)).toBe(false);
    expect(audio.log.length).toBe(plays);
    mc.advance(1500);
    await until(() => played.has(1));
    expect(waits.get(1)).toBe('timeout');
    c.dispose();
  });

  it('(6) two questions in a row with the same notes and grid, each with its own signal: no wait on the second', async () => {
    const l = seqLesson();
    const q0 = l.questions[0] as SingSeqQuestion;
    const twins: LessonDef = { ...l, questions: [q0, { ...q0, id: `${q0.id}-twin` }] };
    const { c, mc, played, waits } = run(twins, { waitForStaff: true, host: ownSignal() });
    await c.start();
    await until(() => played.has(1));
    expect(mc.sleeps).not.toContain(1500);
    expect(waits.get(1)).toBe('latched');
    c.dispose();
  });

  it("(8) the signal arrives during the wait: the stimulus plays with no advance, 'signal'", async () => {
    const { c, mc, played, waits } = run(seqLesson(), { waitForStaff: true });
    await c.start();
    await until(() => mc.pending.size === 1);
    expect(played.has(0)).toBe(false);
    c.staffReady(c.getView().question.id);
    await until(() => played.has(0));
    expect(mc.sleeps).toContain(1500);
    expect(waits.get(0)).toBe('signal');
    c.dispose();
  });

  it('(9) the question cancelled during the wait: the wait ends, no stimulus', async () => {
    const { c, mc, played, audio } = run(seqLesson(), { waitForStaff: true });
    await c.start();
    await until(() => mc.pending.size === 1);
    const plays = audio.log.filter((x) => x.startsWith('play')).length;
    c.dispose();
    for (let i = 0; i < 20; i++) await tick();
    expect(mc.pending.size).toBe(0);
    expect(played.has(0)).toBe(false);
    expect(audio.log.filter((x) => x.startsWith('play')).length).toBe(plays);
    // a late signal changes nothing
    c.staffReady(c.getView().question.id);
    await tick();
    expect(played.has(0)).toBe(false);
  });

  it('without waitForStaff (unit tests, the simulator): no wait at all', async () => {
    const { c, mc, played, waits } = run(seqLesson());
    await c.start();
    await until(() => played.has(1));
    expect(mc.sleeps).not.toContain(1500);
    expect(waits.get(0)).toBeNull();
    expect(waits.get(1)).toBeNull();
    c.dispose();
  });
});
