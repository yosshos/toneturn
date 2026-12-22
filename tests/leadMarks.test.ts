// How a balance drill is written (coordinator 2026-12-22): never an accent on every leading note. One hand over the other: a
// dynamic for each staff (mf over p; mp under a hairpin), the hairpin on the leading staff only. A melody inside a hand's
// chords: no mark on the notes, one direction at the start. The drill's own notes, which the graders read, are unchanged.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { generate } from '../src/engine/drills/generate';
import { leadMarks, topDirection } from '../src/engine/drills/leadMarks';
import { velBars, velBarsShown } from '../src/engine/drills/velBars';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { piecePerfKinds } from '../src/engine/perfMarks';
import type { Drill, DrillSpec } from '../src/engine/drills/types';

const all = families('piano').flatMap((f) => f.levels.flatMap((l) => l.specs.map((sp) => ({ id: l.id, d: generate({ ...sp, key: 0 } as DrillSpec) }))));
const voicing = all.filter((x) => x.d.goal.dynamics === 'voicing');
const kindsOf = (d: Drill) => {
  const p = drillPiece(d).piece;
  return piecePerfKinds(p, 0, p.bars.length - 1);
};

describe('a balance drill as the page writes it', () => {
  it('covers every balance step, old and new', () => {
    const ids = new Set(voicing.map((x) => x.id));
    for (const id of ['control-6', 'control-7', 'control-8', 'control-28', 'control-29', 'control-30', 'k-indep-7', 'control-35', 'control-36', 'control-37', 'control-38', 'control-39', 'control-40', 'control-25', 'control-41']) expect(ids.has(id), id).toBe(true);
  });
  it('writes no accent on any of them, and its own notes keep the lead the graders read', () => {
    for (const { id, d } of voicing) {
      expect(kindsOf(d), `${id} ${d.itemId}`).not.toContain('accent');
      expect(d.notes.some((n) => n.accent), d.itemId).toBe(true);
    }
  });
  it('one hand over the other: a dynamic for each staff, the leading one louder; a hairpin on the leading staff only', () => {
    const hands = voicing.filter((x) => !leadMarks(x.d)!.top);
    expect(hands.length).toBeGreaterThan(10);
    for (const { d } of hands) {
      const lead = d.notes.find((n) => n.accent)!.hand;
      const ns = drillPiece(d).piece.notes;
      const at = (h: string) => [...new Set(ns.filter((n) => n.hand === h).map((n) => n.dyn))];
      const swell = d.notes.some((n) => n.hair);
      expect(at(lead), d.itemId).toEqual([swell ? 'mp' : 'mf']);
      expect(at(lead === 'R' ? 'L' : 'R'), d.itemId).toEqual(['p']);
      expect(ns.some((n) => n.hand !== lead && n.hair), d.itemId).toBe(false);
      expect(topDirection(d), d.itemId).toBeNull();
    }
  });
  it('the top note inside a hand: no mark on the notes, one direction', () => {
    const tops = voicing.filter((x) => leadMarks(x.d)!.top);
    expect(new Set(tops.map((x) => x.id))).toEqual(new Set(['control-6', 'control-37', 'control-38', 'control-39', 'control-40']));
    for (const { d } of tops) expect(topDirection(d)!.he, d.itemId).toBe('להבליט את הקול העליון');
  });
  it('real accents stay accents (every 3rd / 4th note)', () => {
    const acc = all.filter((x) => x.d.goal.dynamics === 'accent3' || x.d.goal.dynamics === 'accent4');
    expect(acc.length).toBeGreaterThan(0);
    for (const { d } of acc) {
      expect(leadMarks(d)).toBeNull();
      expect(kindsOf(d), d.itemId).toContain('accent');
    }
  });
  it('the loudness row shows the written level of each hand, no accent caps', () => {
    const d = voicing.find((x) => x.id === 'control-28')!.d;
    expect(velBarsShown(d)).toBe(true);
    const bars = velBars(d, null);
    expect(bars.some((b) => b.accent)).toBe(false);
    expect(new Set(bars.map((b) => b.target)).size).toBeGreaterThan(1);
  });
});
