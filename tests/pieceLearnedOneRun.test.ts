// Owner 2026-12-13, the one-performance rule: music exams pass a piece on ONE performance, so ONE clean whole-piece run at
// or above the target learns it — one continuous take, never stitched sections, whoever set the tempo. Then the one-time
// celebration and the what-next panel (2–3 level-fit library pieces, never a learned one); a learned piece never climbs
// above its target; records stored before load as they were.
import { describe, expect, it } from 'vitest';
import { initPlan, keepPiece, keptInRepertoire, nextTask, promoteLearned, recordRep, reviewDue, startDay, LEARN_RUNS, type PlanState, type Task } from '../src/engine/piece/coach';
import { adoptBalanced, pieceOwnTask } from '../src/engine/piece/balanced';
import { repStateOf, withRep } from '../src/engine/piece/repState';
import { whatNextPieces } from '../src/engine/piece/whatNext';
import { coachLine, fullMissLine, pieceCele } from '../src/ui/Pieces';
import { LIBRARY } from '../src/content/classicalLibrary';
import type { Piece } from '../src/engine/piece/score';

function piece(bars = 8): Piece {
  return {
    title: 'T',
    tempo: 100,
    bars: Array.from({ length: bars }, (_, i) => ({ number: String(i + 1), start: i * 4, beats: 4 })),
    notes: Array.from({ length: bars * 4 }, (_, i) => ({ midi: 40 + i, start: i, dur: 1, hand: 'R', bar: Math.floor(i / 4) })),
  } as unknown as Piece;
}
const P = piece();
const fresh = (): PlanState => startDay(adoptBalanced(initPlan(P, { target: 100 }, '2026-12-13'), P, 'piece:t'), '2026-12-13', { now: new Date('2026-12-13T08:00:00Z') });
// (the "every bar is in" line is said once a piece; it is said already when a whole run is tried)
const said = (): PlanState => { const f = fresh(); return { ...f, bps: { ...f.bps!, allOpenSaid: true } }; };
const barNotes = Object.fromEntries(Array.from({ length: 8 }, (_, b) => [b, 4]));
const whole = (s: PlanState, tempo: number, o: Partial<Task> = {}): Task => ({ chunk: 'j0-7', kind: 'join', from: 0, to: 7, tempo, bps: nextTask(s)?.bps, ...o }) as Task;
const clean = { acc: 1, timingOk: true, barNotes, barErrors: {} };
let clock = Date.parse('2026-12-13T08:01:00Z');
const at = () => new Date((clock += 60_000));

