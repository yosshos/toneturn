// SPEC-CROSS-MODULE-CREDIT §2.2: one matching function for every module's take — a block of today's plan, or off plan
// with a reason that names the plan's target.
import { describe, expect, it } from 'vitest';
import { matchTake, type DayPlan, type PlanBlock, type TakeFact } from '../src/engine/dayCredit';

const Db = 1; // D♭
const plan = (blocks: PlanBlock[], over: Partial<DayPlan> = {}): DayPlan => ({ course: 'keys', created: '2026-12-14T08:00:00Z', device: 'A', rev: 0, total: blocks.reduce((a, b) => a + b.minutes, 0), blocks, cells: [], week: { root: Db, group: 'major' }, at: 0, ...over });
const fact = (f: Partial<TakeFact>): TakeFact => ({ course: 'keys', module: 'drills-key', sitting: 's1', activeMs: 20000, soundingMs: 10000, ...f });
const DB_SCALE = 'scales:scale:1:RL:o2';
const C_SCALE = 'scales:scale:0:RL:o2';
const G_SCALE = 'scales:scale:7:RL:o2';

describe('matchTake: a match per target kind', () => {
  it('keys / strengthen / mistakes / rubato / teacher: a held cell or item', () => {
    for (const kind of ['keys', 'strengthen', 'mistakes', 'rubato'] as const) {
      const p = plan([{ id: 'b', target: { kind } as PlanBlock['target'], minutes: 10, items: [DB_SCALE], cells: ['major:1:scale'] }]);
      expect(matchTake(p, fact({ item: DB_SCALE }))).toEqual({ kind: 'block', blockKey: 'b' });
      expect(matchTake(p, fact({ cell: 'major:1:scale' }))).toEqual({ kind: 'block', blockKey: 'b' });
    }
    const t = plan([{ id: 't', target: { kind: 'teacher', ids: [C_SCALE] }, minutes: 5 }]);
    expect(matchTake(t, fact({ item: C_SCALE }))).toEqual({ kind: 'block', blockKey: 't' });
    expect(matchTake(t, fact({ assignment: 'a1' }))).toEqual({ kind: 'block', blockKey: 't' });
  });
  it('rung with cells, rung without cells, key, item', () => {
    expect(matchTake(plan([{ id: 'r', target: { kind: 'rung', rung: 'scale', group: 'major', cells: ['major:1:scale'] }, minutes: 5, cells: ['major:1:scale'] }]), fact({ cell: 'major:1:scale' })).kind).toBe('block');
    expect(matchTake(plan([{ id: 'r', target: { kind: 'rung', rung: 'scale', group: 'major' }, minutes: 5 }]), fact({ cell: 'major:7:scale' })).kind).toBe('block');
    expect(matchTake(plan([{ id: 'k', target: { kind: 'key', root: Db, group: 'major' }, minutes: 5 }]), fact({ item: DB_SCALE }))).toEqual({ kind: 'block', blockKey: 'k' });
    expect(matchTake(plan([{ id: 'i', target: { kind: 'item', id: C_SCALE }, minutes: 5 }]), fact({ item: G_SCALE }))).toEqual({ kind: 'block', blockKey: 'i' });
  });
  it('family: levels and the sight dose', () => {
    const p = plan([{ id: 'f', target: { kind: 'family', family: 'grooves', levels: ['2'] }, minutes: 5 }]);
    expect(matchTake(p, fact({ course: 'keys', family: 'grooves', level: '2' })).kind).toBe('block');
    expect(matchTake(p, fact({ family: 'grooves', level: '3' }))).toEqual({ kind: 'off', reason: 'exercise', planTarget: { kind: 'level', family: 'grooves', level: '2' } });
    const s = plan([{ id: 's', target: { kind: 'family', family: 'sight', sight: true }, minutes: 5 }]);
    expect(matchTake(s, fact({ module: 'reading', family: 'sight', sight: true })).kind).toBe('block');
    expect(matchTake(s, fact({ module: 'reading', family: 'sight' })).kind).toBe('off');
  });
  it('repertoire: the same piece; another piece is off plan naming today\'s piece', () => {
    const p = plan([{ id: 'rep', target: { kind: 'improv', mode: 'repertoire', piece: 'lib:minuet-g' }, minutes: 10 }]);
    expect(matchTake(p, fact({ module: 'piece', piece: 'lib:minuet-g' }))).toEqual({ kind: 'block', blockKey: 'rep' });
    expect(matchTake(p, fact({ module: 'piece', piece: 'lib:fur-elise' }))).toEqual({ kind: 'off', reason: 'piece', planTarget: { kind: 'piece', piece: 'lib:minuet-g' } });
    const g = plan([{ id: 'rr', target: { kind: 'game', game: 'rep-review', piece: 'lib:minuet-g' }, minutes: 5 }]);
    expect(matchTake(g, fact({ module: 'piece', piece: 'lib:minuet-g' })).kind).toBe('block');
  });
  it('improvisation: the key of the week, or the block\'s root; another key is off plan (Q4)', () => {
    const p = plan([{ id: 'im', target: { kind: 'improv', mode: 'improv' }, minutes: 5 }]);
    expect(matchTake(p, fact({ module: 'improv', key: { root: Db, group: 'major' } })).kind).toBe('block');
    expect(matchTake(p, fact({ module: 'improv', key: { root: 0, group: 'major' } }))).toEqual({ kind: 'off', reason: 'key', planTarget: { kind: 'key', root: Db, group: 'major' } });
    const r = plan([{ id: 'im', target: { kind: 'improv', mode: 'improv', root: 7, group: 'major' }, minutes: 5 }]);
    expect(matchTake(r, fact({ module: 'improv', key: { root: 7, group: 'major' } })).kind).toBe('block');
    const gr = plan([{ id: 'g', target: { kind: 'improv', mode: 'grooves' }, minutes: 5 }]);
    expect(matchTake(gr, fact({ module: 'improv', mode: 'grooves' })).kind).toBe('block');
  });
  it('area / skill / topic; another area is off plan naming the plan\'s areas', () => {
    const p = plan([{ id: 'a', target: { kind: 'area', area: 'pitch' }, minutes: 5 }, { id: 'c', target: { kind: 'area', area: 'time' }, minutes: 5 }], { course: 'ear' });
    expect(matchTake(p, fact({ course: 'ear', module: 'ear', area: 'time' }))).toEqual({ kind: 'block', blockKey: 'c' });
    expect(matchTake(p, fact({ course: 'ear', module: 'ear', area: 'memory' }))).toEqual({ kind: 'off', reason: 'area', planTarget: { kind: 'areas', areas: ['pitch', 'time'] } });
    expect(matchTake(plan([{ id: 's', target: { kind: 'skill', skill: 'intervals' }, minutes: 5 }]), fact({ module: 'ear', skill: 'intervals' })).kind).toBe('block');
    expect(matchTake(plan([{ id: 't', target: { kind: 'topic', topic: 'modes' }, minutes: 5 }]), fact({ module: 'ear', topic: 'modes' })).kind).toBe('block');
  });
  it('vocal: same axis, one of the refs; path: a step', () => {
    const v = plan([{ id: 'v', target: { kind: 'vocal', axis: 'pitch', refs: [3, 4] }, minutes: 5 }], { course: 'voice' });
    expect(matchTake(v, fact({ course: 'voice', module: 'voice', vocal: { axis: 'pitch', ref: 4 } })).kind).toBe('block');
    expect(matchTake(v, fact({ course: 'voice', module: 'voice', vocal: { axis: 'pitch', ref: 5 } })).kind).toBe('off');
    expect(matchTake(plan([{ id: 'p', target: { kind: 'path', gated: true }, minutes: 5 }]), fact({ module: 'path', path: 'u1s2' })).kind).toBe('block');
  });
  it('warm-up and off-app practice are never filled from outside', () => {
    const p = plan([{ id: 'w', target: { kind: 'warmup' }, minutes: 3, items: [DB_SCALE] }, { id: 'pr', target: { kind: 'practice' }, minutes: 3 }]);
    expect(matchTake(p, fact({ item: DB_SCALE })).kind).toBe('off');
  });
});

