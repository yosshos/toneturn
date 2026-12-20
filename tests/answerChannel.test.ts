// Owner 2026-12-20 (memory answer-by-playing): in an instrument course (piano, guitar, bass, drums, voice) a question whose
// answer IS notes is answered by PLAYING on the course instrument through the shared note input — never spoken. Answers that
// are not playable (degree numbers, intervals, chord names) are said or tapped. The Ear & Theory course keeps voice and
// buttons. One pure rule (content.answerChannel) read by the controller and the lesson screen.
// Example: "the 3rd, 2nd and 1st degrees of D major" in the piano course -> play F# E D.
import { describe, expect, it } from 'vitest';
import {
  answerFromMidis,
  answerFromPlaceKey,
  answerFromPlayed,
  LESSON_ORDER,
  makeLesson,
  nameSeqQuestion,
  playAsked,
  playedPlaceKey,
  playSurfaceQuestion,
  playTargetPcs,
  placeKey,
  gradePlace,
  type Question,
} from '../src/engine/lesson';
import { grade, createSession, type SessionState } from '../src/engine/session';
import { answerChannel, answersNotes, hintText, playAsk, roundPrompt } from '../src/game/content';
import { LessonController } from '../src/game/controller';
import { FakeAudio, FakeMic, FakeTTS, ScriptedPitch, ScriptedTranscriber, immediateClock } from '../src/game/fakes';
import { COURSE_IDS } from '../src/engine/courses';
import { TOPIC_GEN } from '../src/engine/topics';
import { genTopic } from '../src/engine/topicKit';
import '../src/engine/topicsInstrument';
import { pc } from '../src/engine/pitch';
import { absNoteQuestion, slashQuestion } from '../src/engine/lesson';
import type { LessonDef } from '../src/engine/lesson';

const INSTRUMENT = COURSE_IDS.filter((c) => c !== 'ear');

/** Every question the engine can make: each registered lesson, and each topic item at every level. */
function allQuestions(): Question[] {
  const out: Question[] = [];
  for (const id of LESSON_ORDER) {
    try {
      out.push(...makeLesson(id, 12345).questions);
    } catch {
      /* a lesson that needs more than an id */
    }
  }
  for (const topic of Object.keys(TOPIC_GEN)) {
    const n = TOPIC_GEN[topic].levels?.length ?? 1;
    for (let level = 1; level <= n; level++) {
      try {
        out.push(genTopic(topic, 7, level, `t-${topic}-${level}`) as Question);
      } catch {
        /* a level with no item */
      }
    }
  }
  return out;
}
const QS = [...allQuestions(), absNoteQuestion('a1', 'F', () => 0.3, ['C', 'D', 'E', 'F', 'G', 'A'], 1200), absNoteQuestion('a2', 'B', () => 0.7, ['C', 'D', 'E', 'F', 'G', 'B'], 1200, true), slashQuestion('s1', pc('C'), 'third'), slashQuestion('s2', pc('F'), 'other', 5)];
const D = pc('D');

