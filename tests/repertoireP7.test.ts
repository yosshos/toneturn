// SPEC-REPERTOIRE-READING P7: the teacher's marks (Confirm level, Mark learned, Set style; each with a reason, logged,
// undoable, never cached over the measured evidence), the flexible judge accepting what the strict one accepts, the
// teacher's snapshot summary guards, and the play-without-repeats run (§2.8: a run with or without repeats both count).
import { describe, expect, it } from 'vitest';
import type { PlanState, RepLog } from '../src/engine/piece/coach';
import { repStateOf, withRep } from '../src/engine/piece/repState';
import { reasonOk, repSnapFromRaw, snapPieceLine, teacherLine, teacherOf, timingOf, withTeacher, type RepMark } from '../src/engine/piece/teacherMarks';
import { acceptFlex } from '../src/engine/piece/accept';
import { flexJudge } from '../src/engine/piece/rubato';
import { realise } from '../src/engine/ornaments';
import type { Piece, PieceNote } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { expTimeMs } from '../src/engine/drills/analyze';
import type { Drill, PlayedNote } from '../src/engine/drills/types';
import { analyzeTake } from '../src/engine/drills/analyze';
import { withoutRepeats } from '../src/engine/piece/repeats';
import type { PieceBar } from '../src/engine/piece/score';
import { initPlan } from '../src/engine/piece/coach';
import { flowTask, initFlow, meet } from '../src/engine/piece/stages';
import { pieceTake } from '../src/engine/piece/take';
import { PIANO } from '../src/engine/piece/instrument';
import { estimateWhy } from '../src/engine/piece/pieceDifficulty';

const DAY = (d: number, h = 10) => new Date(Date.UTC(2026, 10, 1 + d, h)).toISOString();
const run = (d: number, u: number, o: Partial<RepLog> = {}, h = 10): RepLog => ({ at: DAY(d, h), chunk: 'all', tempo: Math.round(100 * u), acc: 1, clean: true, from: 0, to: 15, u, ...o });
const planOf = (log: RepLog[], extra: Record<string, unknown> = {}) =>
  ({ target: 100, chunks: [{ id: 'all', kind: 'chunk', from: 0, to: 15, tempo: 60, status: 'open', recent: [], fails: 0, downs: 0, best: 0 }], order: ['all'], cursor: 'all', upsInRow: 0, repsOnCursor: 0, totalUps: 0, loop: null, burst: null, warm: [], day: '2026-11-01', fullRuns: [], done: false, log, ...extra }) as unknown as PlanState;

const mark = (o: Partial<RepMark>): RepMark => ({ id: Math.random().toString(36).slice(2), piece: 'p1', kind: 'tier', reason: 'Played it well at the lesson', by: 'Dana', at: DAY(3), ...o });
const lw = (n: number) => `Level ${n}`;

