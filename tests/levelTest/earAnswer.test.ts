// Owner 2026-12-22: the ear part of the PIANO course level test holds only items answered by playing on the keys (hear, then
// play back); identification by buttons belongs to the Ear course's own test. The rule is per course, data in the registry
// (entry.levelTestEar), applied by the one level-test path (levelTest/earAnswer.ts through testUnits). Checks: the piano test
// lists and serves no screen-answered ear item; every by-ear level it measured before is still measured (coverage guard); the
// Ear course's test and the other courses' tests are unchanged.
import { describe, expect, it } from 'vitest';
import { COURSE_DEFS } from '../../src/engine/registry';
import { catalog, generate } from '../../src/engine/drills/generate';
import { answerOf } from '../../src/engine/drills/channel';
import type { DrillSpec } from '../../src/engine/drills/types';
import { earRuleGaps, earRuleSteps } from '../../src/engine/levelTest/earAnswer';
import { stepAnswer, testEdges, testUnits } from '../../src/engine/testUnits';
import { earTestUnits } from '../../src/engine/earLevelTest';
import { ctxOf, makeLearner, rng, simulate } from './simHarness';
import type { TestUnit } from '../../src/engine/levelTest/types';

const LEVELS = new Map(catalog().flatMap((f) => f.levels.map((l) => [l.id, l] as const)));
/** Every item of a step, generated in each of its level's keys (the first three: the answer form is the kind's, not the key's). */
const itemsOf = (id: string) => {
  const l = LEVELS.get(id)!;
  const keys = Array.isArray(l.keys) && l.keys.length ? l.keys.slice(0, 3) : [0];
  return l.specs.flatMap((sp) => keys.map((key) => generate({ ...sp, key } as DrillSpec)));
};
const TRACKS = [undefined, ['classical'], ['jazz']] as const;
const byEar = (us: readonly TestUnit[]) => us.filter((u) => u.channel === 'byear');

/** Coverage gaps the owner accepted (unit@level → why its level is still placed from the other items). Empty: none. */
const KNOWN_GAPS: Readonly<Record<string, string>> = {};

