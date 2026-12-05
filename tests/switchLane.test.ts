// 0.179 spec gap 6 (SPEC-SCALE-SWITCHING §8.2, §8.3): a switch drill shows which scale each segment is in. The scale lane
// (`Drill.lane`) puts one chip per segment on the bar it starts in, the cycle seam's chip carries its enharmonic for that
// bar, and the lane is drawn in the chart row above the staff. Sweep: every SW kind × option × 12 keys × hands.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { genSwitch } from '../src/engine/drills/generate';
import { sliceDrill } from '../src/engine/drills/slice';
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

  it('the staff draws the lane in its chart row (one phone screen: the chart row height is reserved)', () => {
    const take = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    expect(take).toContain('const rowChart = drill.chart?.length ? drill.chart : paged || tl ? drill.lane : drill.lane?.slice(0, 8);');
    expect(take).toContain('drill.chart || drill.lane ? FIT_CHORDS_PX');
  });

  it('the lane keeps the 8-bar cut (review fix): it never widens the shown bars or notes; over 8 bars the drill is paged', () => {
    const take = readFileSync('src/ui/DrillTake.tsx', 'utf8');
    expect(take).toContain('const shownBars = drill.chart || paged || tl ? bars : bars.slice(0, 8);');
    expect(take).toContain('firstOfChord(ns).filter((n) => drill.chart || paged || bq(n) < meter * 8)');
    expect(take).not.toMatch(/shownBars = [^;]*drill\.lane|filter\(\(n\) => [^;]*drill\.lane/);
    // sweep: every switch drill longer than 8 bars is paged, so the cut never hides its notes (layout: e2e/switchLaneFit.spec.ts, 320x720)
    for (const k of KINDS)
      for (const option of k.ops)
        for (let key = 0; key < 12; key++)
          for (const hands of ['R', 'L', 'RL'] as DrillSpec['hands'][]) {
            const d = genSwitch({ family: FAM, kind: k.kind, key, option, hands, ...(k.perBeat ? { perBeat: k.perBeat } : {}) });
            if (d.beats > 32) expect(d.paged, `${k.kind} ${option} ${key} ${hands}`).toBe(true);
          }
  });
});
