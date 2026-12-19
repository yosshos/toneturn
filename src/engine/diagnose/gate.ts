// Diagnostic feedback §3.4 gates and §2 D4 (docs/SPEC-DIAGNOSTIC-FEEDBACK.md). Every threshold is a ⚙ (tunable from
// the calibration data); the per-case thresholds scale with e, the distance between the intended drill and the
// candidate. The priors (G8) only rank: they act in G5's margin, never in G2 / G3. Pure.

import { D4_EAR_FAMILIES, READ_FAMILIES as D4_READ_FAMILIES } from '../drills/channel';
import type { CaseId, DiagClass } from './cases';

/** ⚙ The gate constants (§3.4). */
export const GATE = {
  /** G2: D(c*) ≤ min(G2_ABS, G2_E · e). */
  G2_ABS: 0.2,
  G2_E: 0.35,
  /** G3: D(I) ≥ G3_E · e and D(I) − D(c*) ≥ G3_GAP · e. */
  G3_E: 0.7,
  G3_GAP: 0.5,
  /** G4: the candidate's coverage. */
  G4: 0.6,
  /** G5: the margin to the best distinct drill of another case ≥ max(G5_ABS, G5_E · e). */
  G5_ABS: 0.08,
  G5_E: 0.25,
  /** G6: at least this many notes (or G6_CHORDS chords or bars). */
  G6_NOTES: 8,
  G6_CHORDS: 4,
  /** G7: the mic's heard share. */
  G7_HEARD: 0.6,
  /** G9: a void case needs e ≥ this. */
  G9: 0.25,
  /** §3.5 hard cap (ms): past it the take is not diagnosed (`wvN.gate = 'timeout'`). */
  CAP_MS: 50,
} as const;

/** G8: the priors (subtracted from a candidate's D for ranking and the G5 margin only). */
export const PRIOR = {
  previous: -0.05,
  otherKey: 0.05,
  otherType: 0.03,
} as const;

export type GateId = 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7' | 'G9' | 'timeout' | 'none';

export interface GateIn {
  verdict: 'clean' | 'almost' | 'not';
  /** D of the intended drill, of the best candidate c*, and e = D(I, c*) between the two generated drills. */
  dI: number;
  dC: number;
  e: number;
  /** The share of c*'s clusters the take covered. */
  coverage: number;
  /** c*'s ranking score (D + prior) and the best ranking score of a distinct drill of another case (Infinity: none). */
  rankC: number;
  rankOther: number;
  /** Played notes; chords / bars (G6). */
  notes: number;
  chords?: number;
  /** G7: the case is detectable on this input (and the mic heard enough). */
  detectable: boolean;
}

/** The first gate that fails, or 'none' when the candidate passes G1–G7 (G9 only decides the class: `classFor`). */
export function firstFail(g: GateIn): GateId {
  if (g.verdict !== 'not') return 'G1';
  if (!(g.notes >= GATE.G6_NOTES || (g.chords ?? 0) >= GATE.G6_CHORDS)) return 'G6';
  if (!g.detectable) return 'G7';
  if (!(g.dC <= Math.min(GATE.G2_ABS, GATE.G2_E * g.e))) return 'G2';
  if (!(g.dI >= GATE.G3_E * g.e && g.dI - g.dC >= GATE.G3_GAP * g.e)) return 'G3';
  if (!(g.coverage >= GATE.G4)) return 'G4';
  if (!(g.rankOther - g.rankC >= Math.max(GATE.G5_ABS, GATE.G5_E * g.e))) return 'G5';
  return 'none';
}

/** One distance gate's own shortfall (≤ 0: it passes), in its units: D, coverage or margin. */
function gateShort(g: GateIn, gate: 'G2' | 'G3' | 'G4' | 'G5'): number {
  switch (gate) {
    case 'G2':
      return g.dC - Math.min(GATE.G2_ABS, GATE.G2_E * g.e);
    case 'G3':
      return Math.max(GATE.G3_E * g.e - g.dI, GATE.G3_GAP * g.e - (g.dI - g.dC));
    case 'G4':
      return GATE.G4 - g.coverage;
    case 'G5':
      return Math.max(GATE.G5_ABS, GATE.G5_E * g.e) - (g.rankOther - g.rankC);
  }
}
/** The distance gates in firstFail's order (G1, G6 and G7 come before them and are not distances). */
const DIST_GATES = ['G2', 'G3', 'G4', 'G5'] as const;

/**
 * How far a candidate fell short of passing: the sum of the shortfalls of the gate it failed and of every later distance
 * gate that also fails (each in its own units: D, coverage or margin) — a take just past G2 but far from G5 is not near
 * (review note 1). Infinity for the gates that are not a distance (G1, G6, G7, the cap). The calibration label asks
 * about a near miss only within ASK_NEAR (Phase 1a, coordinator M5).
 */
export function shortfall(g: GateIn, gate: GateId): number {
  const k = DIST_GATES.indexOf(gate as (typeof DIST_GATES)[number]);
  if (k < 0) return Infinity;
  let sum = 0;
  for (const id of DIST_GATES.slice(k)) {
    const s = gateShort(g, id);
    // −∞ passes (G5 with no other case to compete); +∞ / NaN never counts as near
    if (Number.isNaN(s) || s === Infinity) return Infinity;
    if (s > 0) sum += s;
  }
  return sum;
}
/** ⚙ A near miss within this of its failing gate is asked about on a calibration account (target: ≤ 1 in 20 failed takes). */
export const ASK_NEAR = 0.03;

// ───────────────────────────── D4: measured channels never void ─────────────────────────────

/** channel.ts: the ear families plus d-ear (§2 D4), and the reading families. */
export { D4_EAR_FAMILIES, READ_FAMILIES as D4_READ_FAMILIES } from '../drills/channel';

export interface D4In {
  family: string;
  /** The channel the call site records (channelOf in drill runs, the level test strand's defaultChannel, the checks'). */
  channel?: string;
  /** A drill heard first with its notation hidden (an ear step with `listen` / `phrase`: channel.ts hiddenHeard). */
  hiddenHeard?: boolean;
  /** The level test's reading or ear section, or a channel check. */
  measuredSection?: boolean;
  /** The brief's "how" line names the hands and the octaves (B7). */
  briefNamesHands?: boolean;
}

/** D4's setting: 'measured' (every case G), 'ear' (every case G except hands-* / octaves-* when the brief names them), or null. */
export function d4Setting(x: D4In): 'measured' | 'ear' | null {
  if (D4_READ_FAMILIES.has(x.family) || x.channel === 'page-sight' || x.channel === 'ear-fresh' || x.measuredSection) return 'measured';
  if (x.channel === 'ear-known' || x.channel === 'unaided' || D4_EAR_FAMILIES.has(x.family) || x.hiddenHeard) return 'ear';
  return null;
}

const HANDS_OCTAVES = new Set<CaseId>(['hands-missing', 'hands-extra', 'hands-other', 'octaves-fewer', 'octaves-more']);

/** D4 applied to a class: a void becomes graded + line wherever D4 makes the case G. */
export function d4Class(c: CaseId, cls: DiagClass, x: D4In): DiagClass {
  if (cls !== 'void') return cls;
  const s = d4Setting(x);
  if (s === 'measured') return 'graded';
  if (s === 'ear') return HANDS_OCTAVES.has(c) && x.briefNamesHands ? 'void' : 'graded';
  return cls;
}

/** G9 applied to a class: a void case needs e ≥ 0.25, otherwise it is graded + line. */
export function g9Class(cls: DiagClass, e: number): DiagClass {
  return cls === 'void' && e < GATE.G9 ? 'graded' : cls;
}
