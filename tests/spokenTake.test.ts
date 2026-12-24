// Owner 2026-12-23: "Toni is still not consistent. He starts with a big delay, and he does not always speak." The cause: a line
// with a number in it has no recording, so it was made on the device — seconds late, or given up. Now every take line is said by
// recorded words (speech/spokenTake.ts). These tests walk the builders of the lines and hold each to it: every line of every
// module has something to say, all of it recorded, the verdict right, and the tempo named is the next take's.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { lookup, type VoiceManifest } from '../src/speech/voice/manifest';
import { saidWhole, spokenTake, takeVocabulary, tempiAround, verdictSaid } from '../src/speech/spokenTake';
import { LADDER_LINES, nextTail, PHRASES, retryLine, RUN_LINES, SPOT_LINES, tempoPhrase } from '../src/engine/drills/coachPhrases';
import { takeTransition, type TransitionIn } from '../src/engine/piece/transition';
import { handoffLine } from '../src/ui/handoff';

const manifest = JSON.parse(readFileSync('public/voice/en/manifest.json', 'utf8')) as VoiceManifest;
const has = (s: string) => !!lookup(manifest, s);
const say = (l: string, clean: boolean | null = null, again = false) => spokenTake([l], has, { clean, again });
const T = (en: string) => ({ en, he: '' });

const MISSES = ['12 of 15 notes right; aim: all 15', '5 notes to fix; aim: all 5', '2 wrong, 1 missing; aim: every note as written', 'Timing spread 48 ms; aim: under 35 ms', '2 stops; aim: one steady flow', 'Bar 3: G♭ instead of G', 'You played contrary motion.', 'One stop; aim: one steady flow'];
const NEXT = [nextTail(T('A♭ major, hands together')), nextTail(T('the scale over a LH 1-5-10 ostinato')), nextTail(null, true), nextTail(null, false, true), nextTail(null)];

/** Every line a list run (drills, licks, Encore, improvisation) can say, with its verdict. */
function runLines(): { l: string; clean: boolean; to?: number }[] {
  const out: { l: string; clean: boolean; to?: number }[] = [];
  for (const b of [44, 60, 112]) {
    out.push({ l: RUN_LINES.faster(b).en, clean: true, to: b }, { l: RUN_LINES.nowAtTempo(b).en, clean: true, to: b }, { l: RUN_LINES.readyForTempo(b).en, clean: true, to: b });
  }
  out.push(...[RUN_LINES.onceMore(), RUN_LINES.onceMoreFree(), RUN_LINES.oneMoreFree()].map((x) => ({ l: x.en, clean: true })));
  out.push({ l: RUN_LINES.nowQuarters().en, clean: true, to: 60 }, { l: RUN_LINES.quartersNext().en, clean: true, to: 60 });
  out.push({ l: RUN_LINES.almostSlower().en, clean: false }, { l: RUN_LINES.noRushAgain().en, clean: false }, { l: RUN_LINES.noRush().en, clean: false });
  for (const t of NEXT) out.push({ l: RUN_LINES.clean(t).en, clean: true }, { l: RUN_LINES.comeBack(t).en, clean: false });
  for (const m of MISSES) {
    out.push({ l: RUN_LINES.noRush(T(m)).en, clean: false }, { l: RUN_LINES.confirmMiss(T(m), NEXT[0]).en, clean: false });
    for (const grade of ['hold', 'one', 'two', 'reset'] as const) for (const to of [60, 54]) for (const almost of [false, true]) out.push({ l: retryLine(T(m), { from: 60, to, grade, almost }).en, clean: false });
  }
  return out;
}

