// Owner 2026-12-20: "F# E D" (and degree answers) said clearly was marked wrong, then the feedback showed exactly "F# E D".
// Causes found (probe over the recognizer's real shapes): (1) two fast letters come back as one word ("F sharp ED": the
// E and D were lost, the answer was F♯ alone); (2) a spaced "F #" kept no sharp (F, not F♯); (3) "Fsharp" lost its F;
// (4) the recognizer ends a non-continuous take at the first pause, so "F sharp ... E ... D" arrived as "F sharp" and a
// one-note answer to a three-note question was graded wrong. Fixes: prepNoteText (parser.ts), the asked count preferring
// the guess with every item, ListenOptions.hold (webspeech.ts) and a short sequence asked again, never graded.
import { describe, expect, it } from 'vitest';
import { nameSeqQuestion, degreeSeqQuestion } from '../src/engine/lesson';
import { holdFor, parseAnswer, partialText, seqAsked, seqCount } from '../src/game/content';
import { parseNoteName, parseNoteNameSequence, prepNoteText } from '../src/engine/parser';

const D = { letter: 'D' as const, acc: 0 as const };
const q = nameSeqQuestion('x', D, [3, 2, 1], 'sound'); // F♯ E D, the owner's item
const said = (alts: string[]) => {
  const r = parseAnswer(q, alts, 'letter', null);
  return r.kind === 'answer' ? r.value : r.kind;
};

describe('a spoken note sequence, every shape the recognizer returns', () => {
  it.each([
    'F# E D', 'F sharp E D', 'F sharp, E, D', 'F sharp. E. D.', 'f-sharp e d', 'F♯ E D', 'F # E D', 'F#E D', 'Fsharp E D', 'FSharp, ed',
    'F sharp ED', 'F sharp Ed', 'eff sharp ee dee', 'F sharp E, D', 'f sharp e d.',
  ])('%s → F♯ E D', (t) => expect(said([t])).toBe('F1.E0.D0'));

  it('flats and mixed letters: B♭ E♭ A♭ / Bb Eb Ab / "bflat e flat"', () => {
    const q2 = nameSeqQuestion('y', { letter: 'B', acc: -1 }, [1, 4, 7], 'sound');
    const r = (t: string) => { const x = parseAnswer(q2, [t], 'letter', null); return x.kind === 'answer' ? x.value : x.kind; };
    expect(r('Bb Eb A')).toBe('B-1.E-1.A0');
    expect(r('B♭ E♭ A')).toBe('B-1.E-1.A0');
    expect(r('Bflat, E-flat, A')).toBe('B-1.E-1.A0');
    expect(r('eight flat')).toBe('A-1');
  });

  it('a single note keeps its accidental in every shape; plain words are not read as notes', () => {
    const one = (t: string) => { const r = parseNoteName(t, 'letter'); return r.kind === 'answer' ? `${r.value.letter}${r.value.acc}` : r.kind; };
    for (const t of ['F# ', 'F #', 'F sharp', 'Fsharp', 'f-sharp', 'F♯']) expect(one(t)).toBe('F1');
    for (const t of ['Bb', 'B flat', 'bflat', 'B♭', 'b-flat']) expect(one(t)).toBe('B-1');
    expect(one('bad')).toBe('unrecognized'); // a word, not B-A-D, when ONE note is asked
    expect(one('be')).toBe('B0');
  });

  it('a word of note letters is its letters, only where a sequence is asked ("bad", "dad", "fed", "cab")', () => {
    expect(parseNoteNameSequence('bad', 'letter')).toMatchObject({ kind: 'answer', value: 'B0.A0.D0' });
    expect(parseNoteNameSequence('dad', 'letter')).toMatchObject({ value: 'D0.A0.D0' });
    expect(prepNoteText('F sharp ED', true)).toContain('E D');
    // table words stay whole: "be" is B, not B-E
    expect(parseNoteNameSequence('be', 'letter')).toMatchObject({ value: 'B0' });
  });

  it('Hebrew: letter names and solfege with דיאז / במול', () => {
    const r = (t: string, v: 'letter' | 'solfege') => { const x = parseNoteNameSequence(t, v); return x.kind === 'answer' ? x.value : x.kind; };
    expect(r('אף דיאז אי די', 'letter')).toBe('F1.E0.D0');
    expect(r('פה דיאז מי רה', 'solfege')).toBe('F1.E0.D0');
    expect(r('סי במול מי במול', 'solfege')).toBe('B-1.E-1');
  });

  it('the guess with every asked note beats a shorter first guess (the count is asked, never the answer)', () => {
    expect(seqAsked(q)).toBe(3);
    expect(said(['F sharp', 'F sharp E D'])).toBe('F1.E0.D0');
    expect(said(['F sharp e', 'F sharp E D', 'F'])).toBe('F1.E0.D0');
    // no guess complete: the first answer stays (the controller asks for all of it, it is never graded)
    expect(said(['F sharp', 'F sharp E'])).toBe('F1');
    expect(seqCount(q, 'F1.E0')).toBe(2);
  });
});

