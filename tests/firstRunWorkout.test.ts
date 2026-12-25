// First-run audit 2026-12-19 S8 + S12: a learner on day one sees "New" (never "Needs strengthening") on blocks that only
// wait to be played, no two blocks read "Repertoire", the three switches have a legend, and a learner who began the course
// from zero starts with the short level check unticked.
import { areaDef } from '../src/engine/areaMap';
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { families, levelDrills } from '../src/engine/drills/plan';
import { blockLabel, freshBlocks, FreshWorkoutContext, nothingMeasured, WhyChip, WorkoutCtxChips } from '../src/ui/Workout';
import { STRINGS } from '../src/i18n/strings';
import { coachBackground } from '../src/ui/Drills';
import { DEVICE_SETTINGS, type Settings } from '../src/storage/progress';
import type { BlockTarget } from '../src/engine/workout2';

const keys: BlockTarget = { kind: 'keys' };
const chip = (fresh: boolean, lang: 'en' | 'he') => renderToStaticMarkup(h(FreshWorkoutContext.Provider, { value: () => fresh }, h(WhyChip, { target: keys, lang })));

describe('day-one workout (S8)', () => {
  it('nothing measured: the tag is "New" / "חדש"; once something is measured it is "Needs strengthening" again', () => {
    expect(chip(true, 'en')).toContain('data-why="fresh"');
    expect(chip(true, 'en')).toContain('>New<');
    expect(chip(true, 'he')).toContain('>חדש<');
    expect(chip(false, 'en')).toContain('>Needs strengthening<');
    expect(chip(false, 'he')).toContain('>צריך חיזוק<');
  });
  it('the path tag is unchanged on day one', () => {
    const path = renderToStaticMarkup(h(FreshWorkoutContext.Provider, { value: () => true }, h(WhyChip, { target: { kind: 'path' }, lang: 'en' })));
    expect(path).toContain('data-why="path"');
  });
  it('after day one: an exercise never played is "New", one played in any key or any variation needs strengthening (2026-12-25)', () => {
    const block = (...cells: string[]): BlockTarget => ({ kind: 'rung', rung: 'x', group: 'major', cells, axis: 'technique' }) as unknown as BlockTarget;
    const take = { takes: 2 } as never;
    const lesson = freshBlocks({ drillItems: {}, history: [{}] });
    expect(lesson(block('major:0:scales-1'))).toBe(true);
    const id = (key: number) => levelDrills(families('piano').find((f) => f.id === 'scales')!.levels[0], 'fifths-up').find((d) => d.spec.key === key)!.itemId;
    expect(freshBlocks({ drillItems: { [id(0)]: take }, history: [{}] })(block('major:0:scales-1'))).toBe(false);
    expect(freshBlocks({ drillItems: { [`${id(7)}:x-lshape-cresc-p`]: take }, history: [{}] })(block('major:0:scales-1'))).toBe(false);
    // another step of the same family is another exercise; one played step in the block is enough
    expect(freshBlocks({ drillItems: { [id(0)]: take }, history: [{}] })(block('major:0:arpeggios-1'))).toBe(true);
    expect(freshBlocks({ drillItems: { [id(0)]: take }, history: [{}] })(block('major:0:arpeggios-1', 'major:0:scales-1'))).toBe(false);
    expect(lesson({ kind: 'family', family: 'k-rhythm', levels: ['k-rhythm-16'], axis: 'time' } as unknown as BlockTarget)).toBe(true);
  });
  it('nothingMeasured: no progress, no takes and no history is day one; one take is not', () => {
    expect(nothingMeasured(null)).toBe(true);
    expect(nothingMeasured({ drillItems: {}, history: [] })).toBe(true);
    expect(nothingMeasured({ drillItems: { a: { takes: 0 } }, history: [] })).toBe(true);
    expect(nothingMeasured({ drillItems: { a: { takes: 1 } }, history: [] })).toBe(false);
    expect(nothingMeasured({ drillItems: {}, history: [{}] })).toBe(false);
  });
  it('owner 2026-12-19: no Études block (études are Repertoire\'s); the Repertoire block keeps its one name', () => {
    const rep: BlockTarget = { kind: 'improv', mode: 'repertoire' };
    for (const lang of ['en', 'he'] as const) expect(blockLabel(STRINGS[lang], rep, lang, 'da-repertoire')).toBe(blockLabel(STRINGS[lang], rep, lang));
    expect(areaDef('keys', 'etudes')).toBeUndefined();
  });
  it('the three switches have a legend line, in both languages', () => {
    const noop = () => undefined;
    for (const lang of ['en', 'he'] as const) {
      const html = renderToStaticMarkup(h(WorkoutCtxChips, { ctx: { nomic: false, quiet: false, noinst: false }, onCtx: noop, lang }));
      expect(html).toContain('data-wk-ctx-note="1"');
    }
  });
});

describe('the first drill of a learner who started from zero (S12)', () => {
  const ds = { instrument: 'piano', keyOrder: 'fifths-up' } as never;
  const withStart = (cs: Record<string, unknown>) => ({ ...DEVICE_SETTINGS, courseStart: { keys: cs } }) as unknown as Settings;
  it('"New to this" or "From the beginning": the level check starts unticked', () => {
    expect(coachBackground(withStart({ report: 'new' }), ds, 'k-indep' as never).fromZero).toBe(true);
    expect(coachBackground(withStart({ startChoice: 'zero' }), ds, 'k-indep' as never).fromZero).toBe(true);
  });
  it('a learner with some experience, or one who took the level test: unchanged', () => {
    expect(coachBackground(withStart({ report: 'bit' }), ds, 'k-indep' as never).fromZero).toBeUndefined();
    expect(coachBackground(withStart({ report: 'well', startChoice: 'test' }), ds, 'k-indep' as never).fromZero).toBeUndefined();
  });
});
