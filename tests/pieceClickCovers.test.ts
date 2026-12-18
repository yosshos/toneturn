// Owner 2026-12-09 (Behr "In May", piece coach, ♩32–36): "the metronome went silent mid-take", both times in the 3rd bar.
// Cause: a piece marked `flexible` was turned into a drill with click 'fade' (the inner-clock drill's click: two full
// bars, then the 1 only for two bars, then nothing) — unannounced, on a piece take. The owner's rule: every timed take
// has a count-in, a click and a now-cue. The click now covers every beat of every piece take, flexible or strict, with
// a 1- or 2-bar count-in, with or without a pickup. (The flexible judge still follows the player's own tempo.)
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseMusicXml, type Piece } from '../src/engine/piece/score';
import { chunkDrill } from '../src/engine/piece/toDrill';
import { clickPlan } from '../src/engine/drills/timeline';
import type { Drill } from '../src/engine/drills/types';

const lib = (f: string) => parseMusicXml(readFileSync(`src/content/library/${f}.musicxml`, 'utf8'));
const inMay = lib('behr-in-may');

/** Every beat of the take (count-in + written beats) has a sounding click on it. */
function silentBeats(drill: Drill, bpm: number): number[] {
  const plan = clickPlan(drill, bpm);
  const heard = plan.clicks.filter((c) => !c.silent).map((c) => c.t);
  const out: number[] = [];
  const beatS = 60 / bpm;
  // count-in beats then each written beat (the plan's own clock), up to the last written beat
  for (let b = -plan.countIn; b < Math.ceil(drill.beats); b++) {
    const t = plan.at(b);
    // a timeline drill clicks on group starts only (compound meters): a beat counts as covered within half a beat
    if (!heard.some((h) => Math.abs(h - t) <= beatS * 0.51)) out.push(b);
  }
  return out;
}

describe('piece takes: the click covers every beat', () => {
  it('In May bars 1–4 at ♩33 (and at ♩90: the same count-in, owner 2026-12-18) click to the end', () => {
    for (const bpm of [33, 36, 90]) {
      const d = chunkDrill(inMay, 'lib:behr-in-may', 0, 3, bpm);
      expect(clickPlan(d, bpm).countIn / d.meter).toBe(Math.max(1, Math.ceil(4 / d.meter)));
      expect(silentBeats(d, bpm), `♩${bpm}`).toEqual([]);
    }
  });

  it('a piece drill carries no thinning click mode (fade / gap / one / 24), one hand or both', () => {
    for (const o of [{}, { hand: 'R' as const }, { hand: 'L' as const }]) expect(chunkDrill(inMay, 'lib:behr-in-may', 0, inMay.bars.length - 1, 33, o).click ?? 'all').toBe('all');
  });

  it('every library piece, both count-in lengths, pickup or not: the click covers the whole take', () => {
    const files = ['behr-in-may', 'minuet-g-anh114', 'minuet-f-anh113', 'musette-d-anh126', 'mozart-minuet-f-k2', 'aria-warum-516', 'bach-chorale-001'];
    // the last two open with a pickup bar
    expect(lib('bach-chorale-001').bars[0].beats).toBeLessThan(lib('bach-chorale-001').bars[1].beats);
    for (const f of files) {
      const p: Piece = lib(f);
      const last = Math.min(p.bars.length - 1, 7);
      for (const bpm of [40, 90]) {
        const d = chunkDrill(p, f, 0, last, bpm);
        expect(silentBeats(d, bpm), `${f} ♩${bpm}`).toEqual([]);
      }
    }
  });
});
