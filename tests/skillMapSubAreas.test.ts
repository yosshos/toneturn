// Skill map sub-areas (owner-approved 2026-12-09): under each instrument area its families' progress (Technique →
// scales, arpeggios, …) as compact kit rows, from the SAME rank engine as the area (progressView SubAreaRow:
// axisRankStageA over the family's exercises and passes) — no star count, no second layer; en + he; no zeros after
// real practice. Swept over every area of every instrument course.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { axesOf } from '../src/engine/axes';
import { courseAreas } from '../src/engine/progressView';
import { SubAreaRows } from '../src/ui/SkillMap';
import type { CourseId } from '../src/engine/courses';
import { passItems, PIANO_ITEMS, PLAYED_ITEMS } from './pmFixtures';

/** The piano fixture plus a third scales level (tier 2): three scales exercises rank the Scales sub-area on its own. */
const SCALES3 = { ...PIANO_ITEMS, ...passItems('scales', 5, 6) };

const ZERO = /(^|[^\d.])0\s*(passed|of|clean|closed|min|minutes|stages|exercises|takes|עברו|מתוך)\b/;

describe('sub-areas: every instrument area of two or more families lists them, from the rank engine', () => {
  for (const course of ['keys', 'guitar', 'bass', 'drums'] as CourseId[]) {
    it(course, () => {
      const rows = courseAreas(course, { items: course === 'keys' ? PIANO_ITEMS : {} });
      for (const axis of axesOf(course)) {
        const r = rows.find((x) => x.area === axis.id);
        if (!r || axis.repertoire || axis.id === 'reading') continue;
        if (axis.families.length < 2) {
          expect(r.subs, `${course}/${axis.id}`).toBeUndefined();
          continue;
        }
        expect(r.subs?.map((s) => s.family), `${course}/${axis.id}`).toEqual(axis.families);
        for (const s of r.subs!) {
          // an unplayed sub-area is quiet; a ranked one has its level
          if (s.status === 'not-started') expect(s.level).toBeNull();
          expect(s.status === 'ranked').toBe(s.level !== null);
        }
      }
    }, 120_000);
  }

  it('the piano fixture: Scales and Arpeggios started (passes counted, too few for a sub-area level), the rest not started; a third scales level ranks Scales', () => {
    const by = (items: typeof PIANO_ITEMS) => Object.fromEntries(courseAreas('keys', { items }).find((r) => r.area === 'technique')!.subs!.map((s) => [s.family, s]));
    const a = by(PIANO_ITEMS);
    expect(a.scales).toMatchObject({ status: 'started', level: null, passed: 2 });
    expect(a.arpeggios).toMatchObject({ status: 'started', passed: 1 });
    expect(a.fingers.status).toBe('not-started');
    const b = by(SCALES3);
    expect(b.scales.status).toBe('ranked');
    expect(b.scales.level).toBe(2);
  });

  it('rows in en and he: the family name, a Level pill once ranked, never a zero after real practice', () => {
    for (const items of [SCALES3, PLAYED_ITEMS]) {
      const tech = courseAreas('keys', { items }).find((r) => r.area === 'technique')!;
      for (const lang of ['en', 'he'] as const) {
        const html = renderToStaticMarkup(createElement(SubAreaRows, { subs: tech.subs!, lang }));
        expect(html).toContain('data-sub-area="scales"');
        expect(html).not.toMatch(ZERO);
        if (items === SCALES3) expect(html).toMatch(lang === 'he' ? /רמה \d/ : /Level \d/);
        else expect(html).toContain(lang === 'he' ? 'התחלתם' : 'Started');
        expect(html).toContain(lang === 'he' ? 'עוד לא התחלתם' : 'Not started yet');
      }
    }
  });

  it('one layer: the Skill map no longer counts family stars for the areas', () => {
    const src = readFileSync(new URL('../src/ui/SkillMap.tsx', import.meta.url), 'utf8');
    expect(src).not.toMatch(/data-fam-done|data-fam-begun/);
    expect(src).toMatch(/<SubAreaRows subs=\{a\.subs\}/);
  });
});
