// The classical cadence planner (moved from drills/generate.ts, SPEC-VOICING-ENGINE: one builder per concern): the bass
// line of a cadence, the right hand chord by chord (no parallel 5ths / octaves, the leading tone never doubled, only the
// doublings a step names) or planned over the whole progression (least motion, no leap of a 4th or more, every tendency
// tone resolved by step: CadStep.res). Re-exported by voicing/build.ts. Pure.

import type { CadStep } from '../drills/generate';
import { voiceNear } from './buildClose';

const mod = (n: number, m = 12) => ((n % m) + m) % m;
const pitchIn = (pc: number, lo: number): number => lo + mod(pc - lo, 12);

/** Parallel 5ths / octaves (or unisons) between any two voices of two successive sonorities (same voice count, by position). */
export function parallelsBetween(a: number[], b: number[]): number {
  let n = 0;
  for (let x = 0; x < a.length; x++)
    for (let y = x + 1; y < a.length; y++) {
      if (a[x] === b[x] || a[y] === b[y]) continue;
      const i1 = mod(a[y] - a[x], 12);
      const i2 = mod(b[y] - b[x], 12);
      if (i1 === i2 && (i1 === 0 || i1 === 7)) n++;
    }
  return n;
}
/**
 * The RH chord of a cadence step (PIANO_AUDIT C2): three notes inside [lo, hi] within an octave, from the chord's pitch
 * classes (one may be doubled when the bass has the missing one: V7–vi doubles the 3rd), as close to the last chord
 * as possible and never in parallel 5ths / octaves with the bass or between the voices. Before this, the nearest
 * close position moved I–IV–V in parallel with the bass (F A C → G B D over F → G).
 */
function cadenceVoicing(pcs: number[], bass: number, prev: number[], prevBass: number, lo: number, hi: number, lead: number, dbl?: number[]): number[] {
  const want = new Set(pcs.map((p) => mod(p, 12)));
  const keys: number[] = [];
  for (let p = lo; p <= hi; p++) if (want.has(mod(p, 12))) keys.push(p);
  let best: number[] = prev;
  let bestCost = Infinity;
  for (let i = 0; i < keys.length; i++)
    for (let j = i + 1; j < keys.length; j++)
      for (let k = j + 1; k < keys.length; k++) {
        const v = [keys[i], keys[j], keys[k]];
        if (v[2] - v[0] > 12) continue;
        const have = new Set([...v, bass].map((p) => mod(p, 12)));
        if ([...want].some((p) => !have.has(p))) continue;
        const distinct = new Set(v.map((p) => mod(p, 12))).size;
        const move = v.reduce((a, p, q) => a + Math.abs(p - prev[q]), 0);
        const par = parallelsBetween([prevBass, ...prev], [bass, ...v]);
        // A doubled leading tone (the key's 7th degree) is avoided; a doubled note is a little worse than three.
        const lt = v.filter((p) => mod(p, 12) === mod(lead, 12)).length > 1 ? 1 : 0;
        // canon wave 3: a chord that names its doublings doubles only those (the RH with the bass)
        const all4 = [...v, bass].map((p) => mod(p, 12));
        const bad = dbl ? all4.filter((p, i) => all4.indexOf(p) !== i && !dbl.some((d) => mod(d, 12) === p)).length : 0;
        const cost = move + par * 100 + lt * 50 + (distinct < 3 ? 3 : 0) + bad * 200;
        if (cost < bestCost) {
          bestCost = cost;
          best = v;
        }
      }
  return best;
}
/**
 * The bass line of a planned cadence: the first note from C2 up, each next one the nearest note of its pitch class (a step
 * stays a step: ♭6 → 5 a half step down, the rule of the octave a scale up and down), kept within an octave above the
 * first note and a 5th below it.
 */
export function cadenceBass(prog: CadStep[], key: number): number[] {
  const out: number[] = [];
  for (const c of prog) {
    if (!out.length) {
      out.push(pitchIn(c.bass + key, 36));
      continue;
    }
    const p = out[out.length - 1];
    const up = p + mod(c.bass + key - p, 12);
    const near = up - p <= 6 ? up : up - 12;
    // inside an octave above the first note (and a 5th below it): the line does not drift up phrase after phrase
    out.push(near > out[0] + 12 ? near - 12 : near < out[0] - 7 ? near + 12 : near);
  }
  return out;
}
/**
 * The right hand of a whole cadence at once (canon wave 3; owner 2026-12-07, minimal motion): every 3-note placement of
 * each chord (inside an octave, the chord's tones with the bass, only the doublings the step names, never the leading
 * tone twice), the path with the least motion, no parallel 5ths / octaves (with the bass or between the voices) and no
 * voice leaping a 4th or more. The first chord puts the `pos` tone on top near C5.
 */
