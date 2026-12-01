// Ear-MAP-2 as a build gate (zoom-out A 2026-12-01, gap 1; SPEC-PROGRESS-MODEL §3.4): an Ear level without enough
// round-eligible exercises cannot be promoted honestly, so missing content fails the build instead of warning.
import { describe, expect, it } from 'vitest';
import { EAR_AREA_IDS, EAR_NO_CONTENT, EAR_TIER, earEligible, earReadyP, quickAnswer, roundEligible } from '../src/content/earTier';
import { TOPIC_GEN } from '../src/engine/topicKit';
import { stepCatalogue } from '../src/engine/path';

const E = earEligible();

describe('EAR_TIER entries (Ear-MAP-1/2)', () => {
  const steps = new Set(stepCatalogue().map((s) => s.id));
  it('every entry is a path step open to every Ear learner, with a tier, an area and inRound', () => {
    for (const [key, e] of Object.entries(EAR_TIER)) {
      const topic = key.slice(0, key.lastIndexOf(':'));
      const T = TOPIC_GEN[topic];
      expect(T, key).toBeTruthy();
      expect(T.gameOnly, `${key}: games never count (R-game)`).toBeFalsy();
      expect(T.forPlays, `${key}: an instrument-only topic is not an Ear exercise`).toBeUndefined();
      expect(steps.has(`topic:${key}`), `${key} is a path step`).toBe(true);
      expect(EAR_AREA_IDS).toContain(e.area);
      expect(Number.isInteger(e.t) && e.t >= 0 && e.t <= 8, key).toBe(true);
      expect(typeof e.inRound, key).toBe('boolean');
      expect(e.basis).toMatch(/^(syllabus|anchor|owner):/);
    }
  });
  it('written-out formats are never in a round (§3.2)', () => {
    for (const t of ['staff-dictation', 'rhythm-build', 'two-part', 'bass-dictation', 'one-hearing', 'grid-dictation', 'harmonic-dictation', 'jazz-dictation'])
      for (const [key, e] of Object.entries(EAR_TIER)) if (key.startsWith(`${t}:`)) expect(e.inRound, key).toBe(false);
  });
  it('a two-choice exercise is never round-eligible; the new quick levels are', () => {
    expect(roundEligible('basics-beat:1')).toBe(false);
    expect(roundEligible('call-response:1')).toBe(false);
    for (const k of ['odd-chord:1', 'odd-chord:2', 'odd-chord:3', 'sight-read:7', 'sight-read:8', 'sight-read:9', 'sight-read:10', 'sight-read:11', 'three-voice:5', 'three-voice:6', 'call-answer:1', 'call-answer:2', 'call-answer:3', 'call-answer:4', 'call-answer:5', 'call-answer:6', 'harmonic-rhythm:1', 'harmonic-rhythm:2', 'harmonic-rhythm:3', 'harmonic-sequence:1', 'harmonic-sequence:2', 'harmonic-sequence:3'])
      expect(roundEligible(k), k).toBe(true);
  });
  it('quick answers: a choice of ≥ 3, one note placed, ≤ 2 bars tapped', () => {
    expect(quickAnswer(TOPIC_GEN['rhythm-echo'].gen(5, 1, 'x'))).toBe(true);
    expect(quickAnswer(TOPIC_GEN['staff-dictation'].gen(5, 2, 'x'))).toBe(false);
  });
});

describe('content per Ear level (§3.4): missing content fails the build', () => {
  for (const area of EAR_AREA_IDS)
    for (let t = 0; t <= 8; t++) {
      const none = EAR_NO_CONTENT[area].includes(t);
      it(`${area} L${t}: ${none ? 'no content by design' : 'at least 2 round-eligible exercises, at most 6'}`, () => {
        const n = E[area][t].length;
        if (none) {
          expect(n, `${area} L${t} is listed as content-less`).toBe(0);
          return;
        }
        expect(n, `${area} L${t}: ${E[area][t].join(', ') || 'nothing'}`).toBeGreaterThanOrEqual(2);
        // The readiness harness measured |E| = 3 and 6 (§3.3); a larger tier needs a new harness run first.
        expect(n, `${area} L${t}: ${E[area][t].join(', ')}`).toBeLessThanOrEqual(6);
      });
    }
  it('the readiness threshold follows the tier size (v12.4)', () => {
    expect(earReadyP(4)).toBe(0.9);
    expect(earReadyP(5)).toBe(0.8);
  });
});
