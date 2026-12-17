// Fix list 2026-12-02 item 16: in the Ear course a sung note is graded on being the right note (intonation is
// information); the Voice course keeps its pass band (vocal.passCents) and the exact octave.
import { describe, expect, it } from 'vitest';
import { EAR_PASS_CENTS, earNoteInfo, earSeqInfo, earSeqMiss, sungNoteCounts, sungRule } from '../src/engine/sungRule';
import { gradeSungSequence } from '../src/engine/memory';
import { makeLesson, type SingSeqQuestion } from '../src/engine/lesson';
import { LessonController } from '../src/game/controller';
import { FakeAudio, FakeMic, FakeTTS, ScriptedPitch, ScriptedTranscriber, immediateClock, sungSequence, type SingStep } from '../src/game/fakes';

const until = async (f: () => boolean) => {
  for (let i = 0; i < 2000 && !f(); i++) await new Promise((r) => setTimeout(r, 0));
  expect(f()).toBe(true);
};

/** E♭ major triad, as the Ear lesson writes it (E♭4 G4 B♭4). */
const EB = [63, 67, 70];
const cents = (midis: number[], cs: number[]) => midis.map((m, i) => m + cs[i] / 100);
const ear = sungRule('ear');
const voice = sungRule('voice', 1300);
const asEar = { ownTuning: ear.ownTuning, octaveFree: ear.octaveFree };
const asVoice = { ownTuning: voice.ownTuning, octaveFree: voice.octaveFree };

describe('one rule per course', () => {
  it('Ear: the right note (65 ¢ band, own tuning, any octave); Voice: its pass band, exact octave', () => {
    expect(ear).toEqual({ course: 'ear', passCents: EAR_PASS_CENTS, ownTuning: true, octaveFree: true });
    expect(sungRule(undefined).course).toBe('ear');
    expect(sungRule('keys').course).toBe('ear');
    expect(voice).toEqual({ course: 'voice', passCents: 60, ownTuning: false, octaveFree: false });
    expect(sungRule('voice', 1100).passCents).toBe(65);
    expect(sungNoteCounts(-45, ear)).toBe(true);
    expect(sungNoteCounts(70, voice)).toBe(false);
    expect(sungNoteCounts(100, ear)).toBe(false);
  });
});

describe('sung sequences: Ear vs Voice', () => {
  it('a take 30–45 ¢ off passes in Ear, with its tuning reported', () => {
    const g = gradeSungSequence(sungSequence(cents(EB.map((m) => m - 12), [-40, -30, -45])), EB, ear.passCents, asEar);
    expect(g.pass).toBe(true);
    expect(g.tuning).toBe(-40);
    expect(earSeqInfo(g.tuning ?? null, g.octaveNotes ?? [], 'en')).toBe('Right notes — sung a little low throughout (−40¢)');
  });

  it('sung flat throughout with one note further off: Ear counts it (own tuning), Voice fails it', () => {
    const take = sungSequence(cents(EB.map((m) => m - 12), [-40, -85, -45]));
    const e = gradeSungSequence(take, EB, ear.passCents, asEar);
    expect(e.pass).toBe(true);
    const v = gradeSungSequence(take, EB, voice.passCents, asVoice);
    expect(v.pass).toBe(false);
    expect(v.notes.map((n) => n.status)).toEqual(['ok', 'wrong', 'ok']);
  });

  it('a note 85 ¢ off in an otherwise in-tune take is nearer another note: wrong in both', () => {
    const take = sungSequence(cents(EB, [0, -85, 5]));
    expect(gradeSungSequence(take, EB, ear.passCents, asEar).pass).toBe(false);
    expect(gradeSungSequence(take, EB, voice.passCents, asVoice).pass).toBe(false);
  });

  it('a semitone off fails in both — one note, or the whole triad in the wrong key', () => {
    const one = sungSequence([63, 66, 70]); // G♭ for G: the minor triad
    expect(gradeSungSequence(one, EB, ear.passCents, asEar).pass).toBe(false);
    expect(gradeSungSequence(one, EB, voice.passCents, asVoice).pass).toBe(false);
    const key = sungSequence(cents([64, 68, 71], [-10, 5, -5])); // E major
    expect(gradeSungSequence(key, EB, ear.passCents, asEar).pass).toBe(false);
    expect(gradeSungSequence(key, EB, voice.passCents, asVoice).pass).toBe(false);
  });

  it('an octave displacement counts in Ear with an info line; Voice calls it octave off', () => {
    const take = sungSequence([51, 55, 46]); // the fifth sung below the root
    const e = gradeSungSequence(take, EB, ear.passCents, asEar);
    expect(e.pass).toBe(true);
    expect(e.octaveNotes).toEqual([2]);
    expect(earSeqInfo(e.tuning ?? null, e.octaveNotes ?? [], 'en')).toBe('Right notes — note 3 in another octave');
    const v = gradeSungSequence(take, EB, voice.passCents, asVoice);
    expect(v.pass).toBe(false);
    expect(v.octaveOff).toBe(1);
  });

  it('defaults stay the strict, octave-exact reading', () => {
    const g = gradeSungSequence(sungSequence([60, 64, 67, 60]), [60, 64, 67, 72]);
    expect(g.pass).toBe(false);
    expect(g.tuning).toBeUndefined();
  });
});

