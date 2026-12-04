// Owner 2026-12-04: after a take ONE short line — the count of wrong notes (the staff shows which), then the next
// count-in; the long debrief only at the end of the session; a rest is a question that stops everything.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { countLine, debriefLines, restHolds, restStep, sessionDebrief, takeFeedback, type SessionTake } from '../src/engine/piece/feedback';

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
  it('clean: the coach’s result, or nothing', () => {
    expect(takeFeedback({ wrong: 0, clean: true, issue: null, result: 'Clean — up to ♩ = 66.', same: true }, 'en')).toBe('Clean — up to ♩ = 66.');
    expect(takeFeedback({ wrong: 0, clean: true, issue: null, result: null, same: true }, 'en')).toBeNull();
  });
  it('a new passage of the same kind: the count and "Next:", the bars named once (review 2 S3)', () => {
    const next = 'Next: bars 5–8, ♩ = 60.';
    expect(takeFeedback({ wrong: 2, clean: false, issue: null, result: 'Adding the next part: bars 5–8.', same: false, next }, 'en')).toBe('2 wrong notes. Next: bars 5–8, ♩ = 60.');
    expect(takeFeedback({ wrong: 0, clean: true, issue: null, result: 'Clean — up to ♩ = 66.', same: false, next }, 'en')).toBe(next);
    expect(takeFeedback({ wrong: 1, clean: false, issue: null, result: null, same: false, next: 'הבא: תיבות 5–8, ♩ = 60.' }, 'he')).toBe('צליל שגוי אחד. הבא: תיבות 5–8, ♩ = 60.');
    const l = takeFeedback({ wrong: 3, clean: false, issue: null, result: 'Now put it together: bars 1–8 in one go.', same: false, next: 'Next: bars 1–8, ♩ = 60.' }, 'en')!;
    expect(l.match(/bars 1–8/g)).toHaveLength(1);
    expect(l.split('. ').length).toBe(2);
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

describe('the end-of-session debrief', () => {
  const t = (from: number, to: number, tempo: number, clean: boolean, wrongBars: Record<number, number> = {}): SessionTake => ({ from, to, tempo, clean, wrong: Object.values(wrongBars).reduce((a, b) => a + b, 0), wrongBars });
  const takes = [t(0, 3, 50, false, { 1: 2 }), t(0, 3, 50, false, { 1: 1, 2: 1 }), t(0, 3, 54, true), t(4, 7, 54, false, { 6: 3 }), t(4, 7, 54, false, { 6: 1 })];
  it('counts, the tempo, what turned clean and the worst bars', () => {
    const d = sessionDebrief(takes);
    expect(d).toMatchObject({ takes: 5, clean: 1, tempo: { from: 50, to: 54 }, improved: [{ from: 0, to: 3 }], focus: [6, 1, 2] });
  });
  it('reads as short lines', () => {
    const bars = (a: number, b: number) => (a === b ? `bar ${a + 1}` : `bars ${a + 1}–${b + 1}`);
    expect(debriefLines(sessionDebrief(takes), 'en', bars)).toEqual(['5 takes, 1 clean.', 'Tempo: 50 → 54.', 'Clean today: bars 1–4.', 'Work on next time: bar 7, bar 2, bar 3.']);
    expect(debriefLines(sessionDebrief([t(0, 3, 50, true)]), 'en', bars)).toEqual(['1 takes, 1 clean.', 'No wrong notes today.']);
  });
});

describe('wiring', () => {
  it('the coach speaks one line a take, the rest is a modal, the debrief is at the end', () => {
    const p = src('src/ui/Pieces.tsx');
    expect(p).toMatch(/takeFeedback\(/);
    expect(p).toMatch(/data-rest-prompt/);
    expect(p).toMatch(/data-session-debrief/);
    expect(p).toMatch(/restHolds\(rest\)/);
    // review S1 / S2: Continue honours the saved flow and brief; a new passage keeps its brief and preview
    expect(p).toMatch(/apply\(pc\.pl, pc\.fl, pc\.auto\)/);
    // review 2 S3: the same kind on a new passage says the short "Next:" inside the line, never the long brief too
    expect(p).toMatch(/!flowOn \? brief : null/);
    expect(p).toMatch(/nextLine\(nft, p, lang\)/);
    // review 2 S1: Continue on the same kind says the brief, then counts in; DrillTake's auto-start waits for the hold
    expect(p).toMatch(/if \(pc\.auto && pc\.brief\)/);
    expect(src('src/ui/DrillTake.tsx')).toMatch(/if \(!autoGo \|\| hold \|\| autoFired\.current\) return;/);
    // review 2 N4 / N1 / N3: the rest prompt says the count; a pass with a wrong key is not "clean"; the count = pink notes
    expect(p).toMatch(/'Take a break\?'\]\.filter\(Boolean\)/);
    expect(p).toMatch(/Passed \(\$\{e\.n\} of/);
    expect(p).not.toMatch(/const wrong = miss\?\.wrongs/);
    // owner 2026-12-04: a played-out repeat is named on the task line (never a silent jump back to bar 1)
    expect(p).toMatch(/repeatOf\(plan, p, task\.chunk\)/);
  });
});
