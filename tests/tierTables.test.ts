// RESEARCH-TOP-TIERS v13 §2: the per-instrument tier tables (piano unchanged, guitar ABRSM 2019, bass RSL 2018), the
// scale-equivalent factors (§2.5), the T-scale names (§7) and the course DYN with T7–8 real (§1.10).
import { describe, expect, it } from 'vitest';
import { ARPEGGIO_FACTOR, materialFactor, materialOf, OCTAVE_FACTOR, tierBounds, tierOfNps } from '../src/engine/drills/tierBounds';
import { BASS_BENCH_NPS, BASS_SPEED_NPS, BENCH_NPS, benchNps, GUITAR_BENCH_NPS, GUITAR_SPEED_NPS, rungTargetNps, SPEED_NPS, speedNps } from '../src/engine/drills/stages';
import { EXAM_NPS, EXAM_NPS_INST } from '../src/engine/drills/generate';
import { barMayBeFull, courseDyn, courseTopTier, T_TIER_NAME, tierOfRating, tTierLabel } from '../src/engine/drills/tiers';
import { TIER_NAME as BADGE_TIER_NAME } from '../src/engine/ranks';
import type { Drill } from '../src/engine/drills/types';

const d = (family: string, kind: string, instrument?: string) => ({ spec: { family, kind, ...(instrument ? { instrument } : {}) } }) as unknown as Pick<Drill, 'spec'>;