const base: TransitionIn = { lang: 'en', take: true, rest: false, wrong: 0, clean: true, issue: null, recovery: null, coachLine: null, same: false, flowOn: true, brief: null, ahead: false, short: null, twice: false, stepLine: false };
/** The piece coach's lines: what a take earned × the coach's step × what follows. */
function pieceLines(): { l: string; clean: boolean; to?: number }[] {
  const out: { l: string; clean: boolean; to?: number }[] = [];
  const steps: [string | null, number?][] = [[null], ['Clean — up to ♩ = 34.', 34], ['Passed — up to ♩ = 66.', 66], ['Clean, with room to spare — a bigger step: ♩ = 84.', 84], ['A little slower: ♩ = 58.', 58], ['Nearly. Again at the same tempo: ♩ = 72.', 72], ['Warm-up done. Now ♩ = 90.', 90], ['Adding the next part: bars 5–8.'], ['Too fast for now — nothing lost. Back to ♩ = 90.', 90], [SPOT_LINES.free(T('bar 12'), 80).en], [SPOT_LINES.timed(80).en, 80]];
  const nexts: Partial<TransitionIn>[] = [{ same: true }, { short: 'Now bars 25–28, ♩ = 60.', ahead: true }, { brief: 'Right hand alone, bars 21–24, no tempo.', flowOn: false, ahead: true }, {}];
  for (const wrong of [0, 1, 7, 60]) for (const clean of [true, false]) for (const issue of clean ? [null] : [null, 'The tempo drifted in bar 3.']) for (const [coachLine, to] of steps) for (const n of nexts) for (const measured of [false, true]) {
    const i: TransitionIn = { ...base, wrong, clean, issue, coachLine, ...n, ...(measured && wrong ? { measure: { total: 212, acc: clean ? 0.97 : 0.8, bar: 0.95 } } : {}) };
    const t = takeTransition(i);
    const next = i.short && !i.rest ? 60 : t.line?.includes(coachLine ?? '\0') ? to : undefined;
    out.push({ l: t.line!, clean, ...(next && !(coachLine && i.short) ? { to: next } : {}) });
  }
  return out;
}

const GOOD = /^(?:Clean|Passed|Nice|Great|Target reached)\.$/;
const BAD = /^(?:Not |Almost|\d+ wrong)/;

describe('every line after a take is said, from recordings only', () => {
  for (const [name, lines] of [['the list runs (drills, licks, Encore, improvisation)', runLines()], ['the piece coach', pieceLines()]] as const)
    it(`${name}: ${lines.length} lines`, () => {
      const bad: string[] = [];
      for (const x of lines) {
        const p = say(x.l, x.clean);
        const at = `${JSON.stringify(p)} <- ${x.l} (${x.clean ? 'clean' : 'not clean'})`;
        if (!p.length || !p.every(has)) bad.push(`nothing to say, or not recorded: ${at}`);
        // the verdict is said, and is the take's ("7 wrong notes. Passed." when it counts with wrong notes in it)
        // (the matrix also pairs steps and verdicts no take can pair, "Nearly" with a clean take: there the words shown decide)
        else if (x.clean ? !/Nearly|Too fast/.test(x.l) && !p.some((s) => GOOD.test(s) || /wrong/.test(s)) : !/Clean|Passed/.test(x.l) && !p.some((s) => BAD.test(s))) bad.push(`the verdict: ${at}`);
        if (x.to && !p.includes(tempoPhrase(x.to))) bad.push(`the next tempo ♩${x.to} is not said: ${at}`);
        const nums = p.filter((s) => tempiAround(120, 100).includes(s));
        if (nums.length > 1) bad.push(`two tempos: ${at}`);
      }
      expect([...new Set(bad)].slice(0, 12)).toEqual([]);
    });
  it('the hand-over between blocks, the timing check and the tempo ladder have words too', () => {
    expect(say(handoffLine('en', 'Ear', 'Intervals'))).toEqual(['Next exercise.']);
    expect(say('One-time timing check. Press any key to start.')).toEqual(['A quick check first.']);
    for (const k of ['levelTempo', 'cleanUnder', 'backToClean', 'twoMisses', 'manyMissed', 'backToStart', 'notYet', 'almost'] as const) expect(say((LADDER_LINES[k] as (a: number, b: number) => { en: string })(70, 80).en).length, k).toBeGreaterThan(0);
  });
});

