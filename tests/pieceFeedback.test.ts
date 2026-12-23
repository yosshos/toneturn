// Owner 2026-12-04: after a take ONE short line — the count of wrong notes (the staff shows which), then the next
// count-in; the long debrief only at the end of the session; a rest is a question that stops everything.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { countLine, restHolds, restStep, takeFeedback, takeFeedbackParts } from '../src/engine/piece/feedback';
import { composeTake } from '../src/speech/takeSpeech';
import { parseMusicXml } from '../src/engine/piece/score';
import { initPlan } from '../src/engine/piece/coach';
import { coachBars, coachLine, flowLine } from '../src/ui/Pieces';

const src = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8');

describe('the line after a take', () => {
  it('wrong notes: only their count, in both languages', () => {
    expect(countLine(3, 'en')).toBe('3 wrong notes — again.');
    expect(countLine(1, 'en')).toBe('1 wrong note — again.');
    expect(countLine(3, 'he')).toBe('3 צלילים שגויים — שוב.');
    expect(countLine(1, 'he')).toBe('צליל שגוי אחד — שוב.');
    expect(countLine(2, 'en', false)).toBe('2 wrong notes.');
  });
  it('wrong notes: the count, never the notes; the coach’s step stays in the same line', () => {
    const l = takeFeedback({ wrong: 2, clean: false, issue: 'Bar 3: you played F♯4, the score has G4.', result: 'A little slower, ♩ = 58.', same: true }, 'en');
    expect(l).toBe('2 wrong notes. A little slower, ♩ = 58.');
    expect(l).not.toMatch(/F♯4|G4/);
    expect(takeFeedback({ wrong: 2, clean: false, issue: 'Bar 3: you played F♯4, the score has G4.', result: null, same: true }, 'en')).toBe('2 wrong notes — again.');
  });
  it('every note right but not clean: the one issue line', () => {
    expect(takeFeedback({ wrong: 0, clean: false, issue: 'Bar 2 rushed.', result: 'Nearly.', same: true }, 'en')).toBe('Bar 2 rushed.');
  });
  it('clean: the coach’s result, or "Passed." (owner 2026-12-05: never silent after a take)', () => {
    expect(takeFeedback({ wrong: 0, clean: true, issue: null, result: 'Clean — up to ♩ = 66.', same: true }, 'en')).toBe('Clean — up to ♩ = 66.');
    expect(takeFeedback({ wrong: 0, clean: true, issue: null, result: null, same: true }, 'en')).toBe('Passed.');
  });
  it('a new passage of the same kind: the count and "Next:" in ONE sentence, the bars named once (review 2 S3, 2026-12-17)', () => {
    const next = 'Now bars 5–8, ♩ = 60.';
    const line = (t: Parameters<typeof takeFeedbackParts>[0], n: string) => composeTake({ feedback: takeFeedbackParts(t, 'en'), next: [n] }, { sentence: true }).line;
    expect(line({ wrong: 2, clean: false, issue: null, result: null, same: false }, next)).toBe('2 wrong notes — now bars 5–8, ♩ = 60.');
    expect(line({ wrong: 0, clean: true, issue: null, result: null, same: false }, next)).toBe('Passed — now bars 5–8, ♩ = 60.');
    expect(composeTake({ feedback: takeFeedbackParts({ wrong: 1, clean: false, issue: null, result: null, same: false }, 'he'), next: ['עכשיו תיבות 5–8, ♩ = 60.'] }, { sentence: true }).line).toBe('צליל שגוי אחד — עכשיו תיבות 5–8, ♩ = 60.');
    // a coach line that already names the bars is not followed by an instruction naming them again
    const l = line({ wrong: 3, clean: false, issue: null, result: 'Now put it together: bars 1–8 in one go.', same: false }, 'Now bars 1–8, ♩ = 60.');
    expect(l.match(/bars 1–8/g)).toHaveLength(1);
  });
  it('the rest take: the count without "again" (said with "Take a break?")', () => {
    expect(takeFeedback({ wrong: 2, clean: false, issue: null, result: null, same: false }, 'en')).toBe('2 wrong notes.');
  });
});

