// SPEC-PIECE-TOUCH v0.2 §7, §9 T10: the staccato short-gap floor in SHADOW — both verdicts logged per take, the live
// verdict (held ≤ 0.6 of the gap on ≥ 80 % of the dots, ≥ 2 dots: frozen) unchanged until the owner switches it.
import { describe, expect, it } from 'vitest';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import type { Drill, ExpNote, PlayedNote } from '../src/engine/drills/types';
import { touchShadow } from '../src/engine/piece/touchLayer';
import { STAC_FLOOR_GAP_MS, STAC_FLOOR_SILENCE_MS } from '../src/engine/drills/touch';

const CAL = { latencyMs: 0, velMin: 20, velMax: 110 };
const BPM = 140; // sixteenths: a gap of about 107 ms
const notes: ExpNote[] = Array.from({ length: 16 }, (_, i) => ({ pitch: 60 + (i % 5), beat: i * 0.25, dur: 0.25, hand: 'R', stac: true }));
const d = { spec: { family: 'custom', kind: 'piece:stac', key: 0, hands: 'R' }, itemId: 'piece:stac', title: { en: 'S', he: 'S' }, notes, beats: 4, meter: 4, keySig: 'C', goal: { evenness: false, marks: true }, startBpm: BPM } as unknown as Drill;
const play = (holdMs: number): PlayedNote[] => notes.map((n) => {
  const on = expTimeMs(d, n.beat, BPM);
  return { pitch: n.pitch, on, off: on + holdMs, vel: 70 };
});

describe('T10 the staccato short-gap floor, in shadow', () => {
  it('the floor is 250 ms / 35 ms', () => {
    expect([STAC_FLOOR_GAP_MS, STAC_FLOOR_SILENCE_MS]).toEqual([250, 35]);
  });
  it('a detached run held 70 ms: the live rule fails it, the floor passes it — both logged, the live verdict stands', () => {
    const m = analyzeTake(d, BPM, play(70), CAL);
    const sf = m.touch!.stacFloor!;
    expect(sf.n).toBe(15); // the last dot has no next onset
    expect(sf.live).toBe(0);
    expect(sf.floor).toBe(15);
    expect(m.touch!.lines.find((l) => l.id === 'stac')!.ok).toBe(false);
    expect(touchShadow(m.touch, null)).toEqual({ stac: [15, 0, 15] });
  });
  it('held 90 ms (17 ms of silence): neither rule passes it', () => {
    const sf = analyzeTake(d, BPM, play(90), CAL).touch!.stacFloor!;
    expect([sf.live, sf.floor]).toEqual([0, 0]);
  });
  it('held 40 ms: both pass, the live line passes', () => {
    const m = analyzeTake(d, BPM, play(40), CAL);
    expect(m.touch!.stacFloor).toEqual({ n: 15, live: 15, floor: 15 });
    expect(m.touch!.lines.find((l) => l.id === 'stac')!.ok).toBe(true);
  });
});
