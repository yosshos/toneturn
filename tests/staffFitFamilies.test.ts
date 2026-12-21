import { describe, expect, it } from 'vitest';
import { catalog } from '../src/engine/drills/generate';
import { specDrills } from '../src/engine/drills/plan';
import { hasTimeline } from '../src/engine/drills/timeline';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import { heldVoices } from '../src/engine/drills/indepDrills';
import type { Drill, ExpNote } from '../src/engine/drills/types';

// FIXES-FROM-PRACTICE 12 (owner 2026-12-02): the held-notes drill ("hold 1 and 3, fingers 2-4-5 move") drew each held
// head in a column of its own beside a moving head at the same time. Over EVERY drill family (each level's items, first
// key), as the shared staff draws them (staff part 4: engine/notation/drillPiece → the piece layout → ScoreView): no voice
// of a staff draws two heads side by side at one time (a chord is one event, two voices are two).

/** Heads of one voice drawn side by side at one time on the shared staff (bar, hand, voice), for an item. */
function besideOf(d: Drill): string[] {
  const out: string[] = [];
  layoutPiece(drillPiece(d).piece).forEach((b, bi) => {
    for (const h of ['R', 'L'] as const)
      for (const [v, evs] of [[1, b.hands[h]], [2, b.hands2?.[h] ?? []]] as const) {
        const seen = new Set<number>();
        for (const e of evs) {
          if (!e.midis.length) continue;
          const k = Math.round(e.at * 1e4);
          if (seen.has(k)) out.push(`${d.itemId} ${h}${v} bar ${bi + 1}`);
          seen.add(k);
        }
      }
  });
  return out;
}

describe('every drill family on the shared staff: one head column per voice and time', () => {
  const bad: string[] = [];
  let n = 0;
  for (const fam of catalog()) {
    for (const level of fam.levels) {
      for (let k = 0; k < level.specs.length; k++) {
        let d: Drill | undefined;
        try {
          d = specDrills(level, k, 'fifths-up')[0];
        } catch {
          continue;
        }
        if (!d || !d.notes.length || hasTimeline(d) || d.chart) continue;
        n++;
        bad.push(...besideOf(d));
      }
    }
  }
  it(`checked the families' items (${n})`, () => expect(n).toBeGreaterThan(500));
  it('no voice draws two heads side by side at one time', () => {
    if (bad.length) console.log(`BAD ${bad.length} | ${bad.join(' | ')}`);
    expect(bad.slice(0, 20)).toEqual([]);
  });
});

describe('the held-notes drill fits the screen', () => {
  const fam = catalog().find((f) => f.id === 'k-indep')!;
  const held = fam.levels.flatMap((l) => l.specs.map((_, k) => specDrills(l, k, 'fifths-up')[0])).filter((d) => d.notes.some((n) => n.hold));
  it('every held-note item is written in two voices (held notes one voice, the moving line the other)', () => {
    expect(held.length).toBeGreaterThan(8);
    for (const d of held) {
      for (const h of ['R', 'L'] as const) {
        const hs = d.notes.filter((n) => n.hand === h);
        if (!hs.some((n) => n.hold) || hs.every((n) => n.hold)) continue;
        const v = new Set(hs.filter((n) => n.hold).map((n) => n.staffVoice));
        const m = new Set(hs.filter((n) => !n.hold).map((n) => n.staffVoice));
        expect(v.size, d.itemId).toBe(1);
        expect(m.size, d.itemId).toBe(1);
        expect([...v][0], d.itemId).not.toBe([...m][0]);
      }
    }
  });
  it('the higher group stems up (voice 1)', () => {
    const notes: ExpNote[] = [
      { pitch: 60, beat: 0, dur: 4, hand: 'R', hold: true },
      { pitch: 64, beat: 0, dur: 4, hand: 'R', hold: true },
      { pitch: 62, beat: 0, dur: 0.5, hand: 'R' },
      { pitch: 67, beat: 0.5, dur: 0.5, hand: 'R' },
    ];
    const v = heldVoices(notes);
    expect(v.filter((n) => n.hold).every((n) => n.staffVoice === 2)).toBe(true);
    expect(v.filter((n) => !n.hold).every((n) => n.staffVoice === 1)).toBe(true);
  });
  it('"hold 1 and 3, fingers 2-4-5 move": the held pair one head group, the moving line its own voice, no head beside another', () => {
    const d = held.find((x) => x.spec.kind === 'ind-hold')!;
    expect(besideOf(d)).toEqual([]);
    const lay = layoutPiece(drillPiece(d).piece);
    expect(lay.some((b) => b.hands2?.R?.length || b.hands2?.L?.length)).toBe(true);
});
});
