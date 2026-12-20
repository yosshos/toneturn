// Owner 2026-12-20 (piece coach, Czerny Op. 599 No. 89, a run at ♩ = 30): the screen was cluttered again — the title, the progress
// strip, a big Pause bar, the stage line, the run instruction twice, the tempo stepper, three result lines and a grey box, about
// half the screen above the score — and the big banner came back on Resume. Cause: the take frame (html[data-taking]) was held
// only while a take PLAYED (DrillTake / WaitMode), so every gap between two takes (the result, Toni's line, the brief) and an
// unframed Pause showed the whole header, and each count-in shrank it again. Fix: the piece coach's take screen holds the frame
// from its first render to its end (takeFrame.ts useTakeFrame); Pause, Resume and the gap keep it; the result is a floating toast.
// The DOM itself (only the compact row + the score + the toast, before and after a pause) is asserted in the browser:
// e2e/pieceFullScreenTake.spec.ts and e2e/piecePauseStable.spec.ts. Here: the wiring and the stylesheet's allow-list.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { takeTransition } from '../src/engine/piece/transition';

const src = (p: string) => readFileSync(p, 'utf8');
const css = src('src/path.css');
const pieces = src('src/ui/Pieces.tsx');

describe('the take screen is the frame from its first render to its end', () => {
  it('the piece coach holds it for the whole screen (useTakeFrame), not only while a take plays', () => {
    expect(pieces).toMatch(/useTakeFrame\(frameOn\)/);
    expect(pieces).toMatch(/const frameOn = !!task && !!drill && !summary && !doneNow && !entry && !variant && rest !== 'ended'/);
  });
  it('no second layer: the pause\'s own hold and its hand-over are gone', () => {
    for (const f of ['src/ui/Pieces.tsx', 'src/ui/takeFrame.ts']) {
      expect(src(f), f).not.toMatch(/releaseOnNextHold|frameHold/);
    }
    expect(pieces).not.toMatch(/holdTaking/);
  });
  it('Pause and Resume do not touch the flag (it is the screen\'s, not the take\'s)', () => {
    const pause = pieces.slice(pieces.indexOf('const pause = () =>'), pieces.indexOf('const resume = () =>'));
    const resume = pieces.slice(pieces.indexOf('const resume = () =>'), pieces.indexOf('// Space / Esc pause'));
    expect(pause + resume).not.toMatch(/data-taking|holdTaking|document\.documentElement/);
  });
});

/** The allow-list of the take frame: what may stay above / over the score (path.css, the rule that hides the rest). */
const allowList = (): string[] => {
  const rule = css.split(/\r?\n/).find((l) => l.startsWith('html[data-taking] .pc-practice.pc-fit > :not('))!;
  return [...rule.matchAll(/:not\(\.([a-z-]+)(?::not\(:empty\))?\)/g)].map((m) => m[1]).sort();
};
describe('the frame\'s allow-list: the compact row, the score, the toast', () => {
  it('lists exactly the compact row (task line, Pause / Resume, Clear + Listen pills), the score, the take control and the toast', () => {
    expect(allowList()).toEqual(['mark-legend', 'pc-gate-slot', 'pc-paused', 'pc-pausebar', 'pc-rest-back', 'pc-tab', 'pc-take', 'pc-task', 'pc-toast', 'pl-over', 'score-clear-row', 'score-view', 'wait-mode'].sort());
  });
  it('the stage strip, progress strip, stage line, reason, hint, issue, touch lines and tempo row are not on it', () => {
    for (const c of ['pc-striprow', 'pc-prog', 'pc-stage-last', 'pc-why', 'pc-gate', 'pc-issue', 'cl-focus', 'touch-lines', 'pc-coach-row', 'pl-line', 'pc-own', 'field-hint']) expect(allowList(), c).not.toContain(c);
  });
  it('the tempo stepper shows on the paused float only, and the result is a floating toast with no height of its own', () => {
    expect(css).toMatch(/\.pc-practice\.pc-fit > \.pl-over:not\(\.pl-paused\) > \.pc-own \{ display: none; \}/);
    expect(css).toMatch(/\.pc-practice\.pc-fit > \.pc-toast \{ position: absolute;/);
    expect(pieces).toMatch(/className="pc-toast"/);
    expect(pieces).not.toMatch(/pc-coach-row/);
  });
});

describe('the toast: what the take earned, never the next instruction', () => {
  const base = { lang: 'en' as const, take: true, rest: false, wrong: 3, clean: false, issue: null, recovery: null, coachLine: null, same: false, flowOn: true, brief: null, ahead: false, short: 'Now a run: bars 1–8, then back to 1–8, ♩ = 30.', twice: false, stepLine: false };
  it('the line says both (Toni speaks it); the toast is the first part only', () => {
    const t = takeTransition(base);
    expect(t.line).toMatch(/3 wrong notes/);
    expect(t.line).toMatch(/bars 1–8/);
    expect(t.toast).toMatch(/3 wrong notes/);
    expect(t.toast).not.toMatch(/bars|♩/);
  });
  it('with the coach\'s step beside the count, the toast keeps the count only', () => {
    const t = takeTransition({ ...base, coachLine: 'A touch slower: ♩ = 58.', short: null });
    expect(t.line).toMatch(/♩ = 58/);
    expect(t.toast).toMatch(/3 wrong notes/);
    expect(t.toast).not.toMatch(/♩|slower/);
  });
  it('Hebrew too, and a plan change with no take shows its own line', () => {
    const he = takeTransition({ ...base, lang: 'he' });
    expect(he.toast).toBeTruthy();
    expect(he.toast).not.toMatch(/♩/);
    const plan = takeTransition({ ...base, take: false, coachLine: 'Bars 5–8 next.', short: null });
    expect(plan.toast).toBe(plan.line);
  });
  it('a clean take is a short "Passed"-style line, never empty', () => {
    expect(takeTransition({ ...base, wrong: 0, clean: true }).toast).toBeTruthy();
  });
});
