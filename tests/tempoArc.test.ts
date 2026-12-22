// SPEC-TEMPO-ARC v1.1 (owner-approved 2026-12-15, Q1–Q4, shadow first): the one tempo-difficulty function D(b).
// Phase 0 (the arc and its sims S1–S10 against the real functions), Phase 1 (stepCap / missShare are thin calls into the
// arc, byte-identical), the one source of the speed targets (COMBO_NPS) and the tagged factors (tierBounds), and the
// grep guard (no new tempo constant outside tempoArc.ts).
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  ARC,
  arcComboStart,
  arcD,
  arcHeadroom,
  arcMove,
  arcPopCeil,
  arcShare,
  arcShareAt,
  arcSlope,
  arcSlowFloor,
  arcSlowGrade,
  arcSlowGrid,
  arcSwingBand,
  arcTerms,
  arcTrough,
  arcTroughFor,
  densityP80,
  gapOf,
  H_BOUNDS,
  KAPPA_W,
  kappaOf,
  noteArcStart,
  nu0Of,
  takeArcStart,
  type ArcMaterial,
} from '../src/engine/tempo/arc';
import { missShare, stepCap, MISS_MAX } from '../src/engine/tempo/step';
import { ARPEGGIO_FACTOR, OCTAVE_FACTOR, PIANO_DIPLOMA_NPS } from '../src/engine/drills/tierBounds';
import { COMBO_NPS } from '../src/engine/drills/stages';
import { CHAL_NPS_REF } from '../src/engine/challenge';
import { slowGrade } from '../src/engine/levelReq';
import { SWING_BPM, SWING_RATIO } from '../src/engine/drills/expr';
import type { Drill, ExpNote } from '../src/engine/drills/types';

const oldStepCap = (nps: number) => Math.max(0.035, Math.min(0.2, 0.2 * Math.pow(2 / Math.max(nps, 0.1), 1.16)));
const QUARTERS: ArcMaterial = { npb: 1, g: 1 };
const EIGHTHS: ArcMaterial = { npb: 2, g: 0.5 };
const ARP16: ArcMaterial = { npb: 4, kappa: 1 / 0.78, g: 0.25 };
// 16ths + ornaments, independent hands (x_hands 0.8, x_orn 0.5): §3.5's last row
const ORN16: ArcMaterial = { npb: 4.5, kappa: Math.exp(KAPPA_W.hands * 0.8 + KAPPA_W.orn * 0.5), g: 0.25 };

const drill = (notes: Partial<ExpNote>[], o: Partial<Drill> = {}): Drill =>
  ({
    itemId: 't:1',
    title: 't',
    spec: { family: 'scales', kind: 'major', key: 'C', octaves: 1, hands: 'R' },
    notes: notes.map((n) => ({ pitch: 60, beat: 0, dur: 1, hand: 'R', ...n })),
    beats: Math.max(4, ...notes.map((n) => (n.beat ?? 0) + (n.dur ?? 1))),
    meter: 4,
    keySig: 'C',
    goal: { evenness: true, hands: false },
    startBpm: 60,
    ...o,
  }) as unknown as Drill;

describe('Phase 1: stepCap and missShare are thin calls into the arc, byte-identical', () => {
  it('arcShareAt (κ = h = 1, ν₀ = 2, fast branch only) = the old stepCap formula over 0.1–20 nps, to the bit', () => {
    for (let i = 0; i <= 19900; i++) {
      const nps = 0.1 + i * 0.001;
      expect(stepCap(nps)).toBe(oldStepCap(nps));
      expect(arcShareAt(nps)).toBe(oldStepCap(nps));
    }
    for (const nps of [0, 0.05, 1e-9, 25, 100]) expect(stepCap(nps)).toBe(oldStepCap(nps));
  });
  it('missShare = min(5 %, half the old step) on plain material (S6 identity)', () => {
    for (let nps = 0.2; nps < 20; nps += 0.037) expect(missShare(nps)).toBe(Math.min(MISS_MAX, oldStepCap(nps) / 2));
  });
  it('the fast-only share is 1/D_f′ (the arc identity), and the full arc adds the slow term', () => {
    for (const b of [60, 80, 100, 140]) {
      const t = arcTerms(b, EIGHTHS);
      expect(arcShareAt(t.nuE)).toBeCloseTo(Math.min(0.2, 1 / (ARC.alpha * t.Df)), 12);
      expect(arcShare(b, EIGHTHS)).toBeGreaterThanOrEqual(arcShareAt(t.nuE) - 1e-12);
    }
  });
});

