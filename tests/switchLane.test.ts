// 0.179 spec gap 6 (SPEC-SCALE-SWITCHING §8.2, §8.3): a switch drill shows which scale each segment is in. The scale lane
// (`Drill.lane`) puts one chip per segment on the bar it starts in, the cycle seam's chip carries its enharmonic for that
// bar, and the lane is drawn in the chart row above the staff. Sweep: every SW kind × option × 12 keys × hands.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { genSwitch } from '../src/engine/drills/generate';
import { sliceDrill } from '../src/engine/drills/slice';
import { drillPiece } from '../src/engine/notation/drillPiece';
import { layoutPiece } from '../src/engine/piece/layout';
import type { DrillSpec, FamilyId } from '../src/engine/drills/types';

const FAM = 'k-switch' as FamilyId;
const KINDS: { kind: string; ops: number[]; perBeat?: 2 | 4 }[] = [
  { kind: 'sw-pair', ops: [0, 1, 2, 3] },
  { kind: 'sw-updown', ops: [0] },
  { kind: 'sw-cycle', ops: [0, 1, 2, 3] },
  { kind: 'sw-par', ops: [0, 1, 2] },
  { kind: 'sw-cycle', ops: [0, 1], perBeat: 4 },
];
const letter = (s: string) => s.replace(/\(=.*?\)/, '').replace(/·.*$/, '');

describe('the scale lane on every switch drill', () => {
  it('sweep: one chip per segment, on its first bar, naming the segment; nothing written into the harmony chart', () => {
    let n = 0;
    for (const k of KINDS)
      for (const option of k.ops)
        for (let key = 0; key < 12; key++)
          for (const hands of ['R', 'L', 'RL'] as DrillSpec['hands'][]) {
            const d = genSwitch({ family: FAM, kind: k.kind, key, option, hands, ...(k.perBeat ? { perBeat: k.perBeat } : {}) });
            const lane = d.lane!;
            expect(lane, `${k.kind} ${option} ${key}`).toBeDefined();
            expect(d.chart).toBeUndefined();
            expect(lane.length).toBe(Math.ceil(d.beats / 4 - 1e-6));
            expect(lane[0]).not.toBe('');
            for (const sw of d.switches!) {
              const chip = lane[sw.bar];
              expect(chip, `${k.kind} ${option} key ${key} switch ${sw.j}`).not.toBe('');
              // the chip names the scale the segment is in (letters; SW5 adds the mode)
              expect(sw.to.name.en.startsWith(letter(chip))).toBe(true);
              if (k.kind === 'sw-par') expect(chip).toContain('·');
              n++;
            }
            // one chip per segment, no more
            expect(lane.filter(Boolean).length).toBe(d.switches!.length + 1);
          }
    expect(n).toBeGreaterThan(1000);
  });

  it('the cycle seam carries its enharmonic for one bar (B = C♭ round the 4ths, G♭ = F♯ round the 5ths)', () => {
    const fourths = genSwitch({ family: FAM, kind: 'sw-cycle', key: 0, option: 0, hands: 'R' });
    const seam4 = fourths.switches!.find((s) => s.seam)!;
    expect(fourths.lane![seam4.bar]).toBe('B(=C♭)');
    const fifths = genSwitch({ family: FAM, kind: 'sw-cycle', key: 0, option: 1, hands: 'R' });
    const seam5 = fifths.switches!.find((s) => s.seam)!;
    expect(fifths.lane![seam5.bar]).toBe('G♭(=F♯)');
    expect(fourths.lane!.filter((c) => c.includes('(=')).length).toBe(1);
  });

  it('a loop inside a segment opens with that segment’s chip', () => {
    const d = genSwitch({ family: FAM, kind: 'sw-pair', key: 0, option: 0, hands: 'R' });
    const loop = sliceDrill(d, 1, 2);
    expect(loop.lane?.[0]).toBe(d.lane![0]);
  });

  it('the staff draws the lane in its chord row (staff part 4: the shared staff, drillPiece; the row is reserved)', () => {
    expect(readFileSync('src/engine/notation/drillPiece.ts', 'utf8')).toContain('const row = d.chart?.length ? d.chart : d.lane;');
    expect(readFileSync('src/ui/TakeStaff.tsx', 'utf8')).toContain('chordRow={!!dp.piece.chords?.length}');
  });

  it('no bar is cut (staff part 4: every bar on the shared staff, a pager after the take): every lane chip and note drawn', () => {
    // (the old drill staff cut a line at 8 bars unless the drill was "paged"; ScoreView shows every system)
    for (const k of KINDS)
      for (const option of k.ops)
        for (let key = 0; key < 12; key += 5)
          for (const hands of ['R', 'L', 'RL'] as DrillSpec['hands'][]) {
            const d = genSwitch({ family: FAM, kind: k.kind, key, option, hands, ...(k.perBeat ? { perBeat: k.perBeat } : {}) });
            const { piece, noteOf } = drillPiece(d);
            const label = `${k.kind} ${option} ${key} ${hands}`;
            // (an empty chip holds the scale before it: every named chip is over its bar, to the last bar)
            const changes = d.lane!.map((s, i) => (s ? i : -1)).filter((i) => i >= 0);
            for (const i of changes) expect(piece.chords?.some((c) => c.bar === i), `${label} bar ${i + 1}`).toBe(true);
            const seen = new Set(layoutPiece(piece).flatMap((b) => (['R', 'L'] as const).flatMap((h) => [...b.hands[h], ...(b.hands2?.[h] ?? [])].flatMap((e) => e.refs))));
            expect(noteOf.every((i) => seen.has(i)), label).toBe(true);
          }
  });
});
