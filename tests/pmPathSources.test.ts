// docs/SPEC-PROGRESS-MODEL.md v12.18 §5 (the Path as a level ladder, phase 4 data model; G5 seal fixtures) and the
// adapters (§3A.1 source rule, §3.2a trials, §10.1 legacy proxy, SM §4.3 Stage A passes, TV result kinds).
import { describe, expect, it } from 'vitest';
import { earCheckpointMet, levelSections, mainArea, pathStepStatus, sealState, sectionHeader, topicSecured, unitLevel, type LadderStep, type LadderUnit, type StepFacts } from '../src/engine/pathLadder';
import { earTrialOf, eventFeedsLevel, legacyEarTrials, levelEvidence, stageAPasses, warmEvidenceOf } from '../src/engine/progressSources';
import { countedTrial } from '../src/engine/earLevel';
import type { ItemState } from '../src/engine/drills/types';
import type { RatingEvent } from '../src/engine/rating';

describe('§5.0 sections', () => {
  const tiers: Record<string, number | null> = { a: 0, b: 1, c: 1, d: 3, e: 2, f: null, g: 5 };
  const tierOf = (s: LadderStep) => tiers[s.id] ?? null;
  const u = (id: string, ...steps: string[]): LadderUnit => ({ id, steps: steps.map((s) => ({ id: s, kind: 'topic', area: s === 'd' ? 'harmony' : 'melody' })) });
  const units = [u('u1', 'a', 'b'), u('u2', 'c', 'f'), u('u3', 'e', 'd'), u('u4', 'g')];
  it('a unit sits in the section of its highest step tier', () => {
    expect(units.map((x) => unitLevel(x, tierOf))).toEqual([1, 1, 3, 5]);
    expect(unitLevel(u('u', 'f'), tierOf)).toBe(0);
    expect(mainArea(units[2])).toBe('melody');
  });
  it('markers per counted area (hollow at the placed section), past folded, the rest folded above the next level', () => {
    const v = levelSections({ top: 8, units, tierOf, areas: [
      { area: 'melody', level: 2, placed: null, counted: true },
      { area: 'harmony', level: 1, placed: 3, counted: true },
      { area: 'improv', level: null, placed: 2, counted: false },
    ] });
    expect(v.sections[1].units).toEqual(['u1', 'u2']);
    expect(v.sections[0].state).toBe('past');
    expect(v.sections[0].folded).toBe(true);
    expect(v.sections[1].state).toBe('current');
    expect(v.sections[2].markers).toEqual([{ area: 'melody', hollow: false }]);
    expect(v.sections[3].markers).toEqual([{ area: 'harmony', hollow: true }]);
    expect(v.sections[4].state).toBe('current'); // the next level above the highest marker stays open
    expect(v.sections[5].folded).toBe(true);
    expect(v.foldAbove).toEqual({ from: 5, to: 8 });
  });
  it('header: units left, never "0 units left" (the k = 0 lines)', () => {
    const v = levelSections({ top: 8, units, tierOf, areas: [{ area: 'melody', level: 0, placed: null, counted: true }] });
    expect(sectionHeader(v.sections[1], { sealed: new Set(['u1']), ear: true, levelReached: false })).toEqual({ level: 1, unitsLeft: 1, allSealed: null });
    expect(sectionHeader(v.sections[1], { sealed: new Set(['u1', 'u2']), ear: true, levelReached: false }).allSealed).toEqual({ ear: true, exercisesToNext: null });
    expect(sectionHeader(v.sections[1], { sealed: new Set(['u1', 'u2']), ear: false, levelReached: false, exercisesToNext: 2 }).allSealed).toEqual({ ear: false, exercisesToNext: 2 });
    expect(sectionHeader(v.sections[1], { sealed: new Set(['u1', 'u2']), ear: false, levelReached: true }).allSealed).toBeNull();
  });
});