describe('Phase 0: the arc (§3)', () => {
  it('S1: the same ♩60, different material (§3.5)', () => {
    const want: [ArcMaterial, number, number, number][] = [
      [QUARTERS, 1.93, 1.93, 3.86],
      [EIGHTHS, 4.31, 0.24, 4.55],
      [ARP16, 12.85, 0.03, 12.88],
      [ORN16, 15.46, 0.03, 15.49],
    ];
    for (const [M, Df, Ds, D] of want) {
      const t = arcTerms(60, M);
      expect(t.Df).toBeCloseTo(Df, 2);
      expect(t.Ds).toBeCloseTo(Ds, 2);
      expect(t.D).toBeCloseTo(D, 2);
    }
    expect(ORN16.kappa).toBeCloseTo(1.34, 2);
    expect(arcD(60, ORN16) - arcD(60, QUARTERS)).toBeCloseTo(11.6, 1);
    // the quarter piece at ♩60 sits on its slow branch, the 16ths on the fast one
    expect(arcSlope(60, QUARTERS)).toBeLessThan(0);
    expect(arcSlope(60, ORN16)).toBeGreaterThan(0);
  });
  it('S2: strictly falling below b*, strictly rising above — 4 materials × h ∈ {0.67, 1, 1.28}, 400 points', () => {
    for (const M of [QUARTERS, EIGHTHS, ARP16, ORN16]) {
      for (const h of [0.67, 1, 1.28]) {
        const L = { h, hs: h };
        const bs = arcTrough(M, L);
        const ys = Array.from({ length: 400 }, (_, i) => Math.log(10) + (i / 399) * (Math.log(400) - Math.log(10)));
        for (let i = 1; i < ys.length; i++) {
          const [b0, b1] = [Math.exp(ys[i - 1]), Math.exp(ys[i])];
          if (b1 <= bs) expect(arcD(b1, M, L)).toBeLessThan(arcD(b0, M, L));
          if (b0 >= bs) expect(arcD(b1, M, L)).toBeGreaterThan(arcD(b0, M, L));
        }
        expect(Math.abs(arcSlope(bs, M, L))).toBeLessThan(1e-9);
      }
    }
  });
  it('the trough (§3.4): quarters ♩75, 8ths ♩38, 16ths ♩19; a stronger learner (h 1.28) ♩81 / ♩40; clamped to ≤ 0.8 × target', () => {
    expect(arcTrough(QUARTERS)).toBeCloseTo(75.4, 1);
    expect(arcTrough(EIGHTHS)).toBeCloseTo(37.7, 1);
    expect(arcTrough({ npb: 4, g: 0.25 })).toBeCloseTo(18.9, 1);
    expect(arcTrough(QUARTERS, { h: 1.28 })).toBeCloseTo(80.8, 1);
    expect(arcTrough(EIGHTHS, { h: 1.28 })).toBeCloseTo(40.4, 1);
    expect(arcTroughFor(QUARTERS, 80)).toBe(64);
    expect(arcTroughFor(QUARTERS, 120)).toBeCloseTo(75.4, 1);
  });
  it('S3: ladder steps are equal in difficulty — 8ths ♩60 → 72 → 84.5 → 96, +20 / +17.4 / +13.9 %', () => {
    let b = 60;
    const seq = [b];
    for (let i = 0; i < 3; i++) seq.push((b = b * (1 + arcShare(b, EIGHTHS))));
    expect(seq[1]).toBeCloseTo(72, 6);
    expect(seq[2]).toBeCloseTo(84.5, 1);
    expect(seq[3]).toBeCloseTo(96.3, 1);
    const dD = seq.slice(1).map((x, i) => arcD(x, EIGHTHS) - arcD(seq[i], EIGHTHS));
    expect(dD[0]).toBeCloseTo(0.91, 2); // the capped first step (20 %) near the trough
    for (const x of dD.slice(1)) expect(x).toBeGreaterThanOrEqual(1.0 - 1e-9), expect(x).toBeLessThanOrEqual(1.04);
    // 16ths + ornaments: +5.6 %, +5.3 % (today 7.8 %, 7.3 %: raw density only)
    expect(arcShare(60, ORN16)).toBeCloseTo(0.056, 3);
    expect(stepCap((60 * 4.5) / 60)).toBeCloseTo(0.078, 3);
  });
  it('arcMove walks the arc by units on the named branch', () => {
    const up = arcMove(60, 1, 'fast', EIGHTHS)!;
    expect(arcD(up, EIGHTHS) - arcD(60, EIGHTHS)).toBeCloseTo(1, 6);
    const down = arcMove(60, 1, 'slow', QUARTERS)!;
    expect(down).toBeLessThan(60);
    expect(arcD(down, QUARTERS) - arcD(60, QUARTERS)).toBeCloseTo(1, 6);
    // the trough's own D is the floor: no point of the fast branch is easier
    expect(arcMove(80, -50, 'fast', EIGHTHS)).toBeNull();
  });
});

