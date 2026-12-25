// SPEC-LH-FOUNDATIONS: every Hebrew title of the new steps (the step's own and each item's, in C and in G♭) holds its
// Latin and number tokens (a key, "1-7-10", "ii–V–I", a voicing name) in isolates, one token per isolate (never a list),
// as <BidiText> renders them: each FSI run is a <bdi>.
import { describe, expect, it } from 'vitest';
import { families } from '../src/engine/drills/plan';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { generate, LF2_BUILT, LF_STEPS, type SpecTemplate } from '../src/engine/drills/generate';
import { needName, needsLine } from '../src/engine/needs';
import { BidiText } from '../src/ui/BidiText';
import type { DrillSpec } from '../src/engine/drills/types';

const NEW = [
  ...[65, 66, 67, 68, 69].map((n) => `k-sharm-${n}`), 'voicings-18', 'k-cadlib-42', ...[21, 22, 23, 24, 25].map((n) => `k-tex-${n}`),
  'k-comp-9', 'k-comp-10', 'k-pop-7', 'k-brazil-15', 'k-montuno-40', ...[30, 31, 32, 33, 34].map((n) => `k-montuno-${n}`), 'k-harrisline-37',
  // v0.2
  ...LF2_BUILT,
];
const LEVELS = new Map(families('piano').flatMap((f) => f.levels).map((l) => [l.id, l]));

/** The problems in one Hebrew string: a Latin letter or digit outside an isolate, an isolate that holds a list. */
export function bidiProblems(he: string): string[] {
  const out: string[] = [];
  const bare = he.replace(/[⁦⁧⁨][^⁩]*⁩/g, ' ');
  const m = bare.match(/[A-Za-z0-9♭♯]+/g);
  if (m) out.push(`bare: ${m.join(' ')}`);
  for (const [, run] of he.matchAll(/[⁦⁧⁨]([^⁩]*)⁩/g)) if (/ · |, | ו[־-]?/.test(run)) out.push(`list in one isolate: ${run}`);
  return out;
}
/** As rendered: <BidiText> markup with every <bdi> taken out leaves no Latin letter or digit. */
const renderedBare = (he: string): string[] =>
  renderToStaticMarkup(createElement(BidiText, { text: he })).replace(/<bdi[^>]*>[^<]*<\/bdi>/g, ' ').replace(/&[#\w]+;/g, ' ').match(/[A-Za-z0-9♭♯]+/g) ?? [];

describe('LH foundations v0.2 §14.5: the Needs line', () => {
  it('names at most two steps, then "and N more"; the level number isolated; no isolate holds a list', () => {
    const none = () => false;
    const one = needsLine('k-lh-3', none)!;
    expect(one.en.startsWith('Needs: ')).toBe(true);
    expect(one.he.startsWith('צריך: ')).toBe(true);
    expect(needName('k-sharm-71')).toEqual({ en: 'Two-note shells in the left hand (Building chords · Level 1)', he: 'שלדים בשני צלילים ביד שמאל (⁨Building chords⁩ · רמה ⁨1⁩)' });
    // a step with many prerequisites: two names and the rest counted
    const many = needsLine('k-harm-8', none)!;
    expect(many.en).toMatch(/ and \d+ more$/);
    expect(many.he).toMatch(/ ועוד ⁨\d+⁩$/);
    expect(bidiProblems(many.he)).toEqual([]);
    // all clean: no line (never a count of what is missing)
    expect(needsLine('k-lh-3', () => true)).toBeNull();
  });

  it('no discouraging zero: a first-level step is named by its area, never "Level 0" (every step with a Needs line)', async () => {
    const { NEEDS } = await import('../src/engine/needs.gen');
    for (const id of Object.keys(NEEDS)) {
      const l = needsLine(id, () => false);
      if (!l) continue;
      expect(l.en, id).not.toMatch(/Level 0\b/);
      expect(l.he, id).not.toMatch(/רמה \u2068?0/);
    }
  });
});

describe('LH foundations: Hebrew titles isolate every Latin and number token', () => {
  it('the helper flags a bare token and a list', () => {
    expect(bidiProblems('ואז 1-7-10 לאורך ii–V–I')).toHaveLength(1);
    expect(bidiProblems('ואז ⁨1-7-10⁩ ב־⁨ii–V–I⁩')).toEqual([]);
    expect(bidiProblems('⁨C · F⁩')).toHaveLength(1);
  });
  it('the list is the catalogue\'s LF_STEPS', () => expect([...LF_STEPS].sort()).toEqual([...NEW].sort()));
  for (const id of NEW)
    it(id, () => {
      const lv = LEVELS.get(id);
      expect(lv, id).toBeTruthy();
      const bad: string[] = [];
      for (const p of bidiProblems(lv!.title.he)) bad.push(`${id} step title: ${p} | ${lv!.title.he}`);
      for (const sp of lv!.specs as SpecTemplate[])
        for (const key of [0, 6]) {
          const d = generate({ ...sp, key } as DrillSpec);
          for (const p of bidiProblems(d.title.he)) bad.push(`${d.itemId}: ${p} | ${d.title.he}`);
          const r = renderedBare(d.title.he);
          if (r.length) bad.push(`${d.itemId} rendered outside <bdi>: ${r.join(' ')}`);
        }
      expect([...new Set(bad)].slice(0, 6)).toEqual([]);
    });
});