describe('teacher marks (§2.10, §6.1)', () => {
  it('a reason is required: a few words, at most a line or two', () => {
    expect(reasonOk('')).toBe(false);
    expect(reasonOk('  ok ')).toBe(false);
    expect(reasonOk('Clean at the lesson')).toBe(true);
    expect(reasonOk('x'.repeat(400))).toBe(false);
  });

  it('the latest live mark of each kind; an undone one drops out', () => {
    const ms = [mark({ tier: 3, at: DAY(1) }), mark({ tier: 4, at: DAY(2) }), mark({ kind: 'style', style: 'flexible', at: DAY(3), reason: 'Romantic: rubato is right' })];
    const t = teacherOf(ms, 'p1')!;
    expect(t.tier).toBe(4);
    expect(t.style).toBe('flexible');
    expect(t.reason).toBe('Romantic: rubato is right');
    // undo the Level-4 confirmation: the Level-3 one is in effect again
    const undone = ms.map((m, i) => (i === 1 ? { ...m, undoneAt: DAY(4) } : m));
    expect(teacherOf(undone, 'p1')!.tier).toBe(3);
    // every mark undone: nothing
    expect(teacherOf(ms.map((m) => ({ ...m, undoneAt: DAY(5) })), 'p1')).toBeNull();
    // another piece's marks never apply
    expect(teacherOf(ms, 'p2')).toBeNull();
  });

  it('Confirm level: shown and counted, never cached, so an undo takes it away (measured evidence untouched)', () => {
    const plan = planOf([run(0, 0.8, { cold: true }), run(1, 0.7, { cold: false })]);
    const ctx = { level: 2, verified: false, now: DAY(5) };
    const base = repStateOf(plan, ctx);
    const confirmed = withTeacher(plan, teacherOf([mark({ tier: 4 })], 'p1'));
    const r = repStateOf(confirmed, ctx);
    expect(r.tierHW).toBe(4);
    expect(r.byTeacher).toBe(true);
    // the cache keeps the measured high-water only
    const cached = withRep(confirmed, ctx);
    expect(cached.rep?.tierHW).toBe(base.tierHW);
    const undone = withTeacher(cached, null);
    expect(undone.rep?.teacher).toBeUndefined();
    expect(repStateOf(undone, ctx).tierHW).toBe(base.tierHW);
    expect(undone.log).toEqual(plan.log);
  });

  it('Mark learned: a piece with no qualifying runs counts as learned at its best clean tempo, undone → learning again', () => {
    // (a clean take with a stop: no qualifying run — one clean continuous run would learn it, owner 2026-12-13)
    const plan = planOf([run(0, 0.6, { cold: false, stops: 1 })]);
    const ctx = { level: 3, verified: true, now: DAY(2) };
    expect(repStateOf(plan, ctx).state).toBe('learning');
    const marked = withTeacher(plan, teacherOf([mark({ kind: 'learned' })], 'p1'));
    const r = repStateOf(marked, ctx);
    expect(r.state).not.toBe('learning');
    expect(r.u).toBeCloseTo(0.6);
    expect(r.byTeacher).toBe(true);
    expect(withRep(marked, ctx).rep?.learned).toBeUndefined();
    expect(repStateOf(withTeacher(marked, null), ctx).state).toBe('learning');
  });

  it('Set style applies to uploads only; a library piece keeps its own flag', () => {
    expect(timingOf('strict', false, { style: 'flexible' })).toBe('flexible');
    expect(timingOf('strict', true, { style: 'flexible' })).toBe('strict');
    expect(timingOf('flexible', false, null)).toBe('flexible');
  });

  it("the student's line names the teacher, what was marked and why (both languages, no zero)", () => {
    const t = teacherOf([mark({ tier: 4 }), mark({ kind: 'learned', at: DAY(4), reason: 'Heard it start to end' })], 'p1');
    expect(teacherLine(t, 'en', lw)).toBe('Your teacher (Dana): Marked learned, Level 4 confirmed · Heard it start to end');
    expect(teacherLine(t, 'he', (n) => `רמה ${n}`)).toBe('המורה (Dana): סומנה כנלמדה, רמה 4 אושרה · Heard it start to end');
    expect(teacherLine(null, 'en', lw)).toBeNull();
  });
});

describe("the teacher's summary (§6.1) from a raw snapshot", () => {
  it('guards: malformed pieces dropped, a line per piece', () => {
    const s = repSnapFromRaw({ pieces: [{ k: 'lib:a', lib: 'a', st: 'learned', lv: 3, src: 'label', bpm: 96, target: 112, cold: '2026-12-01' }, { st: 'bogus' }, null], reading: { level: 2, n: 5, days: 2, need: 8, needDays: 3 } })!;
    expect(s.pieces).toHaveLength(1);
    expect(s.reading?.n).toBe(5);
    expect(snapPieceLine(s.pieces[0], 'en', lw, () => '9 days ago')).toBe('Learned · Level 3 · ⁦♩96/112⁩ · cold 9 days ago');
    expect(snapPieceLine({ ...s.pieces[0], st: 'learning', lv: null, cold: null, src: 'est' }, 'en', lw, () => '')).toBe('Learning · ⁦♩96/112⁩');
    expect(repSnapFromRaw(null)).toBeNull();
    expect(repSnapFromRaw({})).toBeNull();
  });
});

// ---------------------------------------------------------------- the flexible judge accepts what the strict one does

function piece(bars: [number, number, number, 'R' | 'L'][][], extra: Partial<Piece> = {}): Piece {
  const notes: PieceNote[] = bars.flatMap((ns, b) => ns.map(([midi, s, dur, hand]) => ({ midi, start: b * 4 + s, dur, bar: b, hand })));
  return { title: 'T', bars: bars.map((_, b) => ({ number: String(b + 1), start: b * 4, beats: 4, sig: [4, 4] as [number, number] })), notes, fifths: 0, source: 'musicxml', ...extra };
}
function exact(d: Drill, bpm: number): PlayedNote[] {
  const seen = new Set<string>();
  const out: PlayedNote[] = [];
  d.notes.forEach((n) => {
    const k = `${n.pitch}@${n.beat}`;
    if (seen.has(k)) return;
    seen.add(k);
    const on = expTimeMs(d, n.beat, bpm);
    out.push({ pitch: n.pitch, on, off: on + n.dur * (60000 / bpm) * 0.9, vel: 70 });
  });
  return out.sort((a, b) => a.on - b.on);
}