describe('the slow side (§5.4, Q2: seconds between events, not ♩)', () => {
  it('S4: today\'s slow floor is material-blind — ♩60 is three different tasks', () => {
    expect(arcTerms(60, QUARTERS).tau).toBe(1);
    expect(arcTerms(60, QUARTERS).Ds).toBeCloseTo(1.93, 2);
    expect(arcTerms(60, EIGHTHS).Ds).toBeCloseTo(0.24, 2);
    expect(arcTerms(60, { npb: 0.5, g: 2 }).Ds).toBeCloseTo(15.45, 2); // the spec's S4 prints 15.4 (truncated)
    // halves with every beat clicked: g = 1, the same as quarters
    const halves = drill([0, 2, 4, 6].map((beat) => ({ beat, dur: 2 })), { beats: 8 });
    expect(gapOf(halves)).toBe(1);
    expect(gapOf({ ...halves, click: 'one' })).toBe(2);
  });
  it('the slow floor b_S = 60·g / τ_S(L): quarters ♩60 / 50 / 40 / 36 as today; 8ths cannot show L3; halves clicked on 1 at ♩120', () => {
    expect([3, 4, 5, 6, 7, 8].map((L) => arcSlowFloor(1, L))).toEqual([60, 50, 50, 40, 40, 40]);
    expect(arcSlowFloor(1, 7, true)).toBe(36);
    expect(arcSlowFloor(0.5, 3)).toBeNull();
    expect([3, 4, 6].map((L) => arcSlowFloor(2, L))).toEqual([120, 100, 80]);
    expect(arcSlowFloor(1, 2)).toBeNull();
  });
  it('slow farmer: a "♩60" take on 16ths is not a slow take (τ 0.25 s < 1.0 s); quarters grade as today', () => {
    expect(slowGrade(60)).toBe(3);
    expect(arcSlowGrade(60, 0.25)).toBeNull();
    expect(arcSlowGrade(60, 0.5)).toBeNull();
    for (const bpm of [60, 50, 40]) expect(arcSlowGrade(bpm, 1)).toBe(slowGrade(bpm));
    expect(arcSlowGrade(30, 1)).toBeNull(); // a 2 s beat: outside the arc's domain
  });
  it('S8: the slow grid by equal D on the metronome marks + ♩36, floors kept — ♩72 → 60 → 50 → 44 → 40 → 36', () => {
    const g = arcSlowGrid(QUARTERS, 72, 36);
    expect(g).toEqual([72, 60, 50, 44, 40, 36]);
    const dD = g.slice(1).map((b, i) => arcD(b, QUARTERS) - arcD(g[i], QUARTERS));
    [0.36, 1.04, 1.34, 1.48, 2.28].forEach((x, i) => expect(dD[i]).toBeCloseTo(x, 1));
    expect(arcSlowGrid(QUARTERS, 72, 40)).toEqual([72, 60, 50, 44, 40]);
  });
});

