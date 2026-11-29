// SPEC-DIAGNOSTIC-FEEDBACK §5.5 "Needed in 1b′": the mic probe. The round 12–14 probes (MIDI) run again on YIN-stream
// takes for every F7 case (single-hand items; HT and chord drills never qualify on the mic). The mic fast path
// (MIC_FAST_LIVE) may go on only with ZERO false fires. A false fire: a fast-path fire on a take of the intended item
// (octave errors, a register shift, a stop partway, timing noise), or a fire naming a sibling whose content is not what
// was played. The quick sweep runs always; DIAG_MIC_PROBE=1 runs the full sweep and writes its report.
//
// The YIN stream is simulated as DrillTake builds it (DrillTake.tsx listenLoop): one note per stable pitch, its onset
// when the pitch was first seen (+ a 40–70 ms settle), repeated equal pitches merged, octave errors (the YIN halving /
// doubling slip) at a rate, small onset jitter.

import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { generate } from '../src/engine/drills/generate';
import { analyzeTake, notesPerBeat } from '../src/engine/drills/analyze';
import { subDrill } from '../src/engine/drills/stages';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import { candidates } from '../src/engine/diagnose/notes';
import { fastPath, MIC_FAST_LIVE, msetOf } from '../src/engine/diagnose/fast';
import { CAL, rng } from './diagGen';

const BPM = 72;
const FULL = !!process.env.DIAG_MIC_PROBE;

type Yin = { oct?: number; jitter?: number; seed?: number; shift?: number; frac?: number };
function yinStream(d: Drill, o: Yin = {}): PlayedNote[] {
  const r = rng(o.seed ?? 7);
  const ms = 60000 / BPM;
  const last = Math.max(...d.notes.map((n) => n.beat));
  const ns = [...d.notes].filter((n) => o.frac === undefined || n.beat <= last * o.frac).sort((a, b) => a.beat - b.beat || b.pitch - a.pitch);
  const out: PlayedNote[] = [];
  let prevBeat = -1;
  for (const n of ns) {
    // monophonic: one pitch per onset (the top one), as the YIN stream hears a single line
    if (Math.abs(n.beat - prevBeat) < 1e-6) continue;
    prevBeat = n.beat;
    let p = n.pitch + (o.shift ?? 0);
    if (o.oct && r() < o.oct) p += r() < 0.5 ? 12 : -12;
    if (out.length && out[out.length - 1].pitch === p) continue; // merged: no gap between equal pitches
    const on = n.beat * ms + 40 + r() * 30 + (o.jitter ? (r() - 0.5) * 2 * o.jitter : 0);
    out.push({ pitch: p, on, off: on + n.dur * ms * 0.9, vel: 64 });
  }
  return out;
}

function intendeds(full: boolean): DrillSpec[] {
  const out: DrillSpec[] = [];
  const keys = full ? [9, 0, 6, 10, 2, 7] : [9, 6];
  for (const key of keys)
    for (const minor of [false, true])
      for (const hands of ['R', 'L'] as const)
        for (const oct of (full ? [1, 2, 3] : [1, 2]) as (1 | 2 | 3)[]) {
          out.push({ family: 'scales', kind: 'scale', key, hands, octaves: oct, ...(minor ? { minor: true, scale: 'harmonic' } : {}) } as DrillSpec);
          out.push({ family: 'arpeggios', kind: 'arp-triad', key, hands, octaves: oct, ...(minor ? { minor: true } : {}) } as DrillSpec);
        }
  for (const key of full ? [9, 0, 6, 10] : [9])
    for (const kind of ['hl-3b', 'hl-ta', 'hl-7a'])
      for (const hands of ['R', 'L'] as const) for (const oct of [undefined, 1, 2] as const) out.push({ family: 'k-sharm', kind, key, hands, option: 0, ...(oct ? { octaves: oct } : {}) } as DrillSpec);
  return out;
}

function sweep(full: boolean) {
  const rep = { takes: 0, fires: 0, correct: 0, falseFires: [] as string[], byKind: {} as Record<string, number>, stops: {} as Record<string, number> };
  const bump = (o: Record<string, number>, k: string) => (o[k] = (o[k] ?? 0) + 1);
  for (const I of intendeds(full)) {
    let Id: Drill;
    try {
      Id = generate(I);
    } catch {
      continue;
    }
    const per = notesPerBeat(Id);
    const sub = subDrill(Id, per);
    const go = (kind: string, take: PlayedNote[], src: Drill | null, prev: DrillSpec | null = null) => {
      if (!take.length) return;
      rep.takes++;
      const m = analyzeTake(sub, BPM, take, CAL, { mic: true });
      const r = fastPath({ drill: Id, m, played: take, per, clickBpm: BPM, cal: CAL, src: 'mic', heard: 0.9, micLive: true, timed: true, site: 'drill', prevSpec: prev, hasState: () => true });
      bump(rep.stops, r.stop);
      if (!r.fire) return;
      rep.fires++;
      bump(rep.byKind, `${kind}:${r.fire.case}:${r.fire.cls}`);
      const ok = src !== null && (r.fire.to === src.itemId || msetOf(subDrill(r.fire.sibDrill, per).notes) === msetOf(subDrill(src, per).notes));
      if (ok) rep.correct++;
      else rep.falseFires.push(`${kind} ${Id.itemId} → ${r.fire.to} [${r.fire.case}/${r.fire.cls}]`);
    };
    for (const c of candidates(I, Id, { prevSpec: null, playedPcs: Id.notes.map((n) => n.pitch) })) {
      if (!c.drill || !c.spec) continue;
      const sd = subDrill(c.drill, per);
      go('sib', yinStream(sd), c.drill);
      for (const seed of full ? [1, 2, 3] : [1]) go('sib-oct', yinStream(sd, { oct: 0.08, seed }), c.drill);
      for (const s of [-12, 12]) go('sib-shift', yinStream(sd, { shift: s }), null);
    }
    for (const seed of full ? [1, 2, 3, 4, 5] : [1, 2]) {
      go('int-oct', yinStream(sub, { oct: 0.1, seed }), null);
      go('int-jitter', yinStream(sub, { jitter: 60, seed }), null);
    }
    for (const s of [-24, -12, 12, 24]) go('int-shift', yinStream(sub, { shift: s }), null);
    for (const f of [0.5, 0.6, 0.8]) go('int-partial', yinStream(sub, { frac: f }), null);
    // the previous item (another key / hand / octaves) played perfectly
    const P: DrillSpec[] = [{ ...I, key: (I.key + 7) % 12 }, { ...I, hands: I.hands === 'R' ? 'L' : 'R' }, { ...I, octaves: ((I.octaves ?? 2) === 1 ? 2 : 1) as DrillSpec['octaves'] }];
    for (const p of P) {
      let Pd: Drill;
      try {
        Pd = generate(p);
      } catch {
        continue;
      }
      go('prev', yinStream(subDrill(Pd, per)), Pd, p);
    }
  }
  return rep;
}

describe('diag-mic-probe (§5.5, F7 cases on YIN-stream takes)', () => {
  it('the mic fast path stays off unless the sweep shows zero false fires', { timeout: 3_600_000 }, () => {
    const rep = sweep(FULL);
    if (FULL) writeFileSync(process.env.DIAG_MIC_PROBE_OUT ?? 'diag-mic-probe.json', JSON.stringify({ ...rep, falseFires: rep.falseFires.slice(0, 200), falseN: rep.falseFires.length }, null, 1));
    expect(rep.takes).toBeGreaterThan(100);
    if (rep.falseFires.length > 0) expect(MIC_FAST_LIVE).toBe(false);
  });
});