describe('rr-variants under the flexible judge (P7, carried from P6)', () => {
  const BPM = 60;
  const trill = realise('trill', 0, 2, 74, 76, 72);
  const p = piece(
    [
      [...trill.map((n): [number, number, number, 'R'] => [n.pitch, n.beat, n.dur, 'R']), [72, 2, 1, 'R'], [71, 3, 1, 'R']],
      [[60, 0, 1, 'R'], [64, 1, 1, 'R'], [67, 2, 1, 'R'], [72, 3, 1, 'R']],
    ],
    { ornaments: [{ beat: 0, dur: 2, hand: 'R', pitch: 74, kind: 'trill' }] },
  );
  const d = chunkDrill(p, 'x', 0, 1, BPM);
  const beatMs = 60000 / BPM;
  const exp = d.notes.map((n) => ({ beat: n.beat, pitch: n.pitch }));

  it('an alternative trill: below clean as followed, clean once accepted', () => {
    const alt = Array.from({ length: 9 }, (_, k) => ({ pitch: k % 2 ? 76 : 74, on: (k * (2 * beatMs)) / 9, off: ((k + 1) * (2 * beatMs)) / 9 - 5, vel: 70 }));
    const played = [...alt, ...exact(d, BPM).filter((n) => n.on >= 2 * beatMs - 1)].sort((a, b) => a.on - b.on);
    const fx = flexJudge(exp, played, BPM);
    expect(fx.acc).toBeLessThan(0.95);
    const fa = acceptFlex(p, 0, d.notes, played, fx);
    expect(fa.accepted).toBe(1);
    expect(fa.acc).toBe(1);
    expect(fa.ok.every(Boolean)).toBe(true);
  });

  it('a trill with a foreign note stays an error under both judges', () => {
    const bad = Array.from({ length: 8 }, (_, k) => ({ pitch: k % 2 ? 77 : 74, on: (k * (2 * beatMs)) / 8, off: ((k + 1) * (2 * beatMs)) / 8 - 5, vel: 70 }));
    const played = [...bad, ...exact(d, BPM).filter((n) => n.on >= 2 * beatMs - 1)].sort((a, b) => a.on - b.on);
    const fx = flexJudge(exp, played, BPM);
    const fa = acceptFlex(p, 0, d.notes, played, fx);
    expect(fa.accepted).toBe(0);
    expect(fa.acc).toBe(fx.acc);
  });

  it('as written: nothing to accept, the same result', () => {
    const played = exact(d, BPM);
    const fx = flexJudge(exp, played, BPM);
    const fa = acceptFlex(p, 0, d.notes, played, fx);
    expect(fa.accepted).toBe(0);
    expect(fa.acc).toBe(fx.acc);
  });
});

// ---------------------------------------------------------------- §2.8 a full run without the repeats counts too

/** Bars in playing order: [printed number, written index, notes [midi, start, dur], signs]. */
function played(bars: [string, number, [number, number, number][], PieceBar['rep']?][]): Piece {
  const notes: PieceNote[] = bars.flatMap(([, , ns], b) => ns.map(([midi, s, dur]) => ({ midi, start: b * 4 + s, dur, bar: b, hand: 'R' as const })));
  return { title: 'R', bars: bars.map(([number, w, , rep], b) => ({ number, w, start: b * 4, beats: 4, sig: [4, 4] as [number, number], ...(rep ? { rep } : {}) })), notes, fifths: 0, source: 'musicxml' };
}
const q = (m: number): [number, number, number][] => [[m, 0, 1], [m + 2, 1, 1], [m + 4, 2, 1], [m + 5, 3, 1]];