describe('tierOfNps per instrument (§2.1–§2.3)', () => {
  it('piano: Level N = ABRSM Grade N (CALIBRATION-PIANO-GRADES §5.1)', () => {
    expect(tierBounds('piano')).toEqual([1.9, 2.1, 2.45, 3.0, 3.65, 4.4, 5.05, 5.6]);
    expect([1.8, 2.0, 2.2, 2.7, 3.3, 4.0, 4.8, 5.3, 5.9].map((x) => tierOfNps(x))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(tierOfNps(7.0)).toBe(8);
  });
  it('guitar has its own bounds and its benches sit in their tiers', () => {
    expect(tierBounds('guitar')).toEqual([1.45, 1.8, 2.35, 2.93, 3.47, 3.97, 4.5, 5.3]);
    expect(GUITAR_BENCH_NPS.map((x) => tierOfNps(x, 'guitar'))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    // g-speed-1 starts at 16ths ♩96 = 6.4 n/s: above the guitar T8 bench
    expect(tierOfNps(6.4, 'guitar')).toBe(8);
  });
  it('bass bands are the RSL steps only: T0, T2, T3, T5 (T5–T7 share ♩100–109), T8 from ♩110 8ths', () => {
    expect(tierOfNps(1.17, 'bass')).toBe(0);
    expect(tierOfNps(1.33, 'bass')).toBe(2);
    expect(tierOfNps(1.5, 'bass')).toBe(2);
    expect(tierOfNps(2.67, 'bass')).toBe(3);
    expect(tierOfNps(3.33, 'bass')).toBe(5);
    expect(tierOfNps((109 * 2) / 60, 'bass')).toBe(5);
    expect(tierOfNps((110 * 2) / 60, 'bass')).toBe(8);
    expect(tierOfNps(4.0, 'bass')).toBe(8);
    expect(new Set(BASS_BENCH_NPS.map((x) => tierOfNps(x, 'bass')))).toEqual(new Set([0, 2, 3, 5, 8]));
  });
});

describe('bench and speed tables (§2.2–§2.3)', () => {
  it('piano tables stay exported and are the default', () => {
    expect(benchNps(7)).toBe(BENCH_NPS[7]);
    expect(speedNps(8)).toBe(SPEED_NPS[8]);
  });
  it('guitar and bass tables', () => {
    expect(GUITAR_BENCH_NPS).toEqual([1.3, 1.6, 2.0, 2.67, 3.2, 3.73, 4.2, 4.8, 5.8]);
    expect(GUITAR_SPEED_NPS).toEqual([1.6, 2.0, 2.67, 3.2, 3.73, 4.2, 4.8, 5.8, 6.4]);
    expect(BASS_BENCH_NPS).toEqual([1.17, 1.17, 1.4, 2.67, 2.67, 3.33, 3.33, 3.33, 4.0]);
    expect(BASS_SPEED_NPS).toEqual([1.33, 1.5, 2.67, 3.33, 3.33, 4.0, 4.0, 4.0, 4.4]);
    expect(benchNps(7, 'guitar')).toBe(4.8);
    expect(speedNps(8, 'bass')).toBe(4.4);
  });
  it('exam speeds per instrument: the piano gains its diploma entry; guitar and bass by their syllabi', () => {
    expect(EXAM_NPS_INST.piano.scales.slice(0, 8)).toEqual([...EXAM_NPS.scales]);
    expect(EXAM_NPS_INST.piano.scales[8]).toBe(7.0);
    expect(EXAM_NPS_INST.guitar.scales[7]).toBe(4.8);
    expect(EXAM_NPS_INST.guitar.scales[8]).toBeCloseTo(4.8 * 1.2, 2);
    for (let g = 0; g < 9; g++) expect(EXAM_NPS_INST.bass.arpeggios[g]).toBe(EXAM_NPS_INST.bass.scales[g]);
    expect(EXAM_NPS_INST.bass.scales[8]).toBe(4.0);
    for (const i of ['piano', 'guitar', 'bass'] as const) for (const k of ['scales', 'arpeggios'] as const) expect(EXAM_NPS_INST[i][k]).toHaveLength(9);
  });
});

describe('scale-equivalent factors (§2.5)', () => {
  it('arpeggios 0.78 / 0.8 / 1.0; octaves 0.63 on the piano, raw elsewhere', () => {
    expect(ARPEGGIO_FACTOR).toEqual({ piano: 0.78, guitar: 0.8, bass: 1.0 });
    expect(OCTAVE_FACTOR).toEqual({ piano: 0.63, guitar: 1, bass: 1 });
  });
  it('the material of a drill', () => {
    expect(materialOf(d('arpeggios', 'arp-dom7'))).toBe('arpeggio');
    expect(materialOf(d('arpeggios', 'blocked'))).toBe('scale');
    expect(materialOf(d('advanced', 'octaves'))).toBe('octaves');
    expect(materialOf(d('scales', 'scale'))).toBe('scale');
    expect(materialOf(d('g-arps', 'seventh'))).toBe('arpeggio');
    expect(materialOf(d('g-speed', 'g-picking>sweep5'))).toBe('arpeggio');
    expect(materialOf(d('b-chord', 'arp7x2'))).toBe('arpeggio');
    expect(materialOf(d('b-chord', 'dia7'))).toBe('scale');
    expect(materialFactor(d('arpeggios', 'arp-triad'))).toBe(0.78);
    expect(materialFactor(d('g-arps', 'triad'))).toBe(0.8);
    expect(materialFactor(d('b-chord', 'triad'))).toBe(1);
    expect(materialFactor(d('advanced', 'octaves'))).toBe(0.63);
  });
  it('piano arpeggio targets: L3 2.11 … L8 4.6 n/s (L8 = 16ths ♩69, ABRSM G8 arpeggios 4.4)', () => {
    const t = [3, 4, 5, 6, 7, 8].map((x) => rungTargetNps(x, 'piano', ARPEGGIO_FACTOR.piano));
    expect(t).toEqual([2.11, 2.57, 3.12, 3.74, 4.13, 4.6]);
    expect(Math.round((t[5] * 60) / 4)).toBe(69);
  });
  it('piano octave targets: L5 2.52 … L8 3.72 n/s', () => {
    expect([5, 6, 7, 8].map((x) => rungTargetNps(x, 'piano', OCTAVE_FACTOR.piano))).toEqual([2.52, 3.02, 3.34, 3.72]);
  });
  it('RCM checks: L7 arpeggios 4.0 → L7; L8 4.6, L9 5.6 and L10 6.1 → L8 (the top); L9 octaves 4.0 → L8; L10 octaves 8.5 → L8', () => {
    expect(tierOfNps(4.0 / 0.78)).toBe(7);
    expect(tierOfNps(4.6 / 0.78)).toBe(8);
    expect(tierOfNps(5.6 / 0.78)).toBe(8);
    expect(tierOfNps(6.1 / 0.78)).toBe(8);
    expect(tierOfNps(4.0 / 0.63)).toBe(8);
    expect(tierOfNps(8.5)).toBe(8);
  });
});

describe('T-scale names, top tier and course DYN (§1.10, §7)', () => {
  it('the T scale is T_TIER_NAME, distinct from the badge ranks', () => {
    // CALIBRATION-PIANO-GRADES §5.1: one grade per level, L8 = Grade 8, index 9 beyond Level 8
    expect(T_TIER_NAME).toHaveLength(10);
    for (let g = 1; g <= 8; g++) expect(T_TIER_NAME[g].en).toBe(`Grade ${g}`);
    expect(T_TIER_NAME[9].en).toBe('Beyond Level 8 (diploma)');
    expect(tTierLabel(8, 'en')).toBe('T8 (Grade 8)');
    expect(Object.values(BADGE_TIER_NAME).map((x) => x.en)).not.toContain('Diploma');
  });
  it('top tier: T8, voice T7; the bar may show full only there', () => {
    expect(courseTopTier('keys')).toBe(8);
    expect(courseTopTier('voice')).toBe(7);
    expect(barMayBeFull('keys', 7)).toBe(false);
    expect(barMayBeFull('keys', 8)).toBe(true);
    expect(barMayBeFull('voice', 7)).toBe(true);
  });
  it('course DYN: T0–1 pp … T5–6 f, T7–8 ff (real)', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map((t) => courseDyn(t))).toEqual(['pp', 'pp', 'p', 'mp', 'mf', 'f', 'f', 'ff', 'ff']);
    expect(courseDyn(8, 'voice')).toBe('ff');
  });
  it('a rating maps to T by §1.2 (grade ≥ 9 → T8; voice capped at T7)', () => {
    expect(tierOfRating(750)).toBe(0);
    expect(tierOfRating(1230)).toBe(4);
    expect(tierOfRating(1460)).toBe(7);
    expect(tierOfRating(1520)).toBe(8);
    expect(tierOfRating(1700, 'voice')).toBe(7);
  });
});