describe('§5.1 step status (order and closing rules)', () => {
  const f = (o: Partial<StepFacts>): StepFacts => ({ kind: 'topic', opened: true, stars: 0, secured: false, tier: 2, areaLevel: null, ...o });
  it('normal rules on the 3-star scale', () => {
    expect(pathStepStatus(f({ opened: false })).status).toBe('new');
    expect(pathStepStatus(f({ stars: 2 })).status).toBe('learning');
    expect(pathStepStatus(f({ stars: 3 })).status).toBe('near');
    expect(pathStepStatus(f({ stars: 5, secured: true }))).toEqual({ status: 'closed', tick: true, refresh: false });
  });
  it('closed once the area level ≥ the step tier; ✓ kept with refresh; the quick-check ✓; Placed is hollow', () => {
    expect(pathStepStatus(f({ areaLevel: 2 })).status).toBe('closed');
    expect(pathStepStatus(f({ stars: 1, everTicked: true }))).toEqual({ status: 'learning', tick: true, refresh: true });
    expect(pathStepStatus(f({ stars: 1, quickPassed: true, placed: true })).tick).toBe(true);
    expect(pathStepStatus(f({ placed: true, stars: 3 })).status).toBe('placed'); // topic: until an own ✓
    expect(pathStepStatus(f({ placed: true, stars: 3, ownTick: true })).status).toBe('near');
    expect(pathStepStatus(f({ kind: 'technique', placed: true, stars: 3 })).status).toBe('near');
    expect(pathStepStatus(f({ kind: 'technique', placed: true, stars: 1 })).status).toBe('placed');
  });
  it('games never close by play (introduced); checkpoints close only by their round / take; known by evidence', () => {
    expect(pathStepStatus(f({ kind: 'game', played: true, stars: 3, secured: true, areaLevel: 8 }))).toEqual({ status: 'introduced', tick: false, refresh: false });
    expect(pathStepStatus(f({ kind: 'checkpoint', stars: 3, secured: true })).status).toBe('learning');
    expect(pathStepStatus(f({ kind: 'checkpoint', checkpointPassed: true })).status).toBe('closed');
    expect(pathStepStatus(f({ kind: 'concept', opened: false, knownByEvidence: true })).status).toBe('known');
  });
  it('topic secured: 2 sessions ≥ 3 days apart, ≥ 5 answers, EWMA ≥ 0.85 (m9)', () => {
    expect(topicSecured({ sessionDays: ['2026-12-01', '2026-12-04'], answers: 5, ewmaAcc: 0.85 })).toBe(true);
    expect(topicSecured({ sessionDays: ['2026-12-01', '2026-12-03'], answers: 9, ewmaAcc: 0.9 })).toBe(false);
    expect(topicSecured({ sessionDays: ['2026-12-01', '2026-12-09'], answers: 4, ewmaAcc: 1 })).toBe(false);
  });
});

describe('§5.3 the seal (G5 fixtures)', () => {
  it('remaining steps = 1 introduced game + 1 unplayed bonus → seals; nearMastery agrees', () => {
    const s = sealState([
      { id: 'a', kind: 'topic', status: 'closed' },
      { id: 'g', kind: 'game', status: 'introduced' },
      { id: 'b', kind: 'bonus', status: 'new' },
    ], true);
    expect(s).toEqual({ sealed: true, remaining: [] });
  });
  it('an instrument unit whose only open step is a ticked technique node that slid to learning seals', () => {
    expect(sealState([{ id: 't', kind: 'technique', status: 'learning', everTicked: true }, { id: 'c', kind: 'concept', status: 'closed' }], true).sealed).toBe(true);
  });
  it('a Placed step never counts; the checkpoint is required; the Ear checkpoint is met by the main area’s level', () => {
    const s = sealState([{ id: 'p', kind: 'topic', status: 'placed' }], true);
    expect(s).toEqual({ sealed: false, remaining: ['p'] });
    expect(sealState([{ id: 'a', kind: 'topic', status: 'closed' }], false).sealed).toBe(false);
    expect(earCheckpointMet(3, 3)).toBe(true);
    expect(earCheckpointMet(2, 3)).toBe(false);
    expect(earCheckpointMet(null, 0)).toBe(false);
  });
});

