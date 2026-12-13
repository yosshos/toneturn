// Owner 2026-12-13 (Applicatio BWV 994, bar 4: "I play what is written and it keeps marking an error"). The bar has
// three right-hand voices; the piece model keeps two, so the third (F♯ half, D quarter) joins voice 2 and overlaps
// its notes (A dotted quarter, G tied dotted quarter). The staff cut each held note at the next onset of its voice:
// F♯4 and G4 were drawn as eighths. Played as drawn, the take lost "long notes cut short (2)" and was never clean.
import { readFileSync } from 'fs';
import { describe, expect, it } from 'vitest';
import { parseMusicXml } from '../src/engine/piece/score';
import { layoutPiece } from '../src/engine/piece/layout';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import type { PlayedNote } from '../src/engine/drills/types';

const p = parseMusicXml(readFileSync('src/content/library/bach-applicatio-994.musicxml', 'utf-8'));
const BAR = 3; // bar 4

/** How long a pitch sounds on the drawn staff from `at`: the event it starts in, and every event tied on from it. */
function drawnLength(evs: ReturnType<typeof layoutPiece>[number]['hands']['R'], midi: number, at: number): number {
  let k = evs.findIndex((e) => Math.abs(e.at - at) < 1e-6 && e.midis.includes(midi));
  if (k < 0) return 0;
  let len = evs[k].dur;
  while (k + 1 < evs.length && (evs[k].tie || evs[k].tieHeads?.includes(midi)) && evs[k + 1].midis.includes(midi)) len += evs[++k].dur;
  return len;
}

describe('Applicatio bar 4 (a third voice folded into voice 2)', () => {
  it('the score holds what Mutopia writes: F♯4 a half from beat 1, A4 from 1½ to 3, G4 from 3½ to the bar line', () => {
    const b = p.bars[BAR];
    const at = (beat: number, midi: number) => p.notes.find((n) => n.bar === BAR && n.hand === 'R' && n.midi === midi && Math.abs(n.start - b.start - beat) < 1e-6);
    expect(at(0, 66)?.dur).toBe(2);
    expect(at(0.5, 69)?.dur).toBe(1.5);
    expect(at(2.5, 67)?.dur).toBe(1.5);
    expect(at(3, 62)?.dur).toBe(1);
  });
  it('the staff draws each held note for its whole length (tied on), not cut to an eighth', () => {
    const lay = layoutPiece(p)[BAR];
    const v2 = lay.hands2!.R!;
    expect(drawnLength(v2, 66, 0)).toBe(2);
    expect(drawnLength(v2, 69, 0.5)).toBe(1.5);
    expect(drawnLength(v2, 67, 2.5)).toBe(1.5);
    // each voice still fills the bar
    for (const evs of [lay.hands.R, v2, lay.hands.L]) expect(evs.reduce((s, e) => s + e.dur, 0)).toBe(4);
    // the held head goes on in the next chord as a tie, not a new attack (only new notes carry refs)
    const e05 = v2.find((e) => Math.abs(e.at - 0.5) < 1e-6)!;
    expect(e05.heldIn).toEqual([66]);
    expect(e05.refs.map((r) => p.notes[r].midi)).toEqual([69]);
  });
  it('played as written, bar 4 is clean (the grader was right; the drawing was not)', () => {
    const d = chunkDrill(p, 'x', BAR, BAR, 85);
    const bpm = 60;
    const take = (len: (n: (typeof d.notes)[number]) => number): PlayedNote[] => d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat + len(n), bpm) - 20, vel: 70 }));
    expect(analyzeTake(d, bpm, take((n) => n.dur)).verdict).toBe('clean');
    // as the old staff drew it: F♯4 and G4 released after an eighth
    const asDrawn = take((n) => ((n.pitch === 66 && n.beat === 0) || (n.pitch === 67 && n.beat === 2.5) ? 0.5 : n.dur));
    const m = analyzeTake(d, bpm, asDrawn);
    expect(m.verdict).not.toBe('clean');
    expect(m.accuracy).toBe(1);
  });
});
