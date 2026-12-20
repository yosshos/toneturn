// Owner 2026-12-20: "find the notes on the staff and play them" showed a long (spoken) feedback after every single note,
// then the next. Rapid-fire item types (one note found and played at a time) are a MODE of the shared question frame: the
// controller flashes (chime, green / red mark, the right note named on a miss) and goes on at once; the summary is the
// debrief's. The rule reads the question (content.isRapidFire), never a topic.
import { describe, expect, it } from 'vitest';
import { TOPIC_GEN } from '../src/engine/topics';
import { genTopic } from '../src/engine/topicKit';
import '../src/engine/topicsInstrument';
import { isRapidFire, RAPID_MS } from '../src/game/content';
import { LessonController } from '../src/game/controller';
import { FakeAudio, FakeMic, FakeTTS, ScriptedPitch, ScriptedTranscriber, immediateClock } from '../src/game/fakes';
import type { LessonDef, Question } from '../src/engine/lesson';

const tick = () => new Promise((r) => setTimeout(r, 0));
async function until(pred: () => boolean, max = 800) {
  for (let i = 0; i < max; i++) {
    if (pred()) return;
    await tick();
  }
  throw new Error('condition not reached');
}

describe('which items are rapid-fire (the principle sweep over every topic)', () => {
  it('exactly the one-note find-and-play items: place, exact register, one target', () => {
    const rapid: string[] = [];
    const other: string[] = [];
    for (const topic of Object.keys(TOPIC_GEN)) {
      const n = TOPIC_GEN[topic].levels?.length ?? 1;
      for (let level = 1; level <= n; level++) {
        let q: Question;
        try {
          q = genTopic(topic, 11, level, 'x') as Question;
        } catch {
          continue;
        }
        (isRapidFire(q) ? rapid : other).push(`${topic}:${level}:${q.kind}`);
        if (isRapidFire(q)) expect(q.kind === 'place' && q.target.length === 1).toBe(true);
      }
    }
    expect(rapid.length).toBeGreaterThan(8);
    expect(rapid.some((x) => x.startsWith('key-read:1'))).toBe(true);
    // a chord, a line, a sung or a spoken item is never rapid
    expect(other.filter((x) => /:(sing|sing-seq|degree-seq|name-seq|grid|rhythm-read)$/.test(x)).length).toBeGreaterThan(0);
  });
});

describe('the controller: a rapid-fire note is a flash, not a sentence', () => {
  const lessonOf = (n: number): LessonDef => ({ id: 'rapid-test', version: 1, skill: 'instrument', scoring: { xpPerCorrect: 10, attemptLimit: 2 }, intro: [], questions: Array.from({ length: n }, (_, i) => genTopic('key-read', 100 + i, 1, `kr${i}`) as Question) }) as unknown as LessonDef;
  const run = async (mode: 'voice' | 'buttons', script: (qs: Question[]) => (string | 'wrong')[]) => {
    const lesson = lessonOf(5);
    const tts = new FakeTTS();
    const c = new LessonController(lesson, { audio: new FakeAudio(), tts, stt: new ScriptedTranscriber([]), mic: new FakeMic(null), pitch: new ScriptedPitch([]), clock: immediateClock, simulated: true }, { inputLang: 'en', outputLang: 'en', naming: 'letter' }, mode);
    const seen: { rapid: boolean | undefined; kind: string }[] = [];
    let last: unknown = null;
    c.subscribe(() => {
      const f = c.getView().feedback;
      if (f && f !== last) seen.push({ rapid: f.rapid, kind: f.kind });
      last = f;
    });
    await c.start();
    const plan = script(lesson.questions);
    for (let i = 0; i < plan.length; i++) {
      await until(() => c.getView().index === i && c.getView().phase === 'listening');
      const q = lesson.questions[i];
      c.answer(plan[i] === 'wrong' ? '1' : String(q.answer));
      // the next note is asked at once: no Continue, no waiting for a spoken line
      await until(() => seen.length > i);
    }
    return { c, tts, seen };
  };

  it('five notes found: five flashes, nothing spoken between them', async () => {
    const { tts, seen } = await run('voice', (qs) => qs.map((q) => String(q.answer)));
    expect(seen.map((s) => s.kind)).toEqual(Array(5).fill('correct'));
    expect(seen.every((s) => s.rapid)).toBe(true);
    // not one feedback sentence ("Yes, F sharp — round 2"): only the intro / brief lines, if any
    expect(tts.spoken.filter((t) => /^(Yes|Right|Correct|That's it|There you go|Exactly)/i.test(t))).toEqual([]);
    // the ask is said once (round 1), not before every note
    expect(tts.spoken.filter((t) => /^Round \d/.test(t))).toHaveLength(1);
  });

  it('a miss tries again, then shows the right note, and moves on without Continue', async () => {
    const lesson = lessonOf(3);
    const c = new LessonController(lesson, { audio: new FakeAudio(), tts: new FakeTTS(), stt: new ScriptedTranscriber([]), mic: new FakeMic(null), pitch: new ScriptedPitch([]), clock: immediateClock, simulated: true }, { inputLang: 'en', outputLang: 'en', naming: 'letter' }, 'buttons');
    const seen: string[] = [];
    let last: unknown = null;
    c.subscribe(() => {
      const f = c.getView().feedback;
      if (f && f !== last) seen.push(`${f.kind}${f.rapid ? '+rapid' : ''}${c.getView().awaitNext ? '+wait' : ''}`);
      last = f;
    });
    await c.start();
    await until(() => c.getView().index === 0 && c.getView().phase === 'listening');
    c.answer('1');
    await until(() => seen.includes('retry+rapid'));
    await until(() => c.getView().phase === 'listening');
    c.answer('1');
    await until(() => c.getView().index === 1);
    expect(seen).toEqual(['retry+rapid', 'reveal+rapid']); // no "+wait": the right note flashes and the next note is asked
    expect(RAPID_MS.hit).toBeLessThan(RAPID_MS.reveal);
  });
});
