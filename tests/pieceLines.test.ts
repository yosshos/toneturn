// SPEC-PRACTICE-LOOP P4: the lines of the loop's states on the piece screen — the copy note (§5.3: a copy of earlier
// material is named with its originals, the first time it is played in a session), the review line (§1.2 review), the
// learner's own choice of bars (P5: "Practise these bars" on the one scheduler) and the whole-run challenge (§3.6.5).
import { describe, expect, it } from 'vitest';
import { libraryFor, loadLibraryPiece } from '../src/content/classicalLibrary';
import { libraryTarget } from '../src/engine/piece/libraryTarget';
import { initPlan, nextTask, recordRep, type Task } from '../src/engine/piece/coach';
import { adoptBalanced, copyOfSpan } from '../src/engine/piece/balanced';
import { gateLine, whyLine } from '../src/ui/Pieces';

const LIB = libraryFor('piano');

describe('P4 lines', async () => {
  const item = LIB.find((x) => x.id === 'behr-in-may')!;
  const p = await loadLibraryPiece(item);
  const target = libraryTarget(item, p);
  const plan0 = adoptBalanced(initPlan(p, { target }, '2026-12-10'), p, 'piece:lib:behr-in-may');

  it('the copy note: bars 9–12 of In May are bars 1–4 again — named once a session, never for original bars', () => {
    expect(copyOfSpan(plan0.bps!, 8, 11)).toEqual([0, 3]);
    expect(copyOfSpan(plan0.bps!, 4, 7)).toBeNull();
    // the seam 8–9 is bars 2–3 again (the owner's list); a span with one original bar in it is no copy
    expect(copyOfSpan(plan0.bps!, 7, 8)).toEqual([1, 2]);
    expect(copyOfSpan(plan0.bps!, 12, 13)).toBeNull();
    const t0 = nextTask(plan0)!;
    const task: Task = { ...t0, from: 8, to: 11, bps: { ...t0.bps!, why: 'weakest', copyOf: [0, 3] } };
    expect(whyLine(task, p, 'en')).toBe('Weakest now: bars 9–12 (same as bars 1–4).');
    expect(whyLine(task, p, 'he')).toBe('הכי חלש עכשיו: תיבות 9–12 (כמו תיבות 1–4).');
    // played once: the next take over the same copy says no more
    const after = recordRep(plan0, task, { acc: 1, timingOk: true }, new Date('2026-12-10T10:00:00Z')).state;
    expect(after.bps!.sess.copyNoted).toContain('0-3');
    expect(copyOfSpan(after.bps!, 8, 11)).toBeNull();
    expect(whyLine({ ...task, bps: { ...task.bps!, copyOf: undefined } }, p, 'en')).toBe('Weakest now: bars 9–12.');
  });

  it('the review line, the chosen bars and the whole-run challenge, in English and Hebrew', () => {
    const t0 = nextTask(plan0)!;
    const review: Task = { ...t0, from: 0, to: p.bars.length - 1, kind: 'join', bps: { ...t0.bps!, why: 'review', zoom: true, ctx: true } };
    // (2026-12-11: the header says "Review run" / "Your choice" and the range line names the bars — the reason line says
    // something else: one message each)
    expect(whyLine(review, p, 'en')).toBe('Already learned: one run keeps it fresh.');
    expect(whyLine(review, p, 'he')).toBe('היצירה כבר נלמדה. ניגון אחד שומר אותה טרייה.');
    const chosen: Task = { ...t0, from: 12, to: 13, bps: { ...t0.bps!, why: 'chosen' } };
    expect(whyLine(chosen, p, 'en')).toBe('The bars you picked, then back to the plan.');
    expect(whyLine(chosen, p, 'he')).toBe('התיבות שבחרתם, ואז חזרה לתוכנית.');
    expect(whyLine({ ...chosen, from: 8, to: 9, bps: { ...chosen.bps!, copyOf: [0, 1] } }, p, 'en')).toBe('The bars you picked (same as bars 1–2), then back to the plan.');
    for (const l of ['en', 'he'] as const) for (const t of [review, chosen]) expect(whyLine(t, p, l)).not.toMatch(/Review run|Your choice|ניגון חזרה|ריצת חזרה|הבחירה שלכם/);
    expect(gateLine({ k: 'chalRun', bpm: 92, all: true, to: 31 }, p, 'en')).toBe('Challenge next: the whole piece at ⁦♩92⁩');
    expect(gateLine({ k: 'chalRun', bpm: 88, all: true, to: 31, follow: true }, p, 'he')).toBe('שוב קצת לאט יותר: כל היצירה ב־⁦♩88⁩');
  });
});