function planCadence(prog: CadStep[], key: number, pos: number): number[][] {
  const line = cadenceBass(prog, key);
  const cands = prog.map((c, i) => {
    const leads = [mod(key + 11, 12), mod(key + (c.lt ?? 11), 12)];
    const want = new Set(c.rh.map((p) => mod(p + key, 12)));
    const bass = line[i];
    const lo = i === 0 ? 55 : Math.max(53, bass + 3);
    const keys: number[] = [];
    for (let p = lo; p <= 81; p++) if (want.has(mod(p, 12))) keys.push(p);
    const out: number[][] = [];
    for (let a = 0; a < keys.length; a++)
      for (let b = a + 1; b < keys.length; b++)
        for (let d = b + 1; d < keys.length; d++) {
          const v = [keys[a], keys[b], keys[d]];
          if (v[2] - v[0] > 12) continue;
          const all = [...v, bass].map((p) => mod(p, 12));
          if ([...want].some((p) => !all.includes(p))) continue;
          if (leads.some((lead) => [...v, bass].filter((p) => mod(p, 12) === lead).length > 1)) continue;
          const dbl = (c.dbl ?? c.rh).map((x) => mod(x + key, 12));
          if (all.some((p, k) => all.indexOf(p) !== k && !dbl.includes(p))) continue;
          if (i === 0 && mod(v[2], 12) !== mod(prog[0].rh[pos] + key, 12)) continue;
          out.push(v);
        }
    return out;
  });
  const step = (i: number, a: number[], b: number[]): number => {
    const par = parallelsBetween([line[i - 1], ...a], [line[i], ...b]);
    // a tendency tone of the chord before goes where it must, by a step (CadStep.res): a miss costs as much as a parallel
    let miss = 0;
    for (const [from, to] of prog[i - 1].res ?? [])
      a.forEach((p, k) => {
        if (mod(p - key, 12) === from && (mod(b[k] - key, 12) !== to || Math.abs(b[k] - p) > 2)) miss++;
      });
    return a.reduce((x, p, k) => {
      const m = Math.abs(p - b[k]);
      return x + m + (m >= 5 ? 300 : 0);
    }, 0) + par * 1000 + miss * 1000;
  };
  let cost = cands[0].map((v) => Math.abs(v[2] - 72));
  const back: number[][] = [];
  for (let i = 1; i < prog.length; i++) {
    const nx = cands[i].map((v) => {
      let best = Infinity;
      let j0 = 0;
      cands[i - 1].forEach((u, j) => {
        const c = cost[j] + step(i, u, v);
        if (c < best) {
          best = c;
          j0 = j;
        }
      });
      return { c: best, j: j0 };
    });
    back.push(nx.map((x) => x.j));
    cost = nx.map((x) => x.c);
  }
  let k = cost.indexOf(Math.min(...cost));
  const out: number[][] = [];
  for (let i = prog.length - 1; i >= 0; i--) {
    out.unshift(cands[i][k]);
    if (i > 0) k = back[i - 1][k];
  }
  return out;
}

/**
 * The voiced cadence (one engine for the cadence drills and the classical left-hand patterns over them): per chord its
 * bass pitch and its right-hand voicing — planned over the whole progression (`planned`: the canon-wave-3 and classical
 * harmony kinds), else chord by chord with the smallest motion.
 */
export function voiceCadenceSteps(prog: CadStep[], key: number, pos: number, planned: boolean): { bass: number[]; rh: number[][] } {
  const plan = planned ? planCadence(prog, key, pos) : null;
  const line = plan ? cadenceBass(prog, key) : null;
  let prev: number[] | null = null;
  let prevBass = 0;
  const bass: number[] = [];
  const rh: number[][] = [];
  prog.forEach((c, i) => {
    const pcs = c.rh.map((p) => p + key);
    const bassP = line ? line[i] : pitchIn(c.bass + key, 41);
    // Later chords may go down to F3 so a step up in the bass can always be met by contrary motion.
    const v = plan ? plan[i] : prev ? cadenceVoicing(pcs, bassP, prev, prevBass, Math.max(53, bassP + 3), 81, key + 11, c.dbl?.map((d) => d + key)) : voiceNear(pcs, null, 57, 81, prog[0].rh[pos] + key, 72);
    prev = v;
    prevBass = bassP;
    bass.push(bassP);
    rh.push(v);
  });
  return { bass, rh };
}
