// Owner bug 2026-12-17 (repeated, live): after a take in the Piece coach Toni said the next step TWICE in two wordings with
// a pause ("And now bars 21 to 24, no tempo." ... "Please play bars 21 to 24, no tempo."). One transition = ONE speech call,
// ONE sentence: what the take earned + the instruction for the next take, the same words on screen.
import { describe, expect, it } from 'vitest';
import { BetweenTakes, LINE_BREATH_MS } from '../src/engine/piece/between';
import { takeTransition, type TransitionIn } from '../src/engine/piece/transition';
import { composeTake, speakTake, type TakeSpeaker } from '../src/speech/takeSpeech';

/** The piece coach's chain, as Pieces.tsx wires it: the line -> BetweenTakes.after -> say -> speakTake -> the speaker. */
async function transition(i: Partial<TransitionIn> & { lang: 'en' | 'he' }) {
  const calls: { text: string; parts?: readonly string[] }[] = [];
  const spy: TakeSpeaker<'en' | 'he'> = { speak: async (text, _l, _s, _v, parts) => void calls.push({ text, ...(parts ? { parts } : {}) }) };
  let went = 0;
  const base: TransitionIn = { take: true, rest: false, wrong: 0, clean: true, issue: null, recovery: null, coachLine: null, same: false, flowOn: false, brief: null, ahead: false, short: null, twice: false, stepLine: false, ...i };
  const tr = takeTransition(base);
  const b = new BetweenTakes({ speak: (lines, signal) => speakTake(spy, base.lang, signal, { feedback: lines }).done, go: () => void went++, gapMs: 0 });
  b.after([tr.line ?? ''].filter(Boolean));
  await new Promise((r) => setTimeout(r, 20));
  // the next take follows after the breath that now follows every line (owner 2026-12-18)
  await new Promise((r) => setTimeout(r, LINE_BREATH_MS + 60));
  return { calls, tr, went };
}

const BRIEF = { en: 'Right hand alone, bars 21–24, no tempo.', he: 'יד ימין לבד, תיבות 21–24, בלי טמפו.' };

describe('a transition: one speech call, feedback + instruction in one sentence', () => {
  it('clean, then a new hand: the flow line is not said beside the brief', async () => {
    const r = await transition({ lang: 'en', clean: true, coachLine: 'Left hand clean. Now the right hand.', stepLine: true, flowOn: false, brief: BRIEF.en, ahead: true });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].text).toBe('Passed — right hand alone, bars 21–24, no tempo.');
    expect(r.calls[0].parts).toEqual([r.calls[0].text]);
    expect(r.tr.line).toBe(r.calls[0].text); // the screen shows what is said
    expect(r.went).toBe(1);
  });
  it('misses, then a new stage: the count and the instruction', async () => {
    const r = await transition({ lang: 'en', clean: false, wrong: 2, coachLine: 'Clean without tempo — the tempo ladder opens.', stepLine: true, brief: 'Bars 21–24 at tempo 60.', ahead: false });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].text).toBe('2 wrong notes — bars 21–24 at tempo 60.');
  });
  it('a tempo step on the same passage: the coach line is the one line', async () => {
    const r = await transition({ lang: 'en', same: true, flowOn: true, coachLine: 'Clean — up to ♩ = 66.' });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].text).toBe('Clean — up to ♩ = 66.');
  });
  it('a miss on the same passage: the count and "again", nothing else', async () => {
    const r = await transition({ lang: 'en', same: true, flowOn: true, clean: false, wrong: 2 });
    expect(r.calls.map((c) => c.text)).toEqual(['2 wrong notes — again.']);
  });
  it('a new passage of the same kind: the count and "Now bars", the bars once', async () => {
    const r = await transition({ lang: 'en', flowOn: true, ahead: true, clean: false, wrong: 1, coachLine: 'Adding the next part: bars 5–8.', short: 'Now bars 5–8, ♩ = 60.', brief: 'Bars 5–8 at tempo 60.' });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].text).toBe('1 wrong note — now bars 5–8, ♩ = 60.');
    expect(r.calls[0].text.match(/5–8/g)).toHaveLength(1);
  });
  it('a spot change whose coach line names the bars itself: said once, no brief beside it', async () => {
    const r = await transition({ lang: 'en', flowOn: false, ahead: true, coachLine: 'Now a run: bars 1–8, ♩ = 60.', brief: null, twice: false });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].text).toBe('Now a run: bars 1–8, ♩ = 60.');
  });
  it('a coach line and a brief naming the same bars: the bars once (twice)', async () => {
    const r = await transition({ lang: 'en', clean: true, flowOn: false, ahead: true, coachLine: 'Adding the next part: bars 21–24.', brief: 'Bars 21–24 at tempo 60.', twice: true });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].text).toBe('Passed — bars 21–24 at tempo 60.');
  });
  it('a coach line that names the bars beside a brief that names them (no event bars): the instruction yields', async () => {
    const r = await transition({ lang: 'en', clean: true, flowOn: false, ahead: true, coachLine: 'Adding the touch: bars 21–24.', brief: 'Bars 21–24 at tempo 60.' });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].text.match(/21–24/g)).toHaveLength(1);
  });
  it('Hebrew: one call, the bars and the tempo as left-to-right runs', async () => {
    const r = await transition({ lang: 'he', clean: true, coachLine: 'יד ימין נקייה. עכשיו יד שמאל.', stepLine: true, brief: BRIEF.he, ahead: true });
    expect(r.calls).toHaveLength(1);
    expect(r.calls[0].text).toBe('עבר — יד ימין לבד, תיבות \u206621–24\u2069, בלי טמפו.');
    expect(r.tr.line).toBe(r.calls[0].text);
  });
  it('the rest question closes the same single line', async () => {
    const tr = takeTransition({ lang: 'en', take: true, rest: true, wrong: 2, clean: false, issue: null, recovery: null, coachLine: 'Accuracy is slipping — a good moment for a short break.', same: false, flowOn: true, brief: null, ahead: false, short: null, twice: false, stepLine: false });
    expect(tr.restLine).toBe('2 wrong notes. Take a break?');
  });
  it('a plan change without a take says the task brief once, after its own line', () => {
    const tr = takeTransition({ lang: 'en', take: false, rest: false, wrong: 0, clean: false, issue: null, recovery: null, coachLine: 'Bars chosen.', same: false, flowOn: false, brief: BRIEF.en, ahead: false, short: null, twice: false, stepLine: false });
    expect(tr.line).toBe('Bars chosen — right hand alone, bars 21–24, no tempo.');
  });
});

