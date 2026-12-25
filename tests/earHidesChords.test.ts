// Reviewer 3, 2026-12-25 (item 24): Harmony by ear showed "Dm9 G7alt Cmaj9 D♭7♯11 Cmaj13" in its grid before he had answered, beside
// "Show notes". The chord names are the answer of every heard call that is played back: no such item shows them before the result.
import { describe, expect, it, vi } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { families, levelDrills } from '../src/engine/drills/plan';
import { stepModesOf } from '../src/engine/drills/takeMode';
import { chartOnlyHidden, chordsHidden } from '../src/engine/drills/channel';
import { EarCard } from '../src/ui/DrillTake';
import type { Drill } from '../src/engine/drills/types';

vi.setConfig({ testTimeout: 300_000 });
const text = (d: Drill): string => renderToStaticMarkup(h(EarCard, { drill: d, lang: 'en' })).replace(/<p class="ear-ask">.*?<\/p>/, '').replace(/<[^>]+>/g, ' ');
const CHORD = /(^|\s)[A-G][♯♭#b]?\s*(m|maj|7|9|13|6|°|ø|sus|alt|\/|\s|$)/;

describe('by ear, the chords are not on screen', () => {
  it('every heard call of the piano, the guitar and the bass with a chart: hidden, unless the line is the player\'s own', () => {
    let hidden = 0;
    const shown: string[] = [];
    for (const inst of ['piano', 'guitar', 'bass'] as const)
      for (const f of families(inst))
        for (const l of f.levels) {
          let ds: Drill[] = [];
          try {
            ds = levelDrills({ ...l, keys: Array.isArray(l.keys) ? l.keys.slice(0, 1) : l.keys }, 'fifths-up');
          } catch {
            continue;
          }
          const d = ds.find((x) => stepModesOf(x)?.[0] === 'ear' && !chartOnlyHidden(x) && (x.listen || x.phrase) && x.chart?.length);
          if (!d) continue;
          if (!chordsHidden(d)) shown.push(l.id);
          else {
            hidden++;
            expect(text(d), l.id).not.toMatch(CHORD);
          }
        }
    expect(hidden).toBeGreaterThan(40);
    // an own answer over the band: the chords are what it is made of
    expect(shown.filter((id) => !/^(k-bebop-8|k-istage-\d+|g-impro-7)$/.test(id))).toEqual([]);
    expect(shown).toContain('k-bebop-8');
  });
  it('the reviewer\'s item: altered dominants by ear', () => {
    const d = levelDrills(families('piano').find((f) => f.id === 'k-ear')!.levels.find((l) => l.id === 'k-ear-14')!, 'fifths-up')[0];
    expect(d.chart!.length).toBeGreaterThan(3);
    for (const c of d.chart!) expect(text(d)).not.toContain(c);
  });
});