describe('what is said means what is shown', () => {
  it('owner 2026-12-04, "X wrong notes, again": the count, not the percentage', () => {
    expect(say('3 of 13 notes wrong, 76% right — under the 95% bar, again.', false, true)).toEqual(['3 wrong notes, again.']);
    expect(say('7 of 212 notes wrong, 97% right — clean enough, moving on.', true)).toEqual(['7 wrong notes.', 'Passed.', 'Next one.']);
  });
  it('the tempo said is the next take’s, never the one just played', () => {
    expect(say('Clean — up to ♩ = 34.', true)).toEqual(['Clean.', 'Faster.', 'Thirty-four.']);
    expect(say('Passed — now bars 25–28, ♩ = 60.', true)).toEqual(['Passed.', 'Next one.', 'Sixty.']);
    expect(say('Warm-up: bars 5–8 at tempo 72, then up to tempo 90.')).toEqual(['Warm-up.', 'Seventy-two.']);
    expect(say('Challenge passed — clean at ♩ = 84. That’s your level now.', true)).not.toContain('Eighty-four.');
    expect(say('Your last clean on it: ♩98 eighths — a notch under.')).not.toContain('Ninety-eight.');
  });
  it('the key session’s fixed phrases are said as they are; a diagnosis part is said by its verdict', () => {
    expect(spokenTake([PHRASES.clean.en, PHRASES.faster.en, tempoPhrase(72)], has, { clean: true })).toEqual(['Clean.', 'Faster.', 'Seventy-two.']);
    expect(spokenTake(['12 of 15 notes right; aim: all 15.', PHRASES.slower.en, tempoPhrase(54)], has, { clean: false })).toEqual(['3 wrong notes.', 'A little slower.', 'Fifty-four.']);
    expect(spokenTake(['Timing spread 48 ms; aim: under 35 ms.', PHRASES.again.en], has, { clean: false })).toEqual(['Not yet.', 'Again.']);
  });
  it('owner 2026-12-23, "he just says Passed": the piece coach always says what comes next, whatever the line’s wording', () => {
    const next = (l: string, n: { again: boolean; bpm?: number | null }) => spokenTake([l], has, { clean: true, next: n });
    for (const l of ['Passed — bars 5–8 at tempo 46.', 'Passed — the join: bars 8–9, at tempo 46.', 'Passed — put it together: bars 1–32 in one go, at tempo 46.', 'Passed — where it broke: bars 5–8, at tempo 46.', 'Passed.']) expect(next(l, { again: false, bpm: 46 }), l).toEqual(['Passed.', 'Next one.', 'Forty-six.']);
    expect(next('Passed.', { again: true })).toEqual(['Passed.', 'Again.']);
    expect(next("Challenge passed — clean at ♩ = 50. That's your level now.", { again: false, bpm: 43 })).toEqual(['Passed.', "That's your level now.", 'Next one.', 'Forty-three.']);
    expect(spokenTake(['3 wrong notes — again.'], has, { clean: false, again: true, next: { again: true } })).toEqual(['3 wrong notes, again.']);
    expect(next('Clean — up to ♩ = 46.', { again: true, bpm: 46 })).toEqual(['Clean.', 'Faster.', 'Forty-six.']);
    expect(next('Passed — bars 5–8, no tempo.', { again: false, bpm: null })).toEqual(['Passed.', 'In free time.']);
    // every line the piece coach can show: a verdict and what comes next, one tempo, the coach's
    for (const x of pieceLines()) {
      const p = spokenTake([x.l], has, { clean: x.clean, next: { again: false, bpm: 61 } });
      expect(p.filter((s) => tempiAround(120, 100).includes(s)), x.l).toEqual(['Sixty-one.']);
      expect(p.length, x.l).toBeGreaterThan(1);
    }
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toMatch(/next: \{ again: tin\.same/);
  });
  it('played run 2026-12-23: always how it went, then what comes next, then its tempo', () => {
    const nums = tempiAround(120, 100);
    const next = { again: false, bpm: 61 };
    // the number stood in the line before what comes next ("3 wrong notes. Sixty-one. Next one.")
    expect(spokenTake(['3 wrong notes — bars 5–8 at tempo 61, then the join.'], has, { clean: false, next })).toEqual(['3 wrong notes.', 'Next one.', 'Sixty-one.']);
    expect(spokenTake(['A little slower: ♩ = 58. Now bars 5–8.', 'Clean.'], has, { clean: true })).toEqual(['Clean.', 'A little slower.', 'Fifty-eight.']);
    expect(spokenTake(['Seventy-two.', PHRASES.right.en, PHRASES.clean.en], has, { clean: true })).toEqual(['Clean.', 'Right hand.', 'Seventy-two.']);
    expect(spokenTake([PHRASES.clean.en, PHRASES.theSpeed.en, tempoPhrase(72), PHRASES.both.en], has, { clean: true })).toEqual(['Clean.', 'Both hands.', 'The speed.', 'Seventy-two.']);
    for (const x of [...pieceLines(), ...runLines()]) for (const o of [{ clean: x.clean }, { clean: x.clean, next }]) {
      const p = spokenTake([x.l], has, o);
      const n = p.findIndex((s) => nums.includes(s));
      expect(n < 0 || n === p.length - 1, `${JSON.stringify(p)} <- ${x.l}`).toBe(true);
      const v = p.findIndex((s) => GOOD.test(s) || BAD.test(s));
      expect(v <= 0, `${JSON.stringify(p)} <- ${x.l}`).toBe(true);
    }
  });
  it('played run 2026-12-24: "Nice" is no news of what comes next; a click that thins is said', () => {
    const next = { again: true };
    expect(spokenTake([PHRASES.nice.en, 'Now the click only on 2 and 4.'], has, { clean: true, next })).toEqual(['Passed.', 'Nice.', 'The click only on 2 and 4.']);
    expect(spokenTake([PHRASES.great.en, 'Now something else.'], has, { clean: true, next })).toEqual(['Passed.', 'Great.', 'Again.']);
    expect(spokenTake([PHRASES.great.en], has, { clean: true, next })).toEqual(['Passed.', 'Great.', 'Again.']);
    expect(spokenTake([PHRASES.great.en, PHRASES.faster.en, PHRASES.nextOther.en], has, { clean: true, next: { again: false, bpm: null } })).toEqual(['Passed.', 'Great.', 'Next exercise.', 'In free time.']);
    expect(spokenTake(['Clean.', 'Now at the target.'], has, { clean: true, next: { again: true, bpm: 110, from: 109 } })).toEqual(['Clean.', 'Faster.', 'One hundred and ten.']);
    expect(spokenTake(['12 of 15 notes right.'], has, { clean: false, next: { again: true, bpm: 60, from: 66 } })).toEqual(['3 wrong notes.', 'A little slower.', 'Sixty.']);
    expect(spokenTake(['Warm-up clean.', PHRASES.lastTempo.en], has, { clean: true, next: { again: true, bpm: 60 } })).toEqual(['Passed.', "Now at last time's tempo.", 'Sixty.']);
  });
  it('played run 2026-12-23: the last take before a hand-over says only how it went', () => {
    const last = (l: string, clean: boolean) => spokenTake([l], has, { clean, last: true });
    expect(last('Passed — now bars 25–28, ♩ = 60.', true)).toEqual(['Passed.']);
    expect(last('3 wrong notes — again.', false)).toEqual(['3 wrong notes.']);
    expect(last('Clean. Faster: ♩69.', true)).toEqual(['Clean.']);
    expect(last("Challenge passed — clean at ♩ = 50. That's your level now.", true)).toEqual(['Passed.', "That's your level now."]);
    const NEXTS = ['Next one.', 'Next exercise.', 'Again.', 'Faster.', 'A little slower.', 'Same tempo.', 'In free time.', 'Right hand.', 'Left hand.', 'Both hands.', 'Next stage.'];
    for (const x of [...pieceLines(), ...runLines()]) {
      const p = last(x.l, x.clean);
      expect(p.length, x.l).toBeGreaterThan(0);
      expect(p.filter((s) => NEXTS.includes(s) || tempiAround(120, 100).includes(s) || /again/i.test(s)), `${JSON.stringify(p)} <- ${x.l}`).toEqual([]);
    }
    // the words on the screen too: the piece coach's line of a block's last take names no next take
    for (const x of [{ coachLine: 'A little slower: ♩ = 58.', short: 'Now bars 25–28, ♩ = 60.', same: true }, { coachLine: 'The whole piece clean at ♩ = 60. The piece is learned.', brief: 'Right hand alone.' }]) {
      const t = takeTransition({ ...base, wrong: 0, clean: true, ...x, last: true });
      expect(t.line, JSON.stringify(t)).not.toMatch(/slower|Now bars|Right hand/);
      expect(t.instr).toBeNull();
      expect(/learned/.test(t.line!)).toBe(/learned/.test(x.coachLine));
    }
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toMatch(/const last = !!o0\.take && blockOver\(BLOCK_LAST_MS\)/);
  });
  it('"Target reached." only for a piece that was learned, never for a sentence about what will count (Czerny 599 no. 89)', () => {
    const l = 'Now the touch too. It counts for Fully learned, not for Learned.';
    expect(say(l, true)).toEqual(['Passed.', 'Next stage.']);
    expect(say('The whole piece clean at the ♩60 target, every ornament in. Fully learned.', true)).toContain('Target reached.');
  });
  it('a tempo with no recording (under 30, over 240) is left to the screen, the rest is said', () => {
    expect(say('A little slower: ♩ = 24.', false)).toEqual(['Not yet.', 'A little slower.']);
  });
  it('the screen keeps what the voice does not tell: bars, a percentage, a reason', () => {
    expect(saidWhole('A little slower: ♩ = 58.', has)).toBe(true);
    expect(saidWhole('Clean — up to ♩ = 66.', has)).toBe(true);
    expect(saidWhole('Adding the next part: bars 5–8.', has)).toBe(false);
    expect(saidWhole('Fresh ears: bars 5–8 now — we’ll come back to this one.', has)).toBe(false);
  });
});

describe('what is made ready before a take ends', () => {
  it('every phrase of the vocabulary is recorded, and it holds what common lines need', () => {
    const v = takeVocabulary(80);
    expect(v.filter((x) => !has(x))).toEqual([]);
    for (const l of ['Clean — up to ♩ = 84.', 'A little slower: ♩ = 74.', '3 wrong notes — again.', 'Passed — now bars 5–8, ♩ = 80.']) for (const p of say(l)) expect(v, `${l}: ${p}`).toContain(p);
  });
});

// Coordinator 2026-12-24, played: the screen said "Almost" and the voice "Not yet"; "Faster, sixty" after sixty; "Next exercise" in the
// middle of one.
describe('the voice and the screen say one thing', () => {
  it('"almost" on the screen is "Almost" in the voice, whatever the line', () => {
    for (const l of ['Not yet — again at ♩ 60.', 'Timing unsteady, by about 48 ms; aim: under 35 ms.', 'Not clean yet.', 'Bar 3: F instead of E.']) {
      expect(spokenTake([l], has, { ...verdictSaid('almost'), next: { again: true } })[0], l).toBe(PHRASES.almost.en);
      expect(spokenTake([l], has, { ...verdictSaid('almost'), last: true }), l).toEqual([PHRASES.almost.en]);
      expect(spokenTake([l], has, { ...verdictSaid('not'), next: { again: true } }), l).not.toContain(PHRASES.almost.en);
    }
    expect([verdictSaid('clean'), verdictSaid('almost'), verdictSaid(null)]).toEqual([{ clean: true }, { clean: false, almost: true }, { clean: null }]);
    // the screens hand on the take's own verdict, no copy of it
    expect(readFileSync('src/ui/Drills.tsx', 'utf8')).toMatch(/verdictSaid\(/);
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).toMatch(/graded\) === 'almost' \? \{ almost: true \}/);
  });
  it('another note value at the same ♩ is no "Faster"', () => {
    const said = spokenTake(['Clean. Faster: ♩ = 60.'], has, { clean: true, next: { again: true, value: true, bpm: 60, from: 60 } });
    expect(said).not.toContain(PHRASES.faster.en);
    expect(said.slice(-2)).toEqual([PHRASES.nextOne.en, 'Sixty.']);
  });
  it('"Next exercise" is said when another one comes, never while this one goes on', () => {
    const lines = ['Clean.', 'Next: C major, left hand, ♩ = 60.'];
    expect(spokenTake(lines, has, { clean: true, next: { again: false, bpm: 60 } })).toContain(PHRASES.nextOther.en);
    expect(spokenTake(lines, has, { clean: true, next: { again: false, more: true, bpm: 60 } })).not.toContain(PHRASES.nextOther.en);
    expect(spokenTake(lines, has, { clean: true, next: { again: true, bpm: 60 } })).not.toContain(PHRASES.nextOther.en);
  });
});
