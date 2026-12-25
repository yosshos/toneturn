// B2 / B3 sweep (docs/REVIEW-IMPROV-LADDER-2026-12-13.md §3, owner: new measures in SHADOW until the 2027-01-08 review):
// no shadow measure changes any existing pass outcome. Every stage (both modes where it runs, two keys) is replayed with
// five takes (a good line, a sparse line, wrong chord tones, skipped bars, rushed time) and its verdict, its "why" and its
// factors of severity >= 1 are compared with the baseline recorded on the engine BEFORE the shadow measures existed
// (tests/fixtures/improvShadowBaseline.json). A legitimate rule change (the pass rules are frozen: owner decision only)
// regenerates it: `WRITE_SHADOW_BASELINE=1 npx vitest run tests/improvShadowSweep.test.ts` (last: 2026-12-24, SPEC-FOCUS-NOTES
// v1.1: the 39 takes that v1.0 made "almost" are clean again, v1.0 failed each only for a telling note
// "not heard" over a progression, which v1.1 no longer asks. The record is again the one from before the key-note rule;
// then the same day, owner: a chord of the key takes the scale of its degree, tests/keyScales.test.ts. The lines here are made from the
// scales, so 20 takes over plain triads and minor-key Vs play other notes; no measure, share or severity changed;
// then natural minor over the tonic minor chord at Levels 0-3: 2 takes, the same verdicts, other notes in the line).
// Re-recorded 2026-12-25 (the four faults of the shared engine, tests/improvEngineFaults.test.ts): the singing line (A5 M1) is a new factor of
// the stages from Level 1 that judge it. Of 810 takes 49 changed, each only by that factor added (47 'sparse' takes, chord tones in quarters:
// 23 clean -> not, 6 clean -> almost, 1 almost -> not, 17 not -> not; and two more not -> not, 6g@7 'good' and 'rush'); no other factor, no verdict of any
// other cause moved.
import { describe, expect, it } from 'vitest';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { STAGES, stageRunsIn } from '../src/engine/improv/stageLadder';
import { genImprovStage } from '../src/engine/improv/stageGen';
import { analyzeTake, expTimeMs } from '../src/engine/drills/analyze';
import { stageFactors, measureStage } from '../src/engine/improv/stageMeasure';
import type { Drill, DrillSpec, PlayedNote } from '../src/engine/drills/types';
import '../src/engine/topics';

const FILE = 'tests/fixtures/improvShadowBaseline.json';
const spec = (i: number, key: number, minor: boolean): DrillSpec => ({ family: 'k-istage', kind: 'is-stage', key, hands: 'RL', option: i, ...(minor ? { minor: true } : {}), ...(STAGES[i].feel === 'swing' ? { swing: true } : {}) });

/** A line in the stage's windows: a chord tone of the chord there on every beat, a scale tone on the offbeat. */
function line(d: Drill, bpm: number, o: { k?: number; swing?: boolean; wrongCt?: boolean; perBeat?: number; skipBars?: number[] } = {}): PlayedNote[] {
  const g = d.goal.stage!;
  const beatMs = 60000 / bpm;
  const meter = d.meter || 4;
  const out: PlayedNote[] = [];
  let prev = 72;
  const pick = (pcs: number[], near: number) => {
    let best = near, dist = 99;
    for (let p = 62; p <= 84; p++) if (pcs.includes(((p % 12) + 12) % 12) && Math.abs(p - near) < dist && p !== near) (best = p), (dist = Math.abs(p - near));
    return best;
  };
  for (const [a, z] of g.windows)
    for (let b = a; b < z - 1e-6; b += 1) {
      if (o.skipBars?.includes(Math.floor(b / meter))) continue;
      const sc = g.scales.find((s) => b >= s.at - 1e-6 && b < s.at + s.beats - 1e-6)!;
      const nonCt = sc.pcs.filter((x) => !sc.cts.includes(x));
      const on = o.wrongCt && nonCt.length ? nonCt : g.targets?.find((t) => Math.abs(t.at - b) < 1e-6)?.pcs ?? sc.cts;
      const p1 = pick(on, prev);
      const p2 = pick(sc.pcs, p1);
      prev = p2;
      const t1 = (b * beatMs) / (o.k ?? 1);
      const t2 = ((b + (o.swing ? 2 / 3 : 0.5)) * beatMs) / (o.k ?? 1);
      out.push({ pitch: p1, on: t1, off: t1 + beatMs * 0.45, vel: 70 });
      if ((o.perBeat ?? 2) >= 2) out.push({ pitch: p2, on: t2, off: t2 + beatMs * 0.3, vel: 64 });
    }
  return out;
}