describe('matchTake: order rules', () => {
  it('rule 2: a cell held by a weakest-first block counts; the key reason only when no block holds the cell', () => {
    const p = plan([{ id: 'keys', target: { kind: 'keys' }, minutes: 15, items: [DB_SCALE, G_SCALE] }]);
    expect(matchTake(p, fact({ item: G_SCALE })).kind).toBe('block');
    expect(matchTake(p, fact({ item: C_SCALE }))).toEqual({ kind: 'off', reason: 'key', planTarget: { kind: 'key', root: Db, group: 'major' } });
  });
  it('no block of the take\'s kind: reason none (silent)', () => {
    const p = plan([{ id: 'keys', target: { kind: 'keys' }, minutes: 15, items: [DB_SCALE] }]);
    expect(matchTake(p, fact({ module: 'piece', piece: 'lib:x' }))).toEqual({ kind: 'off', reason: 'none', planTarget: { kind: 'none' } });
  });
  it('games never cross: a game take fills only its game block; a non-game take never fills a game block', () => {
    const p = plan([{ id: 'g', target: { kind: 'game', game: 'rush' }, minutes: 5 }, { id: 'a', target: { kind: 'area', area: 'pitch' }, minutes: 5 }]);
    expect(matchTake(p, fact({ module: 'game', game: 'rush', area: 'pitch' }))).toEqual({ kind: 'block', blockKey: 'g' });
    expect(matchTake(p, fact({ module: 'game', game: 'other', area: 'pitch' }))).toEqual({ kind: 'off', reason: 'game-only', planTarget: { kind: 'none' } });
    expect(matchTake(p, fact({ module: 'ear', area: 'pitch' }))).toEqual({ kind: 'block', blockKey: 'a' });
  });
  it('course first: another course\'s take never matches', () => {
    const p = plan([{ id: 'keys', target: { kind: 'keys' }, minutes: 15, items: [DB_SCALE] }]);
    expect(matchTake(p, fact({ course: 'guitar', item: DB_SCALE }))).toEqual({ kind: 'off', reason: 'other-course', planTarget: { kind: 'none' } });
  });
  it('rule 5: the first taking block with room from the block in progress on; all full → the last (surplus)', () => {
    const p = plan([{ id: 'k1', target: { kind: 'keys' }, minutes: 5, items: [DB_SCALE] }, { id: 'x', target: { kind: 'warmup' }, minutes: 2 }, { id: 'k2', target: { kind: 'keys' }, minutes: 5, items: [DB_SCALE] }], { at: 1 });
    expect(matchTake(p, fact({ item: DB_SCALE }))).toEqual({ kind: 'block', blockKey: 'k2' });
    expect(matchTake(p, fact({ item: DB_SCALE }), { k2: 5 * 60000 })).toEqual({ kind: 'block', blockKey: 'k1' });
    expect(matchTake(p, fact({ item: DB_SCALE }), { k1: 5 * 60000, k2: 5 * 60000 })).toEqual({ kind: 'block', blockKey: 'k2' });
  });
  it('a known block (inside the workout) skips matching', () => {
    const p = plan([{ id: 'k1', target: { kind: 'keys' }, minutes: 5 }]);
    expect(matchTake(p, fact({ module: 'workout', block: 'k1' }))).toEqual({ kind: 'block', blockKey: 'k1' });
  });
});
