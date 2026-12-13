// Owner 2026-12-13, the one-performance rule: music exams pass a piece on ONE performance, so ONE clean whole-piece run at
// or above the target learns it — one continuous take, never stitched sections, whoever set the tempo. Then the one-time
// celebration and the what-next panel (2–3 level-fit library pieces, never a learned one); a learned piece never climbs
// above its target; records stored before load as they were.
import { describe, expect, it } from 'vitest';
import { initPlan, keepPiece, keptInRepertoire, nextTask, promoteLearned, recordRep, reviewDue, startDay, LEARN_RUNS, type PlanState, type Task } from '../src/engine/piece/coach';
import { adoptBalanced, pieceOwnTask } from '../src/engine/piece/balanced';
import { repStateOf } from '../src/engine/piece/repState';
import { whatNextPieces } from '../src/engine/piece/whatNext';
import { pieceCele } from '../src/ui/Pieces';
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

  it('a run with one wrong bar does not count', () => {
    const s = fresh();
    const r = recordRep(s, whole(s, 100), { acc: 0.97, timingOk: true, barNotes, barErrors: { 5: 1 }, errorBar: 5 }, at());
    expect(r.state.done).toBe(false);
    expect(r.events.some((e) => e.k === 'pieceDone')).toBe(false);
    // nor a run whose notes were right but its timing broke in a bar
    expect(recordRep(s, whole(s, 100), { acc: 1, timingOk: false, barNotes, barErrors: {}, errorBar: 5 }, at()).state.done).toBe(false);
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