describe('adapters: result kinds, the source rule, trials, Stage A passes', () => {
  it('test rows are test-only; games and self-reports effort only; XP-only rows nothing', () => {
    expect(levelEvidence({ sessionId: 'test-keys-c-1', lessonId: 'technique-test' })).toBe('test-only');
    expect(levelEvidence({ sessionId: 'game:rush:1', lessonId: 'game-rush' })).toBe('effort-only');
    expect(levelEvidence({ sessionId: 'log-1', lessonId: 'log:other' })).toBe('effort-only');
    expect(levelEvidence({ sessionId: 'tech-keys-1', lessonId: 'improv-vocab' })).toBe('none');
    expect(levelEvidence({ sessionId: 'tech-keys-1', lessonId: 'technique' })).toBe('level');
    expect(levelEvidence({ sessionId: 'a1-b2', lessonId: 'intervals' })).toBe('level');
  });
  it('events: test and placement-set events never; src allow-list; strict refuses a missing src', () => {
    const ev: RatingEvent = { id: 'x', skill: 'intervals', difficulty: 1000, correct: true, at: '2026-12-01T09:00:00Z' };
    expect(eventFeedsLevel(ev)).toBe(true);
    expect(eventFeedsLevel(ev, true)).toBe(false);
    expect(eventFeedsLevel({ ...ev, test: true })).toBe(false);
    expect(eventFeedsLevel({ ...ev, set: 1100 })).toBe(false);
    expect(eventFeedsLevel({ ...ev, src: 'game' })).toBe(false);
    expect(eventFeedsLevel({ ...ev, src: 'mysong' })).toBe(false);
    expect(eventFeedsLevel({ ...ev, src: 'drill' }, true)).toBe(true);
  });
  it('a hinted answer is a trial that never counts (M7); two choices are two-choice', () => {
    const base = { area: 'melody' as const, t: 1, topic: 'basics-samediff', level: 1, k: 3, s: 1, inRound: true, ch: 'lesson', ts: 1, deviceId: 'A' };
    expect(countedTrial({ ...earTrialOf(base), cold: true })).toBe(true);
    expect(countedTrial({ ...earTrialOf({ ...base, hinted: true }), cold: true })).toBe(false);
    expect(earTrialOf({ ...base, k: 2 }).twoChoice).toBe(true);
    expect(warmEvidenceOf([earTrialOf(base)])[0]).toMatchObject({ area: 'melody', at: 1, deviceId: 'A' });
  });
  it('legacy proxy: only events that resolve to one round-eligible topic level; tests dropped; cold by contrast', () => {
    const evs: RatingEvent[] = Array.from({ length: 7 }, (_, i) => ({ id: `e${i}`, skill: 'intervals', difficulty: 900, correct: i % 2 === 0, at: `2026-12-01T09:0${i}:00Z` }));
    const tr = legacyEarTrials([...evs, { ...evs[0], id: 't', test: true }, { ...evs[0], id: 'u', skill: 'chords' }], (ev) => (ev.skill === 'intervals' ? { area: 'melody', t: 2, topic: 'intervals-all', level: 1, k: 4, inRound: true } : null));
    expect(tr).toHaveLength(7);
    expect(tr.filter((x) => x.cold)).toHaveLength(5);
    expect(tr.every((x) => !x.aided && !x.twoChoice && !x.roundAnswer)).toBe(true);
  });
  it('Stage A passes: the A4 level pass, dated at the take that completed it', () => {
    const st = { itemId: 'scales:C', family: 'scales', key: 0, passLog: [
      { at: '2026-12-01T09:00:00Z', bpm: 100 }, { at: '2026-12-01T09:05:00Z', bpm: 100 }, { at: '2026-12-01T09:10:00Z', bpm: 80 }, { at: '2026-12-02T09:00:00Z', bpm: 101 }, { at: '2026-12-03T09:00:00Z', bpm: 100 },
    ], history: [], last: '2026-12-03T09:00:00Z' } as unknown as ItemState;
    const out = stageAPasses({ a: st, b: { ...st, passLog: st.passLog!.slice(0, 2) } as ItemState }, (s) => ({ exerciseId: 'scales-1', tier: 1, key: s.key, startBpm: 60, targetBpm: 100 }));
    // owner 2026-12-12 per-hand tracking: an item with no hands (and none in its id) is credited as together
    expect(out).toEqual([{ exerciseId: 'scales-1', tier: 1, key: 0, at: Date.parse('2026-12-02T09:00:00Z'), hand: 'RL' }]);
  });
});