describe('the one-performance rule', () => {
  it('LEARN_RUNS is one', () => expect(LEARN_RUNS).toBe(1));

  it('one clean whole run at the target learns the piece; the celebration shows once', () => {
    const r = recordRep(fresh(), whole(fresh(), 100), clean, at());
    expect(r.state.done).toBe(true);
    expect(r.events.find((e) => e.k === 'pieceDone')).toEqual({ k: 'pieceDone', tempo: 100, target: 100 });
    expect(pieceCele(r.events, 'en')).toMatchObject({ k: 'learned', tempo: 100, target: 100 });
    // the next take (none is served; a forced one) never celebrates again
    const again = recordRep(r.state, whole(r.state, 100), clean, at());
    expect(pieceCele(again.events, 'en')).toBeNull();
    expect(again.events.some((e) => e.k === 'pieceDone' || e.k === 'fullRun')).toBe(false);
  });

  it('above the target counts too, whoever set the tempo (a challenge, the learner’s own faster tempo)', () => {
    const s = fresh();
    const own = recordRep(s, whole(s, 112, { bps: { ...nextTask(s)!.bps!, own: { kind: 'fast', ask: 90 } } }), clean, at());
    expect(own.state.done).toBe(true);
    expect(pieceCele(own.events, 'en')?.line).toBe('The whole piece clean at ♩112, above the ♩100 target. The piece is learned.');
    const chal = recordRep(s, whole(s, 100, { bps: { ...nextTask(s)!.bps!, chal: { base: 90 } } }), clean, at());
    expect(chal.state.done).toBe(true);
  });

  it('under the target does not count', () => {
    const s = fresh();
    expect(recordRep(s, whole(s, 99), clean, at()).state.done).toBe(false);
  });

  it('owner 2026-12-14: a run clean at 95 % with a slip in one bar learns the piece (no wrong-bar guard)', () => {
    const s = fresh();
    const r = recordRep(s, whole(s, 100), { acc: 0.97, timingOk: true, barNotes, barErrors: { 5: 1 }, errorBar: 5 }, at());
    expect(r.state.done).toBe(true);
    expect(r.events.some((e) => e.k === 'pieceDone')).toBe(true);
  });

  it('94 % at the target is not learned, and the line names 94 against 95 (he + en)', () => {
    const s = said();
    const r = recordRep(s, whole(s, 100), { acc: 0.94, timingOk: true, barNotes, barErrors: { 5: 2 }, errorBar: 5 }, at());
    expect(r.state.done).toBe(false);
    const miss = r.events.find((e) => e.k === 'fullMiss');
    expect(miss).toMatchObject({ tempo: 100, target: 100, why: 'notes', acc: 94, need: 95 });
    expect(coachLine(r.events, 'en', P, r.state)).toBe('Whole run at ♩100: 94% of notes, 95% needed.');
    expect(coachLine(r.events, 'he', P, r.state)).toMatch(/94%.*95%/);
    expect(fullMissLine({ tempo: 100, why: 'notes', acc: 91, need: 95 }, 'en')).toBe('Whole run at ♩100: 91% of notes, 95% needed.');
    // 94.9 % shows as 94, never "95 against 95"
    const edge = recordRep(s, whole(s, 100), { acc: 0.949, timingOk: true, barNotes, barErrors: {}, errorBar: 5 }, at());
    expect(edge.events.find((e) => e.k === 'fullMiss')).toMatchObject({ acc: 94, need: 95 });
  });

  it('a stopped whole run is not learned, and says it stopped; under the target says nothing of the kind', () => {
    const s = said();
    const r = recordRep(s, whole(s, 100), { acc: 1, timingOk: true, stopped: true, barNotes, barErrors: {} }, at());
    expect(r.state.done).toBe(false);
    expect(r.events.find((e) => e.k === 'fullMiss')).toMatchObject({ why: 'stop' });
    expect(coachLine(r.events, 'en', P, r.state)).toMatch(/stopped/);
    // a gap in the run (a continuity stop) breaks it too
    const gap = recordRep(s, whole(s, 100), { ...clean, continuity: { stops: 1, restarts: 0, rec: null } } as never, at());
    expect(gap.state.done).toBe(false);
    expect(recordRep(s, whole(s, 90), { acc: 0.9, timingOk: true, barNotes, barErrors: {} }, at()).events.some((e) => e.k === 'fullMiss')).toBe(false);
  });

  it('rep.learned and plan.done are one definition: a run at 95 %+ sets both, 94 % neither, a stop neither', () => {
    const ctx = { level: 2, verified: true };
    const cases: [string, Parameters<typeof recordRep>[2], boolean][] = [
      ['clean', clean, true],
      ['97 % with a slip', { acc: 0.97, timingOk: true, barNotes, barErrors: { 5: 1 }, errorBar: 5 }, true],
      ['94 %', { acc: 0.94, timingOk: true, barNotes, barErrors: { 5: 2 }, errorBar: 5 }, false],
      ['stopped', { acc: 1, timingOk: true, stopped: true, barNotes, barErrors: {} }, false],
    ];
    for (const [name, res, want] of cases) {
      const r = recordRep(said(), whole(said(), 100), res, at());
      const plan = withRep(r.state, ctx);
      expect([name, r.state.done, !!plan.rep?.learned]).toEqual([name, want, want]);
    }
    // a higher level reads the same 95 % (no 96 / 97 % bands any more)
    const r = recordRep(said(), whole(said(), 100), { acc: 0.955, timingOk: true, barNotes, barErrors: { 5: 1 }, errorBar: 5 }, at());
    expect([r.state.done, !!withRep(r.state, { level: 7, verified: true }).rep?.learned]).toEqual([true, true]);
    // notes right but the time broke: neither
    const late = recordRep(said(), whole(said(), 100), { acc: 1, timingOk: false, barNotes, barErrors: {}, errorBar: 5 }, at());
    expect([late.state.done, !!withRep(late.state, { level: 2, verified: true }).rep?.learned]).toEqual([false, false]);
  });

  it('a stitched set of sections does not count (each section clean at the target, never one continuous run)', () => {
    let s = fresh();
    for (const [from, to] of [[0, 3], [4, 7]]) {
      const t = { ...whole(s, 100), chunk: `j${from}-${to}`, from, to };
      s = recordRep(s, t, clean, at()).state;
    }
    expect(s.done).toBe(false);
    expect(repStateOf(s, { level: 2, verified: true }).state).toBe('learning');
  });

  it('the repertoire credit: one clean whole run learns it there too', () => {
    const r = recordRep(fresh(), whole(fresh(), 100), clean, at());
    expect(repStateOf(r.state, { level: 2, verified: true }).state).not.toBe('learning');
  });
});

