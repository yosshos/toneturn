// ZOOMOUT-B (2026-12-01, measurement trust; HOLISTIC-2 §9.6 "latency injection 0/8/15/25 ms"): a residual latency error
// (a calibration a little off, a phone whose delay drifted) shifts EVERY onset of a take by the same few ms. The grade of
// a take must not depend on that shift where the app does not judge absolute placement, and where it does (rushing /
// dragging, the pocket, a drum limb's mean), the band in which it stays stable is stated here. With the calibration
// skipped (`uncal`), no absolute placement is judged, so the grade is stable at every shift.
import { describe, expect, it } from 'vitest';
import { catalog } from '../src/engine/drills/generate';
import { guitarCatalog } from '../src/engine/drills/guitar';
import { drumFamilies } from '../src/engine/drills/drums';
import { levelDrills } from '../src/engine/drills/plan';
import { analyzeTake, expTimeMs, setGradeTier } from '../src/engine/drills/analyze';
import { analyzeGuitarTake } from '../src/engine/drills/guitarAnalyze';
import { analyzeDrumTake, DRUM_TIERS, type DrumTakeHit } from '../src/engine/drills/drumAnalyze';
import type { Drill, DrillCalibration, PlayedNote, TakeMetrics } from '../src/engine/drills/types';

const SHIFTS = [0, 8, 15, 25] as const;
const CAL: DrillCalibration = { latencyMs: 0, velMin: 20, velMax: 110 };

function noise(seed: number): () => number {
  let s = seed >>> 0;
  const u = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) + 0.5) / 4294967296;
  return () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
}

/** A steady human take (jitter `sd` ms, the same seed at every shift) with every onset moved by `shift` ms. */
function take(d: Drill, bpm: number, sd: number, shift: number, seed = 3): PlayedNote[] {
  const g = noise(seed);
  return d.notes.map((n) => {
    const on = expTimeMs(d, n.beat, bpm) + g() * sd + shift;
    const len = (n.dur * 60000) / bpm;
    return { pitch: n.pitch, on, off: on + len * 0.9, vel: n.accent ? 100 : 76 };
  });
}

const bpmOf = (d: Drill, lv: { tempo?: [number, number] }) => lv.tempo?.[0] ?? d.startBpm ?? 80;

interface Row {
  id: string;
  shift: number;
  m: TakeMetrics;
}

/** The first drill of the first `n` levels of each family (timed, notated, not improvised). */
function sample<L extends { tempo?: [number, number] }>(fams: { id: string; levels: L[] }[], ids: string[], n: number): { d: Drill; bpm: number }[] {
  const out: { d: Drill; bpm: number }[] = [];
  for (const f of fams.filter((x) => ids.includes(x.id)))
    for (const lv of f.levels.slice(0, n)) {
      const d = levelDrills(lv as never, 'fifths-up')[0];
      if (!d || d.untimed || !d.notes.length || d.goal.free || d.goal.improv || d.phrase || d.goal.freeComp || d.goal.vl || d.goal.ct) continue;
      out.push({ d, bpm: bpmOf(d, lv) });
    }
  return out;
}