describe('the rest prompt', () => {
  it('opens on a rest, holds everything while open; Continue resumes, Stop ends', () => {
    let s = restStep('closed', 'rest');
    expect(s).toBe('open');
    expect(restHolds(s)).toBe(true);
    expect(restStep(s, 'continue')).toBe('closed');
    expect(restHolds(restStep(s, 'continue'))).toBe(false);
    s = restStep(s, 'stop');
    expect(s).toBe('ended');
    expect(restHolds(s)).toBe(true);
    // an ended session stays ended
    expect(restStep(s, 'continue')).toBe('ended');
    expect(restStep(s, 'rest')).toBe('ended');
    // Continue with no prompt open changes nothing
    expect(restStep('closed', 'continue')).toBe('closed');
  });
});

// the end-of-session summary replaced the old debrief: tests/pieceSummary.test.ts

describe('which bars the coach line names (review 3 S2)', () => {
  const minuet = parseMusicXml(src('src/content/library/minuet-g-anh114.musicxml'));
  const plan = initPlan(minuet, { target: 100 }, '2026-12-04');
  const c1 = plan.chunks.find((c) => c.id === plan.order[1])!;
  // (SPEC-PRACTICE-LOOP P5: the classic coach's step back and join are gone; the loop's untimed pass names its bars, a
  //  zoom-out run its span)
  it('by the event, in any language: an untimed pass names its bars, a new part / zoom-out run / rotate its chunk or span', () => {
    expect(coachBars([{ k: 'spotFree', from: 6, to: 6, acc: 0.4 }], plan)).toEqual({ from: 6, to: 6 });
    expect(coachBars([{ k: 'newChunk', chunk: c1.id }], plan)).toEqual({ from: c1.from, to: c1.to });
    expect(coachBars([{ k: 'rotate', chunk: c1.id }] as never, plan)).toEqual({ from: c1.from, to: c1.to });
    // the line coachLine says is the one whose bars are given (a zoom-out run outranks a step up)
    expect(coachBars([{ k: 'stepUp', chunk: c1.id, tempo: 70 }, { k: 'zoomOut', from: c1.from, to: c1.to, tempo: 60 }], plan)).toEqual({ from: c1.from, to: c1.to });
    expect(coachBars([{ k: 'stepUp', chunk: c1.id, tempo: 70 }], plan)).toBeNull();
    // the same "Bar 7 …" line in both languages names bar index 6
    expect(coachLine([{ k: 'spotFree', from: 6, to: 6, acc: 0.4 }], 'en', minuet, plan)).toMatch(/^Bar 7:/);
    expect(coachLine([{ k: 'spotFree', from: 6, to: 6, acc: 0.4 }], 'he', minuet, plan)).toMatch(/7/);
    // review 4 S1: a step up after a take with a pink note
    expect(coachLine([{ k: 'stepUp', chunk: c1.id, tempo: 63 }], 'en', minuet, plan, 1)).toBe('Passed — up to ♩ = 63.');
    expect(coachLine([{ k: 'stepUp', chunk: c1.id, tempo: 63 }], 'en', minuet, plan)).toBe('Clean — up to ♩ = 63.');
  });
  it('memory starts keep their progress line (review 3 S1); a wrong note is never "Clean" (review 3 N3)', () => {
    expect(flowLine([{ k: 'memoryStart', clean: true, n: 2 }] as never, 'en')).toBe('From memory: clean (2 of 3).');
    expect(flowLine([{ k: 'prePass', n: 1, of: 2 }] as never, 'en', undefined, 1)).toBe('Passed (1 of 2).');
    expect(flowLine([{ k: 'prePass', n: 1, of: 2 }] as never, 'he', undefined, 1)).toBe('עבר (1 מתוך 2).');
    expect(flowLine([{ k: 'prePass', n: 1, of: 2 }] as never, 'en')).toBe('Clean (1 of 2).');
  });
  it('review 4 S1: a ladder step or a memory start with a pink note says passed, not clean', () => {
    expect(flowLine([{ k: 'memoryStart', clean: true, n: 2 }] as never, 'en', undefined, 1)).toBe('From memory: passed (2 of 3).');
    expect(flowLine([{ k: 'memoryStart', clean: true, n: 2 }] as never, 'he', undefined, 1)).toBe('מהזיכרון: עבר (2 מתוך 3).');
  });
});

