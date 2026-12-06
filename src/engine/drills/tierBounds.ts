// The tier of a speed (SPEC-COACH-2 §1; docs/RESEARCH-TOP-TIERS.md §2): per instrument, each by its own syllabus (Q2).
// Its own module: analyze.ts, tiers.ts and stages.ts share it. Pure.
//   piano  ABRSM / RCM grade scale speeds 1.8 / 2.0 / 2.2–2.7 / 3.3 / 4.0 / 4.8 / 5.3 / 5.9 (unchanged)
//   guitar ABRSM Guitar 2019 speed table (quavers), T8 = grade 8 × 1.2 [E] (§2.2)
//   bass   RSL Bass 2018: flat 100 bpm 8ths from G6 to G8, so the bands are the RSL tempo steps only (§2.3)
import type { Drill } from './types';
import { BOUNDARY_DEFAULTS, specStoredAs } from '../registry/owner';
import type { IdsIn } from '../registry';

export type TierInst = IdsIn<'inLadderInst'>;

/** Upper bounds (notes per second) of T0 … T7; at or above the last is T8. */
const BOUNDS: Record<'piano' | 'guitar', number[]> = {
  piano: [1.9, 2.1, 2.8, 3.6, 4.4, 5.0, 5.6, 6.5],
  guitar: [1.45, 1.8, 2.35, 2.93, 3.47, 3.97, 4.5, 5.3],
};
/**
 * Bass (§2.3): band floors, used only for tolerance — < 1.25 → T0, < 2.0 → T2, < 3.0 → T3, below ♩110 8ths (n/s < 11/3)
 * → T5 (T5–T7 share this band: RSL has no G6–G8 tempo step), ♩ ≥ 110 → T8. §1.4's bass swing band uses the same cuts.
 */
const BASS_BANDS: [number, number][] = [
  [1.25, 0],
  [2.0, 2],
  [3.0, 3],
  [11 / 3, 5],
];

export function tierOfNps(nps: number, inst: TierInst = BOUNDARY_DEFAULTS.instrumentDefault): number {
  if (inst === 'bass') {
    const b = BASS_BANDS.find(([lim]) => nps < lim);
    return b ? b[1] : 8;
  }
  const bounds = BOUNDS[inst];
  const i = bounds.findIndex((b) => nps < b);
  return i < 0 ? 8 : i;
}

/** The tier bounds of an instrument (piano / guitar; bass has band floors), for the docs and tests. */
export const tierBounds = (inst: 'piano' | 'guitar'): readonly number[] => BOUNDS[inst];

/**
 * Timing limits by the player's tier (SPEC-COACH-2 §5): the onset SD and the IOI CV as shares of the gap between notes
 * — a beginner gets room at slow tempos, an advanced player is held to what a good pianist plays at speed.
 */
export function tierTiming(tier: number): { sd: number; cv: number } {
  if (tier <= 1) return { sd: 0.12, cv: 0.15 };
  if (tier <= 3) return { sd: 0.09, cv: 0.11 };
  if (tier <= 5) return { sd: 0.07, cv: 0.08 };
  return { sd: 0.055, cv: 0.06 };
}

// ───────────────────────────── scale-equivalent factors (§2.5, Q1, Q8) ─────────────────────────────

/** Arpeggios ÷ this give the scale-equivalent tempo: piano 0.78 (RCM), guitar 0.8 (ABRSM 2019), bass 1.0 (RSL). */
export const ARPEGGIO_FACTOR: Record<TierInst, number> = { piano: 0.78, guitar: 0.8, bass: 1.0 };
/** Blocked octaves (piano, RCM, Q8); guitar and bass have no syllabus octave scales (raw tempo). */
export const OCTAVE_FACTOR: Record<TierInst, number> = { piano: 0.63, guitar: 1, bass: 1 };

/** The instrument a drill is tiered on: its spec's instrument, else the family prefix (b- bass, g- guitar), else piano. */
export function drillInst(d: Pick<Drill, 'spec'>): TierInst {
  const s = d.spec as { family: string; instrument?: string };
  if (specStoredAs(s, 'bass')) return 'bass'; // b- families, 'g-bass', instrument 'bass'
  if (specStoredAs(s, 'guitar')) return 'guitar'; // the other g- families ('g-bass' answered above), instrument 'guitar'
  return 'piano';
}

/** The material of a drill for the factor: a single chord type's broken arpeggio, blocked octaves, or scale-like. */
export function materialOf(d: Pick<Drill, 'spec'>): 'arpeggio' | 'octaves' | 'scale' {
  const { family, kind } = d.spec as { family: string; kind: string };
  const k = kind.includes('>') ? kind.slice(kind.indexOf('>') + 1) : kind;
  if (family === 'arpeggios' && (/^arp-/.test(k) || k === 'broken')) return 'arpeggio';
  if (family === 'g-arps') return 'arpeggio';
  if (/^(sweep3|sweep5|sweep7|tap-arp)$/.test(k) || (family === 'g-speed' && k === 'tap')) return 'arpeggio';
  if (family === 'b-chord' && /^(r5|r58|triad|inv|sev|arp2|arp7x2|arp9|arpalt)$/.test(k)) return 'arpeggio';
  if (family === 'advanced' && k === 'octaves') return 'octaves';
  return 'scale';
}

/** The scale-equivalent factor of a drill's material on its instrument (hands a 3rd / 6th apart: raw tempo, 1). */
export function materialFactor(d: Pick<Drill, 'spec'>, inst: TierInst = drillInst(d)): number {
  const m = materialOf(d);
  return m === 'arpeggio' ? ARPEGGIO_FACTOR[inst] : m === 'octaves' ? OCTAVE_FACTOR[inst] : 1;
}
