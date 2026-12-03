// SPEC-VOICE-2 §8 V2-MAP-1 (and the stage-1 pieces of §4.1 / §4.2): every voice level, topic, measured step and game
// has an axis and a tier; voiceTierOf is the interim rule on the path rating unless a verified basis says otherwise.
import { describe, expect, it } from 'vitest';
import { axesOf, axisOfFamily, LEVEL_HOME } from '../src/engine/axes';
import { tierOfRating } from '../src/engine/drills/tiers';
import { stepCatalogue } from '../src/engine/path';
import { VOICE_FAMILIES } from '../src/engine/voiceFamilies';
import { VOICE_GAME_AXIS, VOICE_STEP_AXIS, VOICE_TIER, voiceAxisOf, voiceBasisTier, voiceKeyAxis, voiceTierOf } from '../src/engine/voiceTier';

const AXIS_IDS = new Set(axesOf('voice').map((a) => a.id));

describe('V2-MAP-1: axes and tiers for every voice key', () => {
  it('the voice course has 7 ranked axes and Repertoire; Expression sits after Range', () => {
    expect(axesOf('voice').map((a) => a.id)).toEqual(['pitch', 'time', 'range', 'expression', 'harmony', 'reading', 'improv', 'repertoire']);
    expect(axesOf('voice').find((a) => a.id === 'range')!.families).toEqual(['v-range', 'v-agility', 'v-runs']);
    expect(axesOf('voice').find((a) => a.id === 'expression')!.families).toEqual(['v-breath', 'v-dyn', 'v-vib', 'v-inflect', 'v-artic']);
  });

  it('every ref of every family has an axis of the course and a tier (never null)', () => {
    for (const f of VOICE_FAMILIES)
      for (const ref of f.refs) {
        const a = voiceAxisOf(ref);
        expect(a, `vocal:${ref} (${f.id})`).toBeDefined();
        expect(AXIS_IDS.has(a!)).toBe(true);
        const t = voiceTierOf(`vocal:${ref}`);
        expect(Number.isInteger(t) && t >= 0 && t <= 7).toBe(true);
      }
  });

  it('LEVEL_HOME moves: 2105 → Time, 1201/1202/303–305 → Harmony, 501–504 → Range; 1801/1802 stay in Expression', () => {
    expect(voiceAxisOf(2105)).toBe('time');
    for (const r of [1201, 1202, 303, 304, 305]) expect(voiceAxisOf(r)).toBe('harmony');
    for (const r of [501, 502, 503, 504]) expect(voiceAxisOf(r)).toBe('range');
    for (const r of [1801, 1802]) expect(voiceAxisOf(r)).toBe('expression');
    expect(voiceAxisOf(1)).toBe('expression');
    expect(voiceAxisOf(3)).toBe('expression');
    for (const k of Object.keys(LEVEL_HOME).filter((x) => x.startsWith('vocal:'))) expect(k).toMatch(/^vocal:[1-9]\d*$/);
    // axisOfFamily itself is unchanged: the move only applies with the level id
    expect(axisOfFamily('voice', 'v-first')).toBe('pitch');
    expect(axisOfFamily('voice', 'v-first', 'vocal:2105')).toBe('time');
  });

  it('v-top has the Range axis and a tier (O2), coverage only', () => {
    for (const r of [2271, 2272, 2273]) expect(voiceAxisOf(r)).toBe('range');
  });

  it('the interim rule = tierOfRating(path rating, voice) for every vocal path step (one source of truth)', () => {
    for (const s of stepCatalogue().filter((x) => x.id.startsWith('vocal:'))) {
      if (voiceBasisTier(s.id) !== null) continue;
      expect(voiceTierOf(s.id), s.id).toBe(tierOfRating(s.difficulty, 'voice'));
    }
  });

  it('topics, measured steps and games have an axis and a tier', () => {
    const steps = stepCatalogue().filter((s) => VOICE_STEP_AXIS.some((x) => s.id.startsWith(x.prefix)));
    expect(steps.length).toBeGreaterThan(10);
    for (const s of steps) {
      expect(AXIS_IDS.has(voiceKeyAxis(s.id)!), s.id).toBe(true);
      expect(voiceTierOf(s.id)).toBe(tierOfRating(s.difficulty, 'voice'));
    }
    for (const g of Object.keys(VOICE_GAME_AXIS)) {
      expect(AXIS_IDS.has(voiceKeyAxis(`game:${g}`)!)).toBe(true);
      expect(Number.isInteger(voiceTierOf(`game:${g}`))).toBe(true);
    }
    expect(VOICE_GAME_AXIS.harmonyhold).toBe('harmony');
    expect(VOICE_GAME_AXIS.runcatcher).toBe('range');
  });

  it('verified bases follow PM §2.4 (G1→T1, G2→T2, G4→T3, G5→T4); proposals are never read', () => {
    expect(voiceBasisTier('vocal:2407')).toBe(1);
    expect(voiceBasisTier('vocal:2405')).toBe(2);
    expect(voiceBasisTier('vocal:2451')).toBe(3);
    expect(voiceBasisTier('vocal:2452')).toBe(4);
    expect(voiceBasisTier('vocal:2001')).toBeNull();
    // 2001's proposal (2) is not read: the interim rule gives T2 from its 980 override anyway
    expect(VOICE_TIER['vocal:2001']!.proposal).toBe(2);
    expect(voiceTierOf('vocal:2001')).toBe(2);
  });
});