describe('composeTake', () => {
  it('drops a repeated piece and lets a longer one replace a shorter one inside it', () => {
    expect(composeTake({ feedback: ['Clean.', 'Clean — up to ♩ = 66.'] }).pieces).toEqual(['Clean — up to ♩ = 66.']);
    expect(composeTake({ feedback: ['Passed.', 'passed'] }).pieces).toEqual(['Passed.']);
  });
  it('an instruction whose bars the feedback already names is dropped', () => {
    expect(composeTake({ feedback: ['Adding the next part: bars 5–8.'], next: ['Now bars 5–8, ♩ = 60.'] }, { sentence: true }).line).toBe('Adding the next part: bars 5–8.');
  });
  it('one sentence: the head loses its full stop, the instruction its capital', () => {
    expect(composeTake({ feedback: ['2 wrong notes.'], next: ['Right hand alone, bars 21–24, no tempo.'] }, { sentence: true }).line).toBe('2 wrong notes — right hand alone, bars 21–24, no tempo.');
  });
  it('the pieces go along with the one utterance (what is said of them: speech/spokenTake.ts)', () => {
    const calls: unknown[][] = [];
    speakTake({ speak: async (...a) => void calls.push(a) }, 'en', new AbortController().signal, { feedback: ['Clean.', 'Faster.'] });
    expect(calls).toHaveLength(1);
    expect(calls[0][4]).toEqual(['Clean.', 'Faster.']);
  });
});

// Owner 2026-12-21 (practice, in Hebrew): "Toni said nothing at the start and was inconsistent through the session". Hebrew is never
// spoken, so the toast is the only voice: with a spoken line the toast is the one phrase of what the take earned (Toni says the
// rest); with a line that is only read (`voiced` false) it carries all of what the take earned — the coach's step too — and still
// never the instruction for the next take (the task line has it).
describe('the toast beside a line that is only read', () => {
  const base: TransitionIn = { lang: 'he', take: true, rest: false, wrong: 2, clean: false, issue: null, recovery: null, coachLine: 'קצת יותר לאט: ♩ = 58.', same: false, flowOn: true, brief: null, ahead: false, short: null, twice: false, stepLine: false };
  it('voiced (the default): the first phrase alone', () => {
    const t = takeTransition(base).toast!;
    expect(t).toContain('2');
    expect(t).not.toContain('לאט');
  });
  it('read only: what the take earned and the coach\'s step, one line, never the next instruction', () => {
    const t = takeTransition({ ...base, voiced: false }).toast!;
    expect(t).toContain('2');
    expect(t).toContain('קצת יותר לאט');
    expect(t).not.toContain('עכשיו');
    // (a take that moves on to other bars: the short "Now bars 5–8" is the instruction, not a toast; the step line steps aside)
    expect(takeTransition({ ...base, voiced: false, short: 'עכשיו תיבות 5–8, ♩ = 60.' }).toast).not.toContain('עכשיו');
  });
  it('a clean take with a step: the step is the toast either way (it is the one phrase)', () => {
    const t = takeTransition({ ...base, wrong: 0, clean: true, voiced: false }).toast!;
    expect(t).toContain('קצת יותר לאט');
  });
});