const VARIANTS: Record<string, (d: Drill, bpm: number) => PlayedNote[]> = {
  good: (d, bpm) => line(d, bpm, { swing: d.goal.stage!.feel === 'swing' }),
  sparse: (d, bpm) => line(d, bpm, { perBeat: 1 }),
  wrong: (d, bpm) => line(d, bpm, { wrongCt: true }),
  skip: (d, bpm) => line(d, bpm, { skipBars: [1, 2] }),
  rush: (d, bpm) => line(d, bpm, { k: 1.07 }),
};

type Rec = { v: string; why: string; f: string[] };
function sweep(): Record<string, Rec> {
  const out: Record<string, Rec> = {};
  STAGES.forEach((st, i) => {
    for (const minor of [false, true]) {
      if (!stageRunsIn(st, minor)) continue;
      for (const key of [0, 7]) {
        const d = genImprovStage(spec(i, key, minor));
        const bpm = d.startBpm;
        // the written part as written: a swung stage's offbeats (the LH's Charleston, anticipations) land swung
        const written = d.notes.map((n) => ({ pitch: n.pitch, on: expTimeMs(d, n.beat, bpm), off: expTimeMs(d, n.beat, bpm) + (n.dur * 0.9 * 60000) / bpm, vel: 60 }));
        for (const [name, mk] of Object.entries(VARIANTS)) {
          const m = analyzeTake(d, bpm, [...written, ...mk(d, bpm)].sort((a, b) => a.on - b.on));
          out[`${st.code}${minor ? 'm' : ''}@${key}|${name}`] = { v: m.verdict, why: m.why.en, f: stageFactors(m.stage!, d.goal.stage!, bpm).filter((x) => x.sev >= 1).map((x) => x.en) };
        }
      }
    }
  });
  return out;
}

describe('B2 / B3: no shadow measure changes an existing pass outcome', () => {
  it('every stage x take replays to the baseline verdict, why line and blocking factors', () => {
    const now = sweep();
    if (process.env.WRITE_SHADOW_BASELINE) {
      writeFileSync(FILE, JSON.stringify(now, null, 1));
      return;
    }
    expect(existsSync(FILE)).toBe(true);
    const base = JSON.parse(readFileSync(FILE, 'utf8')) as Record<string, Rec>;
    const changed: string[] = [];
    // a stage added or re-keyed since the baseline is not in it (only the ones recorded are compared)
    for (const [k, r] of Object.entries(base)) if (now[k] && JSON.stringify(now[k]) !== JSON.stringify(r)) changed.push(`${k}: ${r.v} -> ${now[k].v}; ${r.why} -> ${now[k].why}`);
    expect(changed).toEqual([]);
    expect(Object.keys(base).length).toBeGreaterThan(400);
    expect(Object.keys(base).filter((k) => !now[k]).length, 'recorded takes that no longer replay').toBe(0);
  }, 300_000);
  it('the factors never read a shadow field: scrambling every shadow field leaves them as they were', () => {
    let n = 0;
    STAGES.forEach((st, i) => {
      if (!stageRunsIn(st, false)) return;
      const d = genImprovStage(spec(i, 0, false));
      const g = d.goal.stage!;
      const bpm = d.startBpm;
      for (const mk of Object.values(VARIANTS)) {
        const m = measureStage(g, bpm, mk(d, bpm), d.meter || 4);
        const scrambled = { ...m, npb: 0, eighthShare: 0, gapShadow: 99, thinShadow: 99, shadow: m.shadow.map((s) => ({ ...s, ok: false, value: 0 })) };
        expect(stageFactors(scrambled, g, bpm), `${st.code}`).toEqual(stageFactors(m, g, bpm));
        n++;
      }
    });
    expect(n).toBeGreaterThan(200);
  }, 120_000);
});