describe('the answer channel, over every question type and every course', () => {
  it('has a real corpus (note answers and non-note answers both)', () => {
    const kinds = new Set(QS.map((q) => q.kind));
    for (const k of ['note-name', 'name-seq', 'abs-note', 'slash', 'degree', 'interval', 'quality', 'choice']) expect(kinds.has(k as Question['kind']), k).toBe(true);
  });

  it('the Ear course never plays: every question keeps voice and buttons', () => {
    for (const q of QS) {
      expect(answerChannel(q, 'ear'), q.kind).toBe('say-or-tap');
      expect(answerChannel(q, undefined), q.kind).toBe('say-or-tap');
    }
  });

  it('an instrument course: a note answer is played, nothing else is', () => {
    for (const course of INSTRUMENT)
      for (const q of QS) {
        const ch = answerChannel(q, course);
        if (answersNotes(q)) expect(ch, `${course}:${q.kind}`).toBe('play');
        else expect(ch, `${course}:${q.kind}`).toBe('say-or-tap');
        // the rule and the engine's own reading of the answer agree: a played kind has notes to play
        if (ch === 'play') expect(playTargetPcs(q), `${course}:${q.kind}`).not.toBeNull();
      }
  });

  it('every kind that answers notes by name is played; degrees, intervals and chords never are', () => {
    const played = new Set(QS.filter((q) => answerChannel(q, 'keys') === 'play').map((q) => q.kind));
    for (const k of ['note-name', 'name-seq', 'abs-note', 'slash']) expect(played.has(k as Question['kind']), k).toBe(true);
    for (const k of ['degree', 'degree-seq', 'interval', 'quality', 'inversion', 'seventh', 'progression', 'cadence', 'mode-id', 'tf', 'wrong-note']) expect(played.has(k as Question['kind']), k).toBe(false);
  });

  it('playing the notes asked is the right answer, graded by the one grader; another note is wrong', () => {
    let n = 0;
    for (const q of QS) {
      const want = playTargetPcs(q);
      if (!want || q.kind === 'place') continue;
      n++;
      const right = answerFromPlayed(q, want);
      expect(right, q.kind).toBe(q.answer);
      const wrongPcs = want.map((p, i) => (i === 0 ? (p + 1) % 12 : p));
      const wrong = answerFromPlayed(q, wrongPcs);
      expect(wrong, q.kind).not.toBeNull();
      expect(wrong, q.kind).not.toBe(q.answer);
      // through the real grader
      const s: SessionState = { ...createSession({ id: 'x', version: 1, skill: 'notes', scoring: { xpPerCorrect: 10, attemptLimit: 3 }, intro: [], questions: [q] } as unknown as LessonDef), phase: 'listening' };
      expect(grade(s, s.turn, 0, right!, 'buttons')[1].kind, q.kind).toBe('correct');
      expect(grade(s, s.turn, 0, wrong!, 'buttons')[1].kind, q.kind).not.toBe('correct');
    }
    expect(n).toBeGreaterThan(10);
  });

  it('a wrong played note is never shown as a raw code: it is a spelled note of the question', () => {
    for (const q of QS) {
      const want = playTargetPcs(q);
      if (!want || q.kind === 'place' || q.kind === 'name-seq') continue;
      for (let p = 0; p < 12; p++) {
        const a = answerFromPlayed(q, [p]);
        expect(String(a), q.kind).toMatch(/^[A-G](-?\d)$/);
      }
    }
  });

  it('the surface question of a played answer asks the same notes, octave-free, and its key round-trips', () => {
    for (const q of QS) {
      const pq = playSurfaceQuestion(q);
      if (!playTargetPcs(q) || q.kind === 'place') {
        expect(pq, q.kind).toBeNull();
        continue;
      }
      expect(pq, q.kind).not.toBeNull();
      expect(pq!.match).toBe('pc');
      expect(pq!.target.map((m) => m % 12)).toEqual(playTargetPcs(q));
      // the notes entered on the surface (any octave) give the question's own answer
      const key = placeKey(pq!, pq!.target.map((m) => m + 12));
      expect(answerFromPlaceKey(q, key), q.kind).toBe(q.answer);
      expect(gradePlace(pq!, key).score).toBe(1);
      // the answered surface shows what was given
      expect(playedPlaceKey(q, String(q.answer))).toBe(playTargetPcs(q)!.join('.'));
    }
  });
});