describe('wiring', () => {
  it('the coach speaks one line a take, the rest is a modal, the debrief is at the end', () => {
    const p = src('src/ui/Pieces.tsx');
    // (2026-12-17: one sentence a transition — engine/piece/transition.ts builds it from takeFeedbackParts)
    expect(p).toMatch(/takeTransition\(/);
    expect(src('src/engine/piece/transition.ts')).toMatch(/takeFeedbackParts\(/);
    expect(p).toMatch(/data-rest-prompt/);
    // SPEC-SESSION-FRAME: the debrief is the session frame's EXIT (PieceSummary is gone)
    expect(p).toMatch(/<SessionFrame[\s\S]*?mode="exit"/);
    expect(p).not.toMatch(/<PieceSummary|from '\.\/PieceSummary'/);
    expect(src('src/ui/session/SessionFrame.tsx')).toMatch(/data-session-debrief/);
    expect(p).toMatch(/restHolds\(rest\)/);
    // owner 2026-12-05: Continue says the saved brief, then the next take starts by itself (pieceBetween.test.ts)
    expect(p).toMatch(/continueRest\(pc\.brief \? \[pc\.brief\] : undefined\)/);
    // review 2 S3: the same kind on a new passage says the short "Now bars…" inside the line, never the long brief too
    expect(p).toMatch(/nextLine\(nft, p, lang\)/);
    // review 2 S1: DrillTake's auto-start waits for the hold
    expect(src('src/ui/DrillTake.tsx')).toMatch(/if \(!autoGo \|\| hold \|\| autoFired\.current\) return;/);
    // review 2 N4 / N1 / N3: the rest prompt says the count; a pass with a wrong key is not "clean"; the count = pink notes
    expect(p).toMatch(/between\.current\?\.after\(\[tr\.restLine \?\? ''\]\.filter\(\(x\) => !!x\), \{ rest: true \}\)/);
    expect(src('src/engine/piece/transition.ts')).toMatch(/question = i\.lang === 'he' \? '[^']+' : 'Take a break\?'/);
    expect(p).toMatch(/Passed \(\$\{e\.n\} of/);
    expect(p).not.toMatch(/const wrong = miss\?\.wrongs/);
    // review 3 S1: memory starts keep their "(2 of 3)" line and their brief (no short "Next:")
    expect(p).toMatch(/flowOn && ahead && !nft\.memory \? nextLine\(nft, p, lang\)/);
    expect(src('src/engine/piece/transition.ts')).toMatch(/\(!i\.flowOn \|\| i\.ahead\) && i\.brief \? i\.brief : null/);
    // review 3 S2: bars-twice by the coach event's bars, not by text
    expect(p).not.toMatch(/ln0\?\.includes\(/);
    expect(p).toMatch(/bars: fl0 \? null : coachBars\(coachEvs, out\.plan\)/);
    // review 3 N3: the DrillTake untimed path passes the pink-note count too
    expect(p).toMatch(/flowLine\(out\.events as FlowEvent\[\], lang, inst, w\.wrong, p\), \{ \.\.\.said, stepLine: announcesNext\(out\.events\) \}\)/);
    // review 3 N1: a Play press marks the auto-start as used
    expect(src('src/ui/DrillTake.tsx')).toMatch(/const startTake = async \(\) => \{\s+\/\/[^\n]*\n\s+autoFired\.current = true;/);
    // owner (round-1 N5): every plan the coach moves to is seeded with the repeat's reached tempo
    expect(p).toMatch(/const pl = seedRepeatTempo\(pl0, p\)/);
    // (2026-12-08: the plan opens on the balanced scheduler, at the learner's pace — still seeded)
    // (SPEC-PIECE-TOUCH §4, §8: the touch layer attached first, then the log's promotions)
    expect(p).toMatch(/withTouchLayer\(adoptBalanced\(sp\.plan/);
    expect(p).toMatch(/promoteLearned\(touched\)/);
    expect(p).toMatch(/seedRepeatTempo\(withPace\(startDay\(pr\.state/);
    // owner 2026-12-04: a played-out repeat is named on the task line (never a silent jump back to bar 1)
    expect(p).toMatch(/repeatOf\(plan, p, htask!\.chunk\)/);
  });
});