describe('Ear copy: one line, information, en + he', () => {
  it('names intonation as information and a miss by its note', () => {
    expect(earNoteInfo(-40, 0, 'en')).toBe('Right note — a little low (−40¢)');
    expect(earNoteInfo(42, 0, 'he')).toBe('הצליל הנכון — קצת גבוה (+42¢)');
    expect(earNoteInfo(0, -1, 'en')).toBe('Right note — an octave lower');
    expect(earNoteInfo(10, 0, 'en')).toBeNull();
    expect(earSeqInfo(-30, [2], 'he')).toBe('הצלילים הנכונים — כולו קצת נמוך (−30¢); צליל 3 באוקטבה אחרת');
    expect(earSeqMiss(['ok', 'wrong', 'ok'], 0, 'en')).toBe('Note 2: a different note');
    expect(earSeqMiss(['ok', 'ok', 'missed'], 1, 'he')).toBe('צליל 3 לא נשמע; צליל נוסף');
    for (const s of [earNoteInfo(-40, 1, 'en'), earSeqInfo(-40, [0], 'en'), earSeqMiss(['wrong'], 2, 'en')]) {
      expect(s).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(s).not.toMatch(/\n/);
    }
  });
});

function lessonRun(id: 'sing-home-five' | 'sing-degrees', sing: (qs: ReturnType<typeof makeLesson>['questions']) => SingStep[], course: 'ear' | 'voice') {
  const lesson = makeLesson(id, 5);
  const pitch = new ScriptedPitch(sing(lesson.questions));
  const tts = new FakeTTS();
  const c = new LessonController(
    lesson,
    { audio: new FakeAudio(), tts, stt: new ScriptedTranscriber([]), mic: new FakeMic(), pitch, clock: immediateClock, simulated: true },
    { inputLang: 'en', outputLang: 'en', naming: 'letter', course },
    'voice',
  );
  pitch.target = () => {
    const q = c.getView().question;
    return q.kind === 'sing' ? q.targetMidi : 60;
  };
  return { c, tts };
}

describe('lesson controller: the course decides', () => {
  it('Ear: single notes 40–45 ¢ off are the right note, said as information', async () => {
    const { c, tts } = lessonRun('sing-home-five', () => [40, -45, 0], 'ear');
    await c.start();
    await until(() => c.getView().stage === 'complete');
    expect(c.getView().session.records.map((r) => r.outcome)).toEqual(['correct', 'correct', 'correct']);
    // (the feedback leads the one line it shares with the next round's prompt: speech/takeSpeech.ts)
    expect(tts.spoken.some((t) => t.startsWith('Right note — a little high (+40¢)'))).toBe(true);
    expect(tts.spoken.some((t) => t.startsWith('Right note — a little low (−45¢)'))).toBe(true);
  });

  it('a single note above the Voice band fails in Voice; a semitone off fails in Ear', async () => {
    const v = lessonRun('sing-home-five', () => [70, 0, 0, 0], 'voice');
    await v.c.start();
    await until(() => v.c.getView().stage === 'complete');
    expect(v.c.getView().session.records[0].outcome).toBe('correct-retry');
    const e = lessonRun('sing-home-five', () => [100, 0, 0, 0], 'ear');
    await e.c.start();
    await until(() => e.c.getView().stage === 'complete');
    expect(e.c.getView().session.records[0].outcome).toBe('correct-retry');
    expect(e.c.getView().session.records[0].attempts[0].answer).toBe('wrong');
  });

  it('Ear: a sung sequence a little flat with a note in another octave passes; Voice does not', async () => {
    // Every item sung an octave low, 40 ¢ flat, the last note a further octave down.
    const steps = (qs: ReturnType<typeof makeLesson>['questions']): SingStep[] =>
      qs.map((q) => {
        const m = (q as SingSeqQuestion).midis.map((x, i, a) => x - 12 - (i === a.length - 1 ? 12 : 0) - 0.4);
        return { midis: m };
      });
    const e = lessonRun('sing-degrees', steps, 'ear');
    await e.c.start();
    await until(() => e.c.getView().stage === 'complete');
    expect(e.c.getView().session.records.map((r) => r.outcome)).toEqual(['correct', 'correct', 'correct']);
    // (2026-12-17: the verdict and this remark are ONE utterance — speech/takeSpeech.ts)
    expect(e.tts.spoken.some((x) => /Right notes — sung a little low throughout \(−40¢\); note 3 in another octave$/.test(x))).toBe(true);
    const v = lessonRun('sing-degrees', (qs) => [...steps(qs), ...qs.map((q) => ({ midis: (q as SingSeqQuestion).midis }))], 'voice');
    await v.c.start();
    await until(() => v.c.getView().session.records[0].outcome !== 'pending');
    expect(v.c.getView().session.records[0].attempts[0].answer).toBe('wrong');
    v.c.dispose();
  });
});