describe('swing (§5.6, Q3: the short note\'s gap)', () => {
  it('tops by a 0.12 s short note: light ♩200, triplet ♩165, heavy ♩140 (today 260 / 160 / 120)', () => {
    expect(['light', 'triplet', 'heavy'].map((v) => arcSwingBand(SWING_RATIO[v], 0.5)[1])).toEqual([200, 165, 140]);
    expect(['light', 'triplet', 'heavy'].map((v) => SWING_BPM[v][1])).toEqual([260, 160, 120]);
    // the lower bound reads the level's τ_S, never a fixed ♩60: none without a level
    expect(arcSwingBand(0.67, 0.5)[0]).toBeNull();
    expect(arcSwingBand(0.67, 1, 3)[0]).toBe(60);
  });
});

describe('combination start (§5.5, Q4)', () => {
  it('S5: base ♩80, ρ̂ 0.56 → expected ♩44.8 < b* ♩75: an untimed first take, then ♩46 (today ♩36, D_s 8.94)', () => {
    const o = { expectedBpm: 80 * 0.56, troughBpm: arcTrough(QUARTERS), baseBpm: 80 };
    expect(arcComboStart({ bpm: 36 }, { ...o, firstContact: true })).toEqual({ untimed: true });
    expect(arcComboStart({ bpm: 36 }, { ...o, firstContact: false })).toEqual({ bpm: 46 });
    expect(arcTerms(36, QUARTERS).Ds).toBeCloseTo(8.94, 2);
    expect(arcTerms(46, QUARTERS).Ds).toBeCloseTo(4.29, 2);
  });
  it('expected ≥ b*: a start below b* is raised to b*; never above the plain tempo; null / untimed / the slow axis kept', () => {
    const o = { expectedBpm: 100, troughBpm: 75.4, baseBpm: 120, firstContact: true };
    expect(arcComboStart({ bpm: 60 }, o)).toEqual({ bpm: 76 });
    expect(arcComboStart({ bpm: 84 }, o)).toEqual({ bpm: 84 });
    expect(arcComboStart({ bpm: 60 }, { ...o, baseBpm: 70 })).toEqual({ bpm: 70 });
    expect(arcComboStart(null, o)).toBeNull();
    expect(arcComboStart({ untimed: true }, o)).toEqual({ untimed: true });
    expect(arcComboStart({ bpm: 40 }, { ...o, slowAxis: true })).toEqual({ bpm: 40 });
  });
  it('the start note reaches the first take once', () => {
    noteArcStart('x:1', { today: 36, arc: 0, exp: 44.8, bs: 75.4 });
    expect(takeArcStart('x:1')).toEqual({ today: 36, arc: 0, exp: 44.8, bs: 75.4 });
    expect(takeArcStart('x:1')).toBeUndefined();
  });
});

