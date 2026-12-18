// Every piano step is found back from its own drills (SPEC-PRESENTATION-MODES item 6): levelOfDrill(drill) is the step the
// drill was made from, for every spec index and more than one key (stepOfDrill / subOfDrill / the target tempo read it).
// One case is not decidable from the drill: an item two steps list with the very same template (same fields, tempo, target
// and key), which is the same item in both (a review step repeats earlier items). There the drill maps to a step that lists it.
import { describe, expect, it } from 'vitest';
import { cachedDrill, families, firstSpecDrill, levelKeys, levelOfDrill } from '../src/engine/drills/plan';
import type { LevelDef } from '../src/engine/drills/generate';

const sameTemplate = (a: object, b: object): boolean => {
  const norm = (x: object): string => JSON.stringify(Object.entries(x).filter(([k]) => k !== 'key').sort(([p], [q]) => (p < q ? -1 : 1)));
  return norm(a) === norm(b);
};
const listsItem = (found: LevelDef | undefined, template: object, key: number): boolean =>
  !!found && (!Array.isArray(found.keys) || found.keys.includes(key)) && found.specs.some((s) => sameTemplate(s, template));

describe('stepOfDrill', () => {
  it('every piano step maps back to itself from every spec index, in its first key and another', () => {
    const bad: string[] = [];
    let shared = 0;
    for (const f of families('piano'))
      for (const l of f.levels)
        for (let i = 0; i < l.specs.length; i++)
          for (const key of levelKeys(l, 'fifths-up').slice(0, 2)) {
            const got = levelOfDrill(cachedDrill({ ...l.specs[i], key }));
            if (got?.id === l.id) continue;
            if (listsItem(got, l.specs[i], key)) shared++;
            else bad.push(`${l.id}[${i}] key ${key} -> ${got?.id}`);
          }
    expect(bad).toEqual([]);
    // a few steps repeat earlier items; most do not (the count is a guard against the rule swallowing a regression)
    expect(shared).toBeLessThan(80);
  }, 600000);

  it('the first drill a step opens with (firstSpecDrill) is found back to a step that lists it', () => {
    const bad: string[] = [];
    for (const f of families('piano'))
      for (const l of f.levels)
        for (let i = 0; i < l.specs.length; i++) {
          const d = firstSpecDrill(l, i, 'fifths-up')!;
          const got = levelOfDrill(d);
          if (got?.id !== l.id && !listsItem(got, l.specs[i], d.spec.key)) bad.push(`${l.id}[${i}] -> ${got?.id}`);
        }
    expect(bad).toEqual([]);
  }, 600000);
});
