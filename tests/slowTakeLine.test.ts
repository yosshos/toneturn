// Owner 2026-12-17: a take began at 22 BPM with no explanation. A timed take under 0.6 x its level's lowest tempo says why
// in one short line (a slow variation / the learner's own tempo / the ladder's slow start), he + en, via announce.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { announce, slowTakeWhy, SLOW_TAKE_SHARE, type CoachTake } from '../src/engine/drills/coach';
import { familyById, levelDrills } from '../src/engine/drills/plan';

const level = familyById('k-sharm')!.levels.find((l) => l.id === 'k-sharm-3')!;
const drill = levelDrills(level, 'fifths-up')[0];
const take = (over: Partial<CoachTake>): CoachTake => ({ drill, level, stage: null, bpm: 60, demo: false, kind: 'main', spec: 0, ...over }) as CoachTake;

describe('slow take line', () => {
  const low = level.tempo![0];
  it('is silent at and above the threshold, present below it, in both languages', () => {
    expect(slowTakeWhy(take({ bpm: Math.ceil(SLOW_TAKE_SHARE * low) }))).toBeNull();
    for (const lang of ['en', 'he'] as const) {
      const plain = announce(take({ bpm: low }), lang);
      const slow = announce(take({ bpm: 22 }), lang);
      expect(slow).not.toBe('');
      expect(slow.length).toBeGreaterThan(plain.length - 5);
      expect(slow).toContain(lang === 'he' ? 'לאט בכוונה' : 'Slow on purpose');
      expect(plain).not.toContain(lang === 'he' ? 'לאט' : 'Slow');
    }
  });
  it('names the reason: variation, own tempo, else the ladder; never on free time or a probe', () => {
    expect(slowTakeWhy(take({ bpm: 22, variation: { kind: 'expr', name: { en: 'x', he: 'x' }, mark: 'x', item: 'x' } }))).toBe('variation');
    expect(slowTakeWhy(take({ bpm: 22, own: { kind: 'slow', ask: 60 } }))).toBe('own');
    expect(slowTakeWhy(take({ bpm: 22 }))).toBe('ladder');
    expect(announce(take({ bpm: 22, own: { kind: 'slow', ask: 60 } }), 'en')).toContain('the tempo you chose');
    expect(slowTakeWhy(take({ bpm: 22, stage: 'free' as never }))).toBeNull();
    expect(slowTakeWhy(take({ bpm: 22, probe: true }))).toBeNull();
  });
});
