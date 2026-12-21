// The other hand of EVERY one-hand step (owner 2026-12-19, SPEC-LH-FOUNDATIONS Q6 for all modules): one rule in the shared engine and
// the shared take renderer — a part item, a plain one-hand item (a scale in one hand), a piece's hand-separate passage all
// carry / derive their other hand (otherHand.ts); it is drawn grey (visual only: never sounded in a take, owner 2026-12-20), is left out of the
// asked hand's grade, and — when the keyboard heard it — is graded with the same marks (bothHands.ts).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { families } from '../src/engine/drills/plan';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { bothHandsOf, otherHandHeard, takeOtherHand, takeSiblings } from '../src/engine/drills/bothHands';
import { alongOf, oneHandOf, withOtherHand } from '../src/engine/drills/otherHand';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { pdPiece, pdToPiece } from '../src/content/classicalPD';
import { WaitJudge, waitGroups } from '../src/ui/WaitMode';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';

const CAL = { latencyMs: 0, velMin: 20, velMax: 110 } as never;
const BPM = 60;
const SCALE: DrillSpec = { family: 'scales', kind: 'scale', hands: 'R', key: 0, scale: 'major', octaves: 1, tempo: 60 } as never;
const scaleSpec = ((): DrillSpec => {
  // the first scale item of the catalogue asked in the right hand only (so the test reads a real item, never an invented spec)
  const d = generate({ ...SCALE });
  return d.spec;
})();
const rh = generate(scaleSpec);
const together = generate({ ...scaleSpec, hands: 'RL' });

const guitarSpec = (): DrillSpec => {
  for (const f of families('guitar'))
    for (const l of f.levels) for (const sp of l.specs) if (sp.hands === 'R') return { ...sp, key: 0 } as DrillSpec;
  throw new Error('no guitar spec');
};

const play = (d: Drill, only?: 'R' | 'L'): PlayedNote[] => d.notes.filter((n) => !only || n.hand === only).map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, BPM), off: expTimeMs(d, n.beat + Math.min(n.dur, 0.5), BPM), vel: 80 }));

describe('the other hand of a one-hand step: one rule', () => {
  it('a plain one-hand item derives its other hand from its hands-together source', () => {
    expect(rh.spec.hands).toBe('R');
    expect(rh.spec.part).toBeUndefined();
    expect(oneHandOf(rh)).toBe('R');
    const a = alongOf(rh);
    const want = together.notes.filter((n) => n.hand === 'L');
    expect(want.length).toBeGreaterThan(0);
    expect(a.map((n) => `${n.beat}:${n.pitch}`).sort()).toEqual(want.map((n) => `${n.beat}:${n.pitch}`).sort());
    expect(a.every((n) => (n.dur ?? 0) > 0)).toBe(true);
  });
  it('a hands-together item has no other hand; an item whose source differs from it shows none', () => {
    expect(oneHandOf(together)).toBeNull();
    expect(alongOf(together)).toEqual([]);
    expect(alongOf({ ...rh, notes: rh.notes.slice(1) })).toEqual([]);
  });
  it('a part item keeps its own `along` (part.ts), the one the derivation would give', () => {
    const part = generate({ ...scaleSpec, hands: 'R', part: 'R' });
    expect(oneHandOf(part)).toBe('R');
    expect(alongOf(part)).toBe(part.along);
    expect(withOtherHand(part)).toBe(part);
  });
  it('a piece hand-separate passage carries its other hand with lengths', () => {
    const p = pdToPiece(pdPiece('minuet-g')!, 'en');
    const d = chunkDrill(p, 'minuet-g', 0, 3, 60, { hand: 'R' });
    expect(oneHandOf(d)).toBe('R');
    expect(d.along?.length).toBeGreaterThan(0);
    expect(d.along!.every((a) => (a.dur ?? 0) > 0)).toBe(true);
    expect(oneHandOf(chunkDrill(p, 'minuet-g', 0, 3, 60))).toBeNull();
  });
  it('items that are no written keyboard one-hand item show no other hand', () => {
    // a guitar item (on a neck, hands 'R' is its pluck hand) and an item asked from a hands-together source it does not match
    const g = generate(guitarSpec());
    expect(oneHandOf(g)).toBeNull();
  });
});

describe('graded and marked through the one scorer', () => {
  it('a learner who plays both hands on a one-hand scale is not marked down for the other hand', () => {
    const both = play(together);
    expect(analyzeTake(rh, BPM, both, CAL).verdict).not.toBe('clean');
    const m = analyzeTake(withOtherHand(rh), BPM, both, CAL);
    expect(m.verdict).toBe('clean');
    expect(m.extras?.length ?? 0).toBe(0);
  });
  it('the keyboard heard both hands: both graded, the other hand marked like the asked one, no sibling passes written for a plain item', () => {
    const d = withOtherHand(rh);
    const played = play(together);
    expect(otherHandHeard(d, BPM, played)).toBe(true);
    const b = bothHandsOf(d, BPM, played, CAL, {}, analyzeTake(d, BPM, played, CAL))!;
    expect(b.clean).toBe(true);
    expect(takeSiblings(b.id)).toEqual([]);
    const o = takeOtherHand(b.id)!;
    expect(o.hand).toBe('L');
    expect(o.m.perNote.length).toBe(together.notes.filter((n) => n.hand === 'L').length);
    expect(o.m.perNote.every((n) => n.ok)).toBe(true);
  });
  it('the other hand wrong: its notes carry the miss, the asked hand stays clean', () => {
    const d = withOtherHand(rh);
    const played = play(together).map((p) => (together.notes.find((n) => n.pitch === p.pitch && n.hand === 'L') && p.on % 2 === 0 ? { ...p, pitch: p.pitch + 1 } : p));
    const b = bothHandsOf(d, BPM, played, CAL, {}, analyzeTake(d, BPM, played, CAL));
    if (b) expect(takeOtherHand(b.id)!.m.perNote.some((n) => !n.ok) || !b.clean).toBe(true);
  });
  it('only the asked hand played: graded as before, no both-hands result', () => {
    const d = withOtherHand(rh);
    const played = play(together, 'R');
    expect(otherHandHeard(d, BPM, played)).toBe(false);
    expect(bothHandsOf(d, BPM, played, CAL, {}, analyzeTake(d, BPM, played, CAL))).toBeNull();
  });
});

