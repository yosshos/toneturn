// Reviewer 2, 2026-12-24 (item 18): a block of comping steps ("Hit only the ands") was titled "Improvisation", because the plan homes
// its family (the Harris lines) there. A block is titled by the area its exercises train.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { families } from '../src/engine/drills/plan';
import { areaOf } from '../src/engine/areaMap';
import { SUB_AREA, subOf } from '../src/engine/subAreas';
import { STRINGS } from '../src/i18n/strings';
import { blockLabel, blockSubNames, setLabelCourse } from '../src/ui/Workout';
import { axisName } from '../src/ui/dailyPlan';
import type { BlockTarget } from '../src/engine/workout2';

const block = (axis: string, ...levels: string[]): BlockTarget => ({ kind: 'rung', rung: levels[0], group: 'major', cells: levels.map((l) => `major:0:${l}`), axis }) as unknown as BlockTarget;

describe('a block is titled by what it is', () => {
  it('comping steps of a line family: "Comping", in both languages, and once (it is the area\'s one sub-area)', () => {
    setLabelCourse('keys');
    for (const lang of ['en', 'he'] as const) {
      const b = block('improv', 'k-harrisline-9', 'k-harrisline-8');
      expect(blockSubNames(b, lang)).toEqual([]);
      expect(blockSubNames(block('technique', 'scales-1'), lang)).toEqual([SUB_AREA.scales.name[lang]]);
      expect(blockLabel(STRINGS[lang], b, lang)).toBe(axisName('keys', 'comping', lang));
    }
  });
  it('sweep: the title of a one-step block is the area of the sub-line under it, for every step the plan homes elsewhere', () => {
    setLabelCourse('keys');
    let moved = 0;
    for (const f of families('piano'))
      for (const l of f.levels) {
        const sub = subOf(l.id);
        const axis = areaOf('keys', f.id, l.id);
        if (!sub || !axis) continue;
        if (SUB_AREA[sub].area !== axis) moved++;
        expect(blockLabel(STRINGS.en, block(axis, l.id), 'en'), l.id).toBe(axisName('keys', SUB_AREA[sub].area, 'en'));
      }
    expect(moved).toBeGreaterThan(40);
  });
  it('a block over several areas keeps the area the plan gave it', () => {
    expect(blockLabel(STRINGS.en, block('improv', 'k-harrisline-9', 'k-harrisline-2'), 'en')).toBe(axisName('keys', 'improv', 'en'));
  });
});