describe('records stored before the rule', () => {
  const runs = ['2026-11-10', '2026-11-11'].map((d) => ({ at: `${d}T10:00:00.000Z`, chunk: 'j0-7', tempo: 100, acc: 1, clean: true, from: 0, to: 7, full: d }));
  it('a piece learned before keeps its reviews (no `off`), unchanged by the promotion', () => {
    const old: PlanState = { ...initPlan(P, { target: 100 }, '2026-11-11'), done: true, log: runs, maint: { step: 0, due: '2026-11-12', runs: 0 } };
    expect(keptInRepertoire(old)).toBe(true);
    expect(reviewDue(old, '2026-11-12')).toBe(true);
    expect(promoteLearned(old).state).toBe(old);
  });
  it('a plan with one clean whole run at the target (the old rule’s first of two) is learned on open, with its celebration', () => {
    const half = adoptBalanced({ ...initPlan(P, { target: 100 }, '2026-11-10'), log: runs.slice(0, 1) }, P, 'piece:t');
    expect(half.done).toBe(false);
    const pr = promoteLearned(half);
    expect(pr.state.done).toBe(true);
    expect(pr.events).toEqual([{ k: 'pieceDone', tempo: 100, target: 100 }]);
    expect(promoteLearned(pr.state).events).toEqual([]);
  });
});