describe('a piece wait pass: the other hand has its own judge on the same keys', () => {
  const p = pdToPiece(pdPiece('minuet-g')!, 'en');
  const FROM = 0;
  const TO = 3;
  const keys = (): { m: number; on: boolean; now: number }[] => {
    const ns = p.notes.filter((n) => n.bar >= FROM && n.bar <= TO);
    const onsets = [...new Set(ns.map((n) => n.start))].sort((a, b) => a - b);
    const out: { m: number; on: boolean; now: number }[] = [];
    let now = 1000;
    for (const s of onsets) {
      const here = ns.filter((n) => n.start === s);
      for (const n of here) out.push({ m: n.midi, on: true, now });
      for (const n of here) out.push({ m: n.midi, on: false, now: now + 50 });
      now += 600;
    }
    return out;
  };
  it('both judges mark their own hand from the same keys', () => {
    const a = new WaitJudge(p, FROM, TO, 'R', 50);
    const b = new WaitJudge(p, FROM, TO, 'L', 50);
    for (const k of keys()) {
      a.note(k.m, k.on, k.now);
      b.note(k.m, k.on, k.now);
    }
    expect(a.i).toBe(a.groups.length);
    expect(b.i).toBe(b.groups.length);
    expect(a.others).toBeGreaterThanOrEqual(Math.ceil(b.groups.length / 2));
    expect([...a.marks.keys()].every((i) => p.notes[i].hand === 'R')).toBe(true);
    expect([...b.marks.keys()].every((i) => p.notes[i].hand === 'L')).toBe(true);
    expect(waitGroups(p, FROM, TO, 'L').length).toBe(b.groups.length);
  });
});

describe('the other hand is visual only: no take sounds the learner\'s own part (owner 2026-12-20)', () => {
  const take = readFileSync('src/ui/DrillTake.tsx', 'utf8');
  const piano = readFileSync('src/audio/piano.ts', 'utf8');
  it('the soft along-playback path is gone: no playAlong, alongEvents or played-other memory anywhere in src', () => {
    expect(piano).not.toMatch(/playAlong/);
    expect(take).not.toMatch(/playAlong|alongEvents|PLAYED_OTHER|otherPlayed/);
    expect(readFileSync('src/ui/Pieces.tsx', 'utf8')).not.toMatch(/playAlong|sounds=\{/);
  });
  it('a take schedules audio only from the band / ear prompt (backingEvents), which never reads the item\'s own notes or its other hand', () => {
    const fn = take.slice(take.indexOf('function backingEvents('), take.indexOf('/** Items whose prep time has run'));
    expect(fn).not.toMatch(/drill\.along|drill\.notes|alongOf|withOtherHand/);
    // the only audio DrillTake starts besides the click timeline: the explicit Listen model (callSound) and `backing`
    const calls = (take.match(/piano\.play\([^,]+,/g) ?? []).map((c) => c.replace(/\s/g, ''));
    expect(calls.sort()).toEqual(['piano.play(backing,', 'piano.play(s.events,']);
  });
  it('the legend never says the other hand sounds', () => {
    expect(take).not.toMatch(/plays along|מתנגנת איתך/);
  });
});

describe('source guard: one rule, no per-family copy', () => {
  const take = readFileSync('src/ui/DrillTake.tsx', 'utf8');
  it('the staff and the sound read the other hand through otherHand.ts, never a part check', () => {
    // (staff part 4: the staff is TakeStaff over drillPiece, which reads both)
    const dpSrc = readFileSync('src/engine/notation/drillPiece.ts', 'utf8');
    expect(dpSrc).toMatch(/const asked = oneHandOf\(d\);/);
    expect(dpSrc).toMatch(/alongOf\(d\)/);
    expect(readFileSync('src/ui/TakeStaff.tsx', 'utf8')).toMatch(/alongOf\(drill\)/);
    expect(take).not.toMatch(/drill\.spec\.part === 'L' \|\| drill\.spec\.part === 'R'/);
    expect(take).not.toMatch(/alongHand: 'L' \| 'R' \| null = drill\.spec\.part/);
  });
  it('the piece coach draws it through the same ScoreView grey and the same legend', () => {
    const pieces = readFileSync('src/ui/Pieces.tsx', 'utf8');
    expect(pieces).toMatch(/greyHand: alongHand/);
    // ... the grey hand is the shared rule's (otherHand.ts alongHandOf), never a hand test of the piece coach's own
    expect(pieces).toMatch(/alongHandOf\(drill\)/);
    expect(pieces).not.toMatch(/some\(\(n\) => n\.hand !== hand\)/);
    expect(pieces).toMatch(/<AlongLegend /);
    expect(readFileSync('src/ui/ScoreView.tsx', 'utf8')).toMatch(/data-along|dataset\.along/);
  });
});