describe('a sequence that comes back short is asked again, in the player\'s words', () => {
  it('partialText names what was heard (names with ♯, never a key) in both languages', () => {
    expect(partialText(q, 'F1', 'en')).toBe('I heard F sharp. Say all 3 notes, in order.');
    expect(partialText(q, 'F1.E0', 'he')).toContain('שמעתי');
    expect(partialText(q, 'F1.E0', 'en')).not.toMatch(/[A-G]\d/);
  });
  it('holdFor: done once the words parse to every asked item, only for sequences', () => {
    const h = holdFor(q, 'letter', null)!;
    expect(h.gapMs).toBeGreaterThan(1000);
    expect(h.done('F sharp')).toBe(false);
    expect(h.done('F sharp E')).toBe(false);
    expect(h.done('F sharp E D')).toBe(true);
    const ds = degreeSeqQuestion('z', D, [1, 3, 5], 1000);
    const hd = holdFor(ds, 'letter', null)!;
    expect(hd.done('one three')).toBe(false);
    expect(hd.done('one three five')).toBe(true);
    expect(hd.done('135')).toBe(true);
    expect(holdFor({ ...q, kind: 'note-name' } as never)).toBeUndefined();
  });
  it('degree sequences: digits, words, glued, Hebrew', () => {
    const ds = degreeSeqQuestion('z', D, [1, 3, 5], 1000);
    const r = (t: string) => { const x = parseAnswer(ds, [t], 'letter', null); return x.kind === 'answer' ? x.value : x.kind; };
    for (const t of ['1 3 5', 'one three five', '135', 'one, three, five.', '1-3-5', 'אחת שלוש חמש']) expect(r(t)).toBe('1-3-5');
  });
});

describe('the controller: a short spoken sequence is never a wrong answer', () => {
  it('"F sharp" of three notes is asked again (no attempt, no miss); then the whole answer is right', async () => {
    const { LessonController } = await import('../src/game/controller');
    const { FakeAudio, FakeMic, FakeTTS, ScriptedPitch, ScriptedTranscriber, immediateClock } = await import('../src/game/fakes');
    const stt = new ScriptedTranscriber(['F sharp', 'F# E D']);
    const lesson = { id: 'seq-test', version: 1, skill: 'note-naming', scoring: { xpPerCorrect: 10, attemptLimit: 2 }, intro: [], questions: [q] } as never;
    const tts = new FakeTTS();
    const c = new LessonController(lesson, { audio: new FakeAudio(), tts, stt, mic: new FakeMic(null), pitch: new ScriptedPitch([]), clock: immediateClock, simulated: true }, { inputLang: 'en', outputLang: 'en', naming: 'letter' }, 'voice');
    await c.start();
    for (let i = 0; i < 500 && c.getView().stage !== 'complete'; i++) await new Promise((r) => setTimeout(r, 0));
    const rec = c.getView().session.records[0];
    expect(rec.outcome).toBe('correct');
    expect(rec.attempts).toHaveLength(1); // the short take was not an attempt
    expect(tts.spoken.some((t) => /I heard F sharp\. Say all 3 notes/.test(t))).toBe(true);
  });
});