describe('the material (§2) and the one sources', () => {
  it('κ of a tagged class is its instrument\'s factor from tierBounds (the one source), not the features', () => {
    const arp = drill([0, 0.25, 0.5, 0.75].map((beat, i) => ({ beat, pitch: [60, 64, 67, 72][i] })), { spec: { family: 'arpeggios', kind: 'arp-maj', key: 'C', octaves: 1, hands: 'R' } as unknown as Drill['spec'] });
    expect(kappaOf(arp, 'piano')).toEqual({ kappa: 1 / ARPEGGIO_FACTOR.piano, src: 'arp' });
    expect(kappaOf(arp, 'guitar').kappa).toBe(1 / ARPEGGIO_FACTOR.guitar);
    expect(kappaOf(arp, 'bass').kappa).toBe(1);
    const oct = drill([{ beat: 0 }], { spec: { family: 'advanced', kind: 'octaves', key: 'C', octaves: 1, hands: 'R' } as unknown as Drill['spec'] });
    expect(kappaOf(oct, 'piano').kappa).toBe(1 / OCTAVE_FACTOR.piano);
  });
  it('the leap weight is fitted to the arpeggio anchor: x = 0.167 → 1/0.78', () => {
    expect(Math.exp(KAPPA_W.leap * 0.167)).toBeCloseTo(1 / 0.78, 2);
    expect(Math.exp(KAPPA_W.chord + KAPPA_W.stretch)).toBeCloseTo(1 / 0.63, 1);
  });
  it('a plain stepwise one-hand scale has κ = 1 and n̄ = notesPerBeat; hands in the same rhythm add nothing', () => {
    const scale = drill(Array.from({ length: 16 }, (_, i) => ({ beat: i / 2, dur: 0.5, pitch: 60 + [0, 2, 4, 5, 7, 9, 11, 12][i % 8] })));
    expect(kappaOf(scale).kappa).toBe(1);
    expect(densityP80(scale)).toBe(2);
    const ht = drill([...scale.notes, ...scale.notes.map((n) => ({ ...n, hand: 'L' as const, pitch: n.pitch - 12 }))]);
    expect(kappaOf(ht).kappa).toBe(1);
  });
  it('ν₀ per instrument = 2 · CHAL_NPS_REF / 7 (piano 2.0, guitar 1.57, bass 1.29)', () => {
    for (const i of ['piano', 'guitar', 'bass'] as const) expect(nu0Of(i, CHAL_NPS_REF)).toBeCloseTo((2 * CHAL_NPS_REF[i]) / 7, 12);
    expect(nu0Of('guitar', CHAL_NPS_REF)).toBeCloseTo(1.57, 2);
    expect(nu0Of('bass')).toBe(2);
  });
  it('C_pop reads F(L+1) from COMBO_NPS (L8: the diploma speed); h is shrunk and bounded, 1 with no data', () => {
    expect(arcPopCeil(COMBO_NPS, 3)).toBe(COMBO_NPS[4]);
    expect(arcPopCeil(COMBO_NPS, 8)).toBe(PIANO_DIPLOMA_NPS);
    expect(arcHeadroom(COMBO_NPS, 0, 3, 5)).toBe(1);
    expect(arcHeadroom(COMBO_NPS, 6, 3, 0)).toBe(1);
    expect(arcHeadroom(COMBO_NPS, 99, 3, 100)).toBe(H_BOUNDS[1]);
    expect(arcHeadroom(COMBO_NPS, 0.1, 3, 100)).toBe(H_BOUNDS[0]);
    const h = arcHeadroom(COMBO_NPS, COMBO_NPS[4] * 1.2, 3, 3);
    expect(h).toBeCloseTo(Math.exp(0.5 * Math.log(1.2)), 12);
  });
  it('levelReq.ts holds no copy of the arpeggio factor: it imports tierBounds\' per-instrument one', () => {
    const src = readFileSync(join(__dirname, '../src/engine/levelReq.ts'), 'utf8');
    expect(src).not.toMatch(/const ARPEGGIO_FACTOR\s*=/);
    expect(src).toMatch(/import \{ ARPEGGIO_FACTOR[^}]*\} from '\.\/drills\/tierBounds'/);
  });
});

describe('sims (§7): a climbing learner, today vs the arc', () => {
  // seeded LCG; logistic success around the learner's true ceiling C (effective nps), quality 0.75 on a clean take
  const lcg = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  function takesToEdge(M: ArcMaterial, C: number, share: (b: number) => number, seed: number): { takes: number; misses: number } {
    const rnd = lcg(seed);
    let b = 60;
    let takes = 0;
    let misses = 0;
    const nuE = (x: number) => ((M.kappa ?? 1) * M.npb * x) / 60;
    while (nuE(b) < 0.95 * C && takes < 400) {
      takes += 1;
      const p = 1 / (1 + Math.exp((nuE(b) - C) / (0.06 * C)));
      if (rnd() < p) b *= 1 + 0.75 * share(b);
      else ((misses += 1), (b *= 1 - Math.min(MISS_MAX, share(b) / 2)));
    }
    return { takes, misses };
  }
  const mean = (M: ArcMaterial, C: number, share: (b: number) => number) => {
    const r = Array.from({ length: 200 }, (_, s) => takesToEdge(M, C, share, s + 1));
    return { takes: r.reduce((a, x) => a + x.takes, 0) / r.length, misses: r.reduce((a, x) => a + x.misses, 0) / r.length };
  };
  const today = (M: ArcMaterial) => (b: number) => stepCap((M.npb * b) / 60);
  const arc = (M: ArcMaterial, h = 1) => (b: number) => arcShare(b, M, { h });
  it('S9: 8ths alike; on complex material the arc takes a little longer (shadow only, §6 gate)', () => {
    const e8 = [mean(EIGHTHS, 6, today(EIGHTHS)), mean(EIGHTHS, 6, arc(EIGHTHS))];
    expect(Math.abs(e8[1].takes - e8[0].takes)).toBeLessThan(2);
    for (const M of [ARP16, ORN16]) {
      const [t, a] = [mean(M, 6, today(M)), mean(M, 6, arc(M))];
      expect(a.takes).toBeGreaterThanOrEqual(t.takes);
      expect(a.takes - t.takes).toBeLessThan(4);
      expect(a.misses).toBeLessThan(1);
    }
  });
  it('S10: a strong learner (h 1.28) reaches the edge in fewer takes than with h fixed at 1; a weak one (h 0.67) is not held back below its ceiling', () => {
    const strong = mean(EIGHTHS, 9, arc(EIGHTHS, 1.28));
    const fixed = mean(EIGHTHS, 9, arc(EIGHTHS, 1));
    expect(strong.takes).toBeLessThan(fixed.takes);
    const weak = mean(EIGHTHS, 4, arc(EIGHTHS, 0.67));
    expect(weak.takes).toBeLessThan(400);
  });
});