describe('retroactive credit (owner 2026-12-14)', () => {
  const day = '2026-12-13';
  const slipRun = { at: `${day}T16:30:00.000Z`, chunk: 'j0-7', tempo: 100, acc: 0.97, clean: true, from: 0, to: 7, be: { 5: 1 }, cold: true, stops: 0, u: 1 };
  const stored = (log: object[]): PlanState => adoptBalanced({ ...initPlan(P, { target: 100 }, day), log: log as never }, P, 'piece:t');

  it('a stored plan holding a whole, continuous, clean run at the target with a slip is learned on open, once', () => {
    const plan = stored([slipRun]);
    expect(plan.done).toBe(false);
    const pr = promoteLearned(plan);
    expect(pr.state.done).toBe(true);
    expect(pr.events).toEqual([{ k: 'pieceDone', tempo: 100, target: 100 }]);
    expect(pr.state.log[0].full).toBe('2026-12-13');
    // the next open: nothing again
    expect(promoteLearned(pr.state).events).toEqual([]);
    // and the repertoire agrees
    expect(!!withRep(pr.state, { level: 2, verified: true }).rep?.learned).toBe(true);
  });

  it('a run that was stopped, below the target, not the whole piece, or not clean is not credited', () => {
    for (const bad of [{ stops: 1 }, { tempo: 99 }, { to: 3 }, { clean: false, acc: 0.9 }]) {
      const pr = promoteLearned(stored([{ ...slipRun, ...bad }]));
      expect([JSON.stringify(bad), pr.state.done, pr.events.length]).toEqual([JSON.stringify(bad), false, 0]);
    }
  });

  it('ornaments stay two marks: the plain run learns it; the full mark needs a run with every ornament clean', () => {
    const base = stored([slipRun]);
    const withOrn: PlanState = { ...base, bps: { ...base.bps!, orn: { bars: [2], only: false } as never } };
    const pr = promoteLearned(withOrn);
    expect(pr.state.done).toBe(true);
    expect(pr.state.full).toBeUndefined();
    expect(pr.events.map((e) => e.k)).toEqual(['pieceDone']);
    const both = promoteLearned({ ...withOrn, log: [{ ...slipRun, ornOk: true }] as never });
    expect(both.state.done).toBe(true);
    expect(both.state.full).toBeDefined();
    expect(both.events.map((e) => e.k).sort()).toEqual(['pieceDone', 'pieceFull']);
  });
});

describe('after learned: nothing climbs above the target', () => {
  it('no take is served until the piece is kept; then only the review run, at the target', () => {
    const { state } = recordRep(fresh(), whole(fresh(), 112), clean, at());
    expect(nextTask(state)).toBeNull();
    expect(nextTask(startDay(state, '2026-12-30'))).toBeNull();
    const kept = keepPiece(state, '2026-12-13');
    expect(keptInRepertoire(kept)).toBe(true);
    const day = startDay(kept, '2026-12-20');
    const t = nextTask(day)!;
    expect(t).toMatchObject({ kind: 'review', tempo: 100 });
    expect(pieceOwnTask(day, t, 6).task.tempo).toBe(100);
    // a missed review never un-passes the piece
    const miss = recordRep(day, t, { acc: 0.6, timingOk: false, errorBar: 2 }, at());
    expect(miss.state.done).toBe(true);
  });
});

describe('what next: 2–3 level-fit library pieces, never a learned one', () => {
  const piano = LIBRARY.filter((x) => x.instrument === 'piano' && x.type === 'piece');
  const just = piano.find((x) => x.level === 2)!;
  it('offers 2–3 pieces at the level or one step up, with why', () => {
    const picks = whatNextPieces({ just, level: null, library: piano, learned: new Set() });
    expect(picks.length).toBeGreaterThanOrEqual(2);
    expect(picks.length).toBeLessThanOrEqual(3);
    for (const p of picks) {
      expect(p.level).toBeGreaterThanOrEqual(just.level);
      expect(p.level).toBeLessThanOrEqual(just.level + 1);
      expect(p.id).not.toBe(just.id);
    }
  });
  it('excludes pieces already learned, and puts the ladder shelf’s picks first', () => {
    const first = whatNextPieces({ just, level: null, library: piano, learned: new Set() });
    const learned = new Set(first.map((p) => p.id));
    const next = whatNextPieces({ just, level: null, library: piano, learned });
    expect(next.length).toBeGreaterThanOrEqual(2);
    for (const p of next) expect(learned.has(p.id)).toBe(false);
    const shelfId = piano.find((x) => x.level === 3 && !learned.has(x.id) && x.composerKey !== just.composerKey)!.id;
    const withShelf = whatNextPieces({ just, level: null, library: piano, learned, shelf: [{ id: shelfId, fills: ['level'] }] });
    expect(withShelf[0]).toMatchObject({ id: shelfId, why: { fills: ['level'] } });
  });
  it('builds on what the piece trained (a shared technique is named)', () => {
    const picks = whatNextPieces({ just, level: null, library: piano, learned: new Set() });
    expect(picks.some((p) => p.why.shared.length > 0)).toBe(true);
  });
});