describe('the owner example: the 3rd, 2nd and 1st degrees of D major in the piano course', () => {
  const q = nameSeqQuestion('x', D, [3, 2, 1], 'degrees');
  it('is played, not said', () => {
    expect(answerChannel(q, 'keys')).toBe('play');
    expect(playAsk(q, 'en', 'keys')).toMatch(/^Play degrees 3/);
    expect(playAsk(q, 'he', 'keys')).toMatch(/^נגנו/);
    expect(roundPrompt(q, 'en', 'letter', 1, 'keys')).toMatch(/play degrees/i);
    expect(hintText(q, 'en', true, 'keys')).toMatch(/^Play/);
    // the Ear course still says it
    expect(roundPrompt(q, 'en', 'letter', 1)).toMatch(/which notes are degrees/i);
    expect(hintText(q, 'en', true)).toMatch(/Say the note names/);
  });
  it('F# E D (octave-free, in any order of octaves) is right', () => {
    expect(playAsked(q)).toBe(3);
    expect(answerFromMidis(q, [66, 64, 62])).toBe(q.answer);
    expect(answerFromMidis(q, [54, 76, 50])).toBe(q.answer);
  });
  it('G-flat is F-sharp: the played note sounds the same, so the spelling is the question\'s', () => {
    // a keyboard has one key for F# and Gb: the pitch class decides
    expect(answerFromPlayed(q, [6, 4, 2])).toBe(q.answer);
  });
  it('a wrong note is wrong; too few notes wait', () => {
    expect(answerFromMidis(q, [66, 64])).toBeNull();
    expect(answerFromMidis(q, [66, 65, 62])).not.toBe(q.answer);
    expect(answerFromMidis(q, [66, 65, 62])).toBe('F1.F0.D0');
  });
  it('the Voice course sings it', () => {
    expect(answerChannel(q, 'voice')).toBe('play');
    expect(playAsk(q, 'en', 'voice')).toMatch(/^Sing degrees/);
    expect(playAsk(q, 'he', 'voice')).toMatch(/^שירו/);
  });
});

describe('the controller: a played note answer is never listened for', () => {
  const lesson = (): LessonDef => ({ id: 'play-test', version: 1, skill: 'notes', scoring: { xpPerCorrect: 10, attemptLimit: 3 }, intro: [], questions: [nameSeqQuestion('p1', D, [3, 2, 1], 'degrees')] }) as unknown as LessonDef;
  const tick = () => new Promise((r) => setTimeout(r, 0));
  async function until(pred: () => boolean, max = 800) {
    for (let i = 0; i < max; i++) {
      if (pred()) return;
      await tick();
    }
    throw new Error('condition not reached');
  }
  const make = (course: 'keys' | 'ear' | 'voice' | 'guitar' | 'bass' | 'drums', spoken: string[]) => {
    const stt = new ScriptedTranscriber(spoken);
    const tts = new FakeTTS();
    const c = new LessonController(lesson(), { audio: new FakeAudio(), tts, stt, mic: new FakeMic(null), pitch: new ScriptedPitch([]), clock: immediateClock, simulated: true }, { inputLang: 'en', outputLang: 'en', naming: 'letter', course }, 'voice');
    return { c, stt, tts };
  };

  it.each(['keys', 'guitar', 'bass', 'drums', 'voice'] as const)('%s course: voice mode opens no recogniser; the played answer grades', async (course) => {
    const { c, stt, tts } = make(course, ['F sharp E D']);
    await c.start();
    await until(() => c.getView().phase === 'listening');
    expect(stt.listens).toBe(0);
    // the round prompt asks for playing (singing in the Voice course), not saying
    expect(tts.spoken.join(' ')).toMatch(course === 'voice' ? /sing degrees/i : /play degrees/i);
    c.answer(answerFromMidis(lesson().questions[0], [66, 64, 62])!);
    await until(() => c.getView().stage === 'complete');
    expect(c.getView().session.records[0].outcome).toBe('correct');
    expect(c.getView().session.records[0].attempts[0].modality).not.toBe('voice');
    expect(stt.listens).toBe(0);
  });

  it('the Ear course still listens for the spoken answer', async () => {
    const { c, stt } = make('ear', ['F sharp E D']);
    await c.start();
    await until(() => c.getView().stage === 'complete');
    expect(c.getView().session.records[0].outcome).toBe('correct');
    expect(stt.listens).toBeGreaterThan(0);
  });
});