describe('grep guard: no new tempo constant outside tempoArc.ts (§6)', () => {
  // the tempo constants in src/engine on 2026-12-15 (SPEC-TEMPO-ARC v1.1 build). A new one goes through tempoArc.ts.
  // DIAG_MAX_NPS (2026-12-18, SPEC-PRESENTATION-MODES §7.5 / §17 / Q6): the keyboard picture's note-density ceiling, a display
  // limit that never sets or moves a learner's tempo (a take over it switches mode, rule 4 of §3.1), so it stays in presentationMode.ts.
  // CAL_BPM (2026-12-20, latency.ts): the click tempo of the timing-check play-along (a measuring instrument, a fixed 90 for every learner;
  // it never sets or moves a learner's tempo), so it stays in latency.ts.
  const KNOWN = new Set(
    'ARC_MAX_IBI BASS_BENCH_NPS BASS_SPEED_NPS BENCH_NPS B_BOOST_BPM CALL_BPM CAL_BPM CAP_MIN_BPM CHAL_NPS_REF COMBO_NPS COMP_BPM CONTROL_DEFAULT_NPS DEMO_MIN_BPM DERIVED_NPS_L0 DERIVED_NPS_STEP DIAG_MAX_NPS ECHO_BPM ENC_BPM EXAM_NPS EXAM_NPS_INST FAST_RUN_NPS FLOOR_BPM FLOOR_NPS FREE_BPM FRESH_NPS F_ITEM_BPM GHOST_BPM GT_BPM GT_LAP_BPM GUITAR_BENCH_NPS GUITAR_SPEED_NPS HOLD_BPM LAND_BPM LISTEN_MIN_BPM LOCK_BPM MIN_BPM ODD_BPM ODD_PULSE_BPM PIANO_DIPLOMA_NPS PIANO_GRADE_NPS POCKET_BPM PROBE_NPS QUARTERS_BPM READING_NPS_REF RHYTHM_BPM RIFF_FULL_BPM RUN_FULL_BPM SEQ_BPM SLOW_MAX_IBI SONG_BPM SPARSE_CLICK_FLOOR_BPM SPEED_NPS SWING_BPM SWING_FLOOR_BPM TEMPO_NEW_BPM TEMPO_OLD_BPM TRINITY_NPS VOICE_BREATH_BPM'.split(' '),
  );
  const files = (dir: string): string[] => readdirSync(dir).flatMap((f) => (statSync(join(dir, f)).isDirectory() ? files(join(dir, f)) : f.endsWith('.ts') ? [join(dir, f)] : []));
  it('every tempo constant (…NPS / …BPM / …IBI) in src/engine is known or lives in tempoArc.ts', () => {
    const fresh: string[] = [];
    for (const f of files(join(__dirname, '../src/engine'))) {
      if (f.replace(/\\/g, '/').includes('/engine/tempo/')) continue;
      for (const m of readFileSync(f, 'utf8').matchAll(/^(?:export )?const ([A-Z][A-Z0-9_]*(?:NPS|BPM|IBI)[A-Z0-9_]*)\b/gm)) if (!KNOWN.has(m[1])) fresh.push(`${f}: ${m[1]}`);
    }
    expect(fresh).toEqual([]);
  });
});