describe('latency injection: grading stability under a residual shift of 0 / 8 / 15 / 25 ms', () => {
  setGradeTier(-1);

  it('piano (MIDI and microphone): the verdict and every relative measure are identical at every shift', () => {
    const items = sample(catalog() as never, ['scales', 'arpeggios', 'chords', 'cadences'], 4);
    expect(items.length).toBeGreaterThan(6);
    const bad: string[] = [];
    for (const mic of [false, true])
      for (const { d, bpm } of items) {
        const rows: Row[] = SHIFTS.map((shift) => ({ id: d.itemId, shift, m: analyzeTake(d, bpm, take(d, bpm, 6, shift), CAL, { mic }) }));
        const base = rows[0].m;
        for (const r of rows.slice(1)) {
          if (r.m.verdict !== base.verdict) bad.push(`${r.id}${mic ? ' mic' : ''} +${r.shift}: ${base.verdict} -> ${r.m.verdict} (${r.m.why.en})`);
          if (base.timingSD !== null && Math.abs((r.m.timingSD ?? 0) - base.timingSD) > 0.5) bad.push(`${r.id} +${r.shift}: SD ${base.timingSD} -> ${r.m.timingSD}`);
          if (base.timingMean !== null && Math.abs((r.m.timingMean ?? 0) - base.timingMean - r.shift) > 0.5) bad.push(`${r.id} +${r.shift}: mean did not move by the shift`);
          if (r.m.accuracy !== base.accuracy) bad.push(`${r.id} +${r.shift}: accuracy ${base.accuracy} -> ${r.m.accuracy}`);
        }
      }
    expect(bad).toEqual([]);
  });

  it('guitar: the verdict is identical at every shift (no absolute placement judged on these items)', () => {
    const items = sample(guitarCatalog() as never, ['g-scales', 'g-arps', 'g-chords'], 3);
    expect(items.length).toBeGreaterThan(2);
    const bad: string[] = [];
    for (const { d, bpm } of items) {
      const base = analyzeGuitarTake(d, bpm, take(d, bpm, 6, 0), CAL);
      for (const s of SHIFTS.slice(1)) {
        const m = analyzeGuitarTake(d, bpm, take(d, bpm, 6, s), CAL);
        if (m.verdict !== base.verdict) bad.push(`${d.itemId} +${s}: ${base.verdict} -> ${m.verdict} (${m.why.en})`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('bass (MIDI): "no consistent rush / drag" is stable to 8 ms, judged from 15 ms (its 15 ms limit); skipped calibration is stable at every shift', () => {
    const items = sample(guitarCatalog() as never, ['b-time', 'b-scale'], 3);
    expect(items.length).toBeGreaterThan(1);
    const bad: string[] = [];
    let judgedAt25 = 0;
    for (const { d, bpm } of items) {
      const base = analyzeGuitarTake(d, bpm, take(d, bpm, 4, 0), CAL);
      if (base.verdict !== 'clean') continue;
      for (const s of SHIFTS.slice(1)) {
        const m = analyzeGuitarTake(d, bpm, take(d, bpm, 4, s), CAL);
        if (s <= 8 && m.verdict !== base.verdict) bad.push(`${d.itemId} +${s}: ${base.verdict} -> ${m.verdict} (${m.why.en})`);
        if (s === 25 && m.verdict !== 'clean') judgedAt25++;
        const u = analyzeGuitarTake(d, bpm, take(d, bpm, 4, s), { ...CAL, uncal: true });
        if (u.verdict !== base.verdict) bad.push(`${d.itemId} uncal +${s}: ${base.verdict} -> ${u.verdict} (${u.why.en})`);
      }
    }
    expect(bad).toEqual([]);
    // the band's other edge: a 25 ms error IS read as dragging on a clean take — why calibration is required
    expect(judgedAt25).toBeGreaterThan(0);
  });

  it('drums: stable within half the tier mean limit; skipped calibration (no mean, wider window) is stable at every shift', () => {
    const items: { d: Drill; bpm: number }[] = [];
    for (const f of drumFamilies().slice(0, 4)) for (const lv of f.levels.slice(0, 3)) for (const d of levelDrills(lv, 'fifths-up').slice(0, 1)) if (d.notes.length && !d.goal.drum?.impro && !d.goal.drum?.pocket) items.push({ d, bpm: lv.tempo?.[0] ?? 80 });
    expect(items.length).toBeGreaterThan(3);
    const hits = (d: Drill, bpm: number, shift: number): DrumTakeHit[] => {
      const g = noise(5);
      const sd = 0.35 * DRUM_TIERS[d.drum?.tier ?? 1].sd;
      return d.notes.map((n) => ({ voice: n.voice ?? 'snare', on: expTimeMs(d, n.beat, bpm) + g() * sd + shift, vel: n.ghost ? 34 : n.accent ? 116 : 78, open: 0, hat: n.voice === 'hihat' ? 'closed' : null }) as DrumTakeHit);
    };
    const bad: string[] = [];
    for (const { d, bpm } of items) {
      const base = analyzeDrumTake(d, bpm, hits(d, bpm, 0));
      const lim = DRUM_TIERS[d.drum?.tier ?? 1].mean;
      for (const s of SHIFTS.slice(1)) {
        const m = analyzeDrumTake(d, bpm, hits(d, bpm, s));
        if (s <= lim / 2 && m.verdict !== base.verdict) bad.push(`${d.itemId} +${s} (limit ${lim}): ${base.verdict} -> ${m.verdict}`);
        const u = analyzeDrumTake(d, bpm, hits(d, bpm, s), { uncal: true });
        const u0 = analyzeDrumTake(d, bpm, hits(d, bpm, 0), { uncal: true });
        if (u.verdict !== u0.verdict) bad.push(`${d.itemId} uncal +${s}: ${u0.verdict} -> ${u.verdict}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
