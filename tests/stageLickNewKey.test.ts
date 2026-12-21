// lick-new-key on the stage take (owner 2026-12-21: rules live in Drills › Improvisation): the learner's closed keys per
// pool lick reach the card from the take's drill (withLickPool → goal.improv.closed → improvChecks' closedKeys), the same
// source Play-along's rule check read (vocab.closedKeys over the learner's items).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LICKS } from '../src/engine/licks';
import { STAGES } from '../src/engine/improv/stageLadder';
import { stageSpecOf, withLickPool } from '../src/engine/improv/stageGen';
import { generate } from '../src/engine/drills/generate';
import { improvChecks } from '../src/engine/drills/analyze';
import type { Drill, PlayedNote } from '../src/engine/drills/types';

const lick = LICKS.find((l) => l.id === 'dom-arp9')!;
const spans = Array.from({ length: 8 }, (_, i) => [{ root: 7, iv: [0, 4, 7, 10], at: i * 8, beats: 4 }, { root: 0, iv: [0, 4, 7, 11], at: i * 8 + 4, beats: 4 }]).flat();
const bpm = 120;
const beatMs = 60000 / bpm;
const played: PlayedNote[] = lick.notes.map(([p, b, d]) => ({ pitch: 60 + p, on: b * beatMs, off: (b + d) * beatMs, vel: 80 }));
const take = (closed?: Record<string, number[]>): Drill =>
  ({ spec: { family: 'k-istage', kind: 'is-stage', key: 0, hands: 'R' }, meter: 4, goal: { improv: { cards: ['lick-new-key'], spans, licks: [lick.id], ...(closed ? { closed } : {}) } } }) as unknown as Drill;
const kept = (d: Drill) => improvChecks(d, bpm, played).find((c) => c.card === 'lick-new-key')?.pass;

describe('lick-new-key on the stage take reads the learner’s closed keys', () => {
  it('a use in a key where the lick is closed does not count; in another key it does', () => {
    expect(kept(take({ [lick.id]: [5] }))).toBe(true);
    expect(kept(take({ [lick.id]: [0] }))).toBe(false);
  });
  it('withLickPool puts the closed keys on the stage drill (stage v6, "A lick in a new key")', () => {
    const i = STAGES.findIndex((s) => s.code === 'v6');
    expect(i).toBeGreaterThanOrEqual(0);
    const d = withLickPool(generate({ ...stageSpecOf(i, false), key: 0 }), [lick.id], { [lick.id]: [0, 7] });
    expect(d.goal.improv?.cards).toContain('lick-new-key');
    expect(d.goal.improv?.closed).toEqual({ [lick.id]: [0, 7] });
  });
  it('Drills feeds them from the learner’s items (vocab.closedKeys)', () => {
    const src = readFileSync(resolve(__dirname, '../src/ui/Drills.tsx'), 'utf8');
    expect(src).toMatch(/withLickPool\(picked, pool, Object\.fromEntries\(pool\.map\(\(id\) => \[id, closedKeys\(items, id\)\]\)\)\)/);
  });
});