describe('withoutRepeats (§2.8, P7)', () => {
  it('|: A :| B → A B; the bars map back to the full piece, re-timed, no repeat signs left', () => {
    const p = played([['1', 0, q(60), { start: true }], ['2', 1, q(62), { end: true }], ['1', 0, q(60), { start: true }], ['2', 1, q(62), { end: true }], ['3', 2, q(64)]]);
    const r = withoutRepeats(p)!;
    expect(r.map).toEqual([0, 1, 4]);
    expect(r.piece.bars.map((b) => [b.number, b.start])).toEqual([['1', 0], ['2', 4], ['3', 8]]);
    expect(r.piece.bars.every((b) => !b.rep)).toBe(true);
    expect(r.piece.notes.filter((n) => n.bar === 2).map((n) => [n.midi, n.start])).toEqual([[64, 8], [66, 9], [68, 10], [69, 11]]);
  });
  it('a 1st ending is left out, the 2nd kept', () => {
    const p = played([['1', 0, q(60), { start: true }], ['2', 1, q(62), { end: true, ending: [1] }], ['1', 0, q(60), { start: true }], ['3', 2, q(64), { ending: [2] }]]);
    expect(withoutRepeats(p)!.map).toEqual([0, 3]);
  });
  it('no repeat → null; a jump back with no written repeat end (a da capo) → null', () => {
    expect(withoutRepeats(played([['1', 0, q(60)], ['2', 1, q(62)]]))).toBeNull();
    expect(withoutRepeats(played([['1', 0, q(60), { start: true }], ['2', 1, q(62)], ['1', 0, q(60)]]))).toBeNull();
  });
  it('through the one take path: the run without repeats is logged as the whole piece and counts as a run', () => {
    const p = played([['1', 0, q(60), { start: true }], ['2', 1, q(62), { end: true }], ['1', 0, q(60), { start: true }], ['2', 1, q(62), { end: true }], ['3', 2, q(64)]]);
    const r = withoutRepeats(p)!;
    const BPM = 60;
    const plan = initPlan(p, { target: BPM }, '2026-12-10');
    const flow = meet(initFlow(p, plan, 'strict'));
    const ft0 = flowTask(plan, flow, p);
    const d = chunkDrill(r.piece, 'x', 0, r.piece.bars.length - 1, BPM);
    const ft = { ...ft0, task: { ...ft0.task!, from: 0, to: r.piece.bars.length - 1, tempo: BPM, kind: 'review' as const }, pre: undefined, memory: undefined };
    const notes = exact(d, BPM);
    const m = { ...analyzeTake(d, BPM, notes, { latencyMs: 0, velMin: 20, velMax: 110 }), src: 'midi' as const };
    const out = pieceTake({ p: r.piece, plan, flow, ft, drill: d, m, played: notes, cal: { latencyMs: 0, velMin: 20, velMax: 110 }, inst: PIANO, src: 'midi', bpm: BPM, flexible: false, lang: 'en', now: new Date('2026-12-10T10:00:00Z'), day: '2026-12-10', noRep: { map: r.map, to: p.bars.length - 1 } });
    expect(out.kind).toBe('rep');
    expect(out.clean).toBe(true);
    const e = out.plan.log[out.plan.log.length - 1];
    expect([e.from, e.to]).toEqual([0, 4]);
    // the same run on a second day, cold → learned (one "learned" rule, with or without the repeats)
    const out2 = pieceTake({ p: r.piece, plan: out.plan, flow: out.flow, ft, drill: d, m, played: notes, cal: { latencyMs: 0, velMin: 20, velMax: 110 }, inst: PIANO, src: 'midi', bpm: BPM, flexible: false, lang: 'en', now: new Date('2026-12-11T10:00:00Z'), day: '2026-12-11', noRep: { map: r.map, to: p.bars.length - 1 } });
    expect(repStateOf(out2.plan, { level: 1, verified: true, now: '2026-12-11T12:00:00Z' }).state).not.toBe('learning');
  });
});

describe('estimateWhy (§6 "≈ Level N (estimated) · Why?")', () => {
  it('names the speed part of a fast one-hand run piece, and nothing for an empty one', () => {
    const fast = played(Array.from({ length: 8 }, (_, b) => [String(b + 1), b, Array.from({ length: 16 }, (_, k): [number, number, number] => [60 + ((k * 2) % 12), k * 0.25, 0.25])] as [string, number, [number, number, number][]]));
    expect(estimateWhy(fast, 160)).toContain('tempo');
    expect(estimateWhy({ ...fast, notes: [] }, 160)).toEqual([]);
  });
});

describe('afterRunLine (§6 "After a run")', () => {
  it('names the learned tempo and the piece level once, and nothing when the take changed neither', async () => {
    const { afterRunLine } = await import('../src/ui/RepShelf');
    const before = { state: 'learning' as const, tierHW: null, u: null };
    const after = { state: 'learned' as const, tierHW: 4, u: 1 };
    const en = afterRunLine(before, after, 120, 'en')!;
    expect(en).toContain('Learned at');
    expect(en).toContain('120');
    expect(en).toContain('Level 4');
    expect(afterRunLine(before, after, 120, 'he')).toContain('נלמדה');
    expect(afterRunLine(after, after, 120, 'en')).toBeNull();
    expect(afterRunLine(before, before, 120, 'en')).toBeNull();
  });
});