describe('the piano level test: ear answered on the keys only', () => {
  it('the registry rule: piano says instrument; the Ear course and the other courses keep their items as they are', () => {
    expect(COURSE_DEFS.keys.entry.levelTestEar).toBe('instrument');
    for (const c of ['ear', 'voice', 'guitar', 'bass', 'drums'] as const) expect(COURSE_DEFS[c].entry.levelTestEar).toBe('any');
  });

  it('no by-ear step of the piano test (every track choice) has an item answered on the screen', () => {
    const bad: string[] = [];
    let n = 0;
    for (const tracks of TRACKS) {
      const units = byEar(testUnits('keys', tracks ? { tracks: [...tracks] } : {}));
      expect(units.map((u) => u.sub).sort()).toEqual(expect.arrayContaining(['harmonic', 'melodic', 'transpose']));
      for (const u of units)
        for (const s of u.steps) {
          n++;
          if (stepAnswer(s.id) !== 'instrument') bad.push(`${u.key} ${s.id}: stepAnswer`);
          for (const d of itemsOf(s.id)) if (answerOf(d) !== 'instrument') bad.push(`${u.key} ${s.id} ${d.spec.kind}`);
        }
    }
    expect(n).toBeGreaterThan(50);
    expect(bad).toEqual([]);
  });

  it('simulated piano tests serve only keys-answered by-ear probes (both tracks, three learner levels)', () => {
    const bad: string[] = [];
    let ear = 0;
    for (const track of ['classical', 'jazz'] as const) {
      const units = testUnits('keys', { tracks: [track] });
      const unitOf = new Map(units.map((u) => [u.key, u]));
      const ctx = ctxOf(units, testEdges(units));
      const r = rng(track === 'jazz' ? 11 : 5);
      for (let k = 0; k < 6; k++) {
        const sim = simulate(ctx, makeLearner(units, [1, 4, 7][k % 3] + r(), r), { kind: 'area', areas: ['byear'] }, r, { seed: `ear${track}${k}` });
        for (const p of sim.probes) {
          if (unitOf.get(p.unit)?.channel !== 'byear') continue;
          ear++;
          const l = LEVELS.get(p.step)!;
          const d = generate({ ...l.specs[0], key: p.key ?? 0 } as DrillSpec);
          if (answerOf(d) !== 'instrument' || !d.listen) bad.push(`${p.unit} ${p.step}`);
        }
      }
    }
    expect(ear).toBeGreaterThan(10);
    expect(bad).toEqual([]);
  });

  it('the rule drops screen-answered steps from a by-ear unit only (mechanism, on the drums ear: buttons and a grid)', () => {
    const steps = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    const ans = (id: string): 'screen' | 'instrument' => (id === 'b' ? 'screen' : 'instrument');
    expect(earRuleSteps(steps, 'byear', 'instrument', ans).map((s) => s.id)).toEqual(['a', 'c']);
    expect(earRuleSteps(steps, 'reading', 'instrument', ans).map((s) => s.id)).toEqual(['a', 'b', 'c']);
    expect(earRuleSteps(steps, 'byear', 'any', ans).map((s) => s.id)).toEqual(['a', 'b', 'c']);
    // real content: the drums ear has a style pick (buttons) and step-grid dictation; under the rule they leave, as data says
    const drumsEar = (o: Parameters<typeof testUnits>[1]) => byEar(testUnits('drums', o)).flatMap((u) => u.steps.map((s) => s.id));
    const plain = drumsEar({});
    const ruled = drumsEar({ earAnswer: 'instrument' });
    expect(plain).toEqual(expect.arrayContaining(['d-ear-7']));
    expect(ruled).not.toContain('d-ear-7');
    expect(ruled.every((id) => stepAnswer(id) === 'instrument')).toBe(true);
    expect(plain.filter((id) => !ruled.includes(id)).every((id) => stepAnswer(id) === 'screen')).toBe(true);
  });

  it('coverage: every by-ear unit and level the piano test measured before the rule is still measured', () => {
    for (const tracks of TRACKS) {
      const o = tracks ? { tracks: [...tracks] } : {};
      const before = byEar(testUnits('keys', { ...o, earAnswer: 'any' }));
      const after = byEar(testUnits('keys', o));
      const gaps = earRuleGaps(before, after).map((g) => `${g.unit}@${g.level}`);
      expect(gaps.filter((g) => !KNOWN_GAPS[g])).toEqual([]);
      // and every family and kind of item the ear part asked before keeps at least one step
      const kinds = (us: readonly TestUnit[]) => new Set(us.flatMap((u) => u.steps.flatMap((s) => LEVELS.get(s.id)!.specs.map((sp) => `${sp.family}:${sp.kind}`))));
      const lost = [...kinds(before)].filter((k) => !kinds(after).has(k));
      expect(lost).toEqual([]);
    }
  });
});

describe('the Ear course test and the other courses are unchanged by the piano rule', () => {
  it('the Ear course units are the same with or without the rule, and are the Ear skill ladders (no drill step)', () => {
    const plain = testUnits('ear');
    expect(testUnits('ear', { earAnswer: 'instrument' })).toEqual(plain);
    expect(testUnits('ear', { earAnswer: 'any' })).toEqual(plain);
    expect(plain.length).toBeGreaterThan(10);
    for (const u of plain) {
      expect(u.steps.every((s) => s.id.startsWith(`ear:${u.sub}@`))).toBe(true);
      expect(u.anchors).toEqual([{ id: 'gen', families: [u.sub] }]);
    }
    const ear = earTestUnits();
    expect(ear.map((u) => u.key)).toEqual(plain.map((u) => u.key));
  });

  it('guitar, bass, drums and voice keep their default (no rule): their units equal the any-rule build', () => {
    for (const c of ['guitar', 'bass', 'drums', 'voice'] as const) expect(testUnits(c)).toEqual(testUnits(c, { earAnswer: 'any' }));
  });
});
