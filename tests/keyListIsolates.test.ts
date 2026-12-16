// Principle sweep (owner 2026-12-16, Progress > Skills, Hebrew "F ,G ,C Bass"): on every skill-map area row the line of
// what is left names each English sub-area and each key in an isolate of its own, never a list or a separator inside one
// isolate, and a Hebrew line joins Latin names with " · " (a comma between two Latin isolates in a right-to-left line lands
// on the wrong side of its key). Shared path: src/ui/keyNames.tsx (KeyNames), used by GapLine, KeysLeftLine, KeysDoneLine
// and the By-key lines.
import { describe, expect, it } from 'vitest';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import '../src/engine/topics';
import { areaBar } from '../src/engine/practice/levelBar';
import { SUB_AREA } from '../src/engine/subAreas';
import { GapLine } from '../src/ui/LevelBar';
import { KeysDoneLine, KeysLeftLine } from '../src/ui/AreaProgress';
import { KeyNames } from '../src/ui/keyNames';
import type { KeyRef } from '../src/engine/practice/keySets';
import type { AreaKeys } from '../src/engine/progressView';

const AREAS = [...new Set(Object.values(SUB_AREA).map((s) => s.area))];
const isolates = (html: string): string[] => [...html.matchAll(/<bdi\b[^>]*>([\s\S]*?)<\/bdi>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
const keys = (...pcs: number[]): KeyRef[] => pcs.map((pc) => ({ pc, minor: false }));

/** Faults of one rendered line: an isolate holding a separator, or (Hebrew) a comma sitting between two isolates. */
function faults(html: string, lang: 'he' | 'en'): string[] {
  const out = isolates(html).filter((t) => /, | · |[,;]/.test(t)).map((t) => `isolate holds a list or separator: "${t}"`);
  if (lang === 'he' && /<\/bdi>,\s*<bdi/.test(html)) out.push('a comma between two isolates in a Hebrew line');
  return out;
}

describe('latin names in a line: one isolate each, the separator outside', () => {
  it('KeyNames: Hebrew " · ", English ", ", the overflow as "ועוד n" / "+n" outside the isolates', () => {
    const names = ['C', 'G', 'F', 'Bb', 'Eb'];
    const he = renderToStaticMarkup(h(KeyNames, { names, lang: 'he', max: 4 }));
    expect(he.replace(/<[^>]+>/g, '')).toBe('C · G · F · Bb ועוד 1');
    expect(isolates(he)).toEqual(['C', 'G', 'F', 'Bb', '1']);
    const en = renderToStaticMarkup(h(KeyNames, { names, lang: 'en', max: 4 }));
    expect(en.replace(/<[^>]+>/g, '')).toBe('C, G, F, Bb +1');
    expect(isolates(en)).toEqual(['C', 'G', 'F', 'Bb']);
  });

  it('GapLine: every area at every next level, Hebrew and English', () => {
    let seen = 0;
    for (const area of AREAS) {
      for (let next = 1; next <= 8; next++) {
        const bar = areaBar({ area, level: next - 1 || null, next, learner: { passes: [], now: Date.UTC(2026, 11, 1) } });
        for (const lang of ['he', 'en'] as const) {
          const html = renderToStaticMarkup(h(GapLine, { bar, lang, max: 99 }));
          if (!html) continue;
          seen++;
          expect(faults(html, lang), `${area} L${next} ${lang}`).toEqual([]);
        }
      }
    }
    expect(seen).toBeGreaterThan(40);
  });

  it('the keys lines of an area row (left, fading, per hand, already done)', () => {
    const k = {
      level: 4,
      left: { level: 4, left: 5, fading: 2, subs: [{ sub: 'scales', left: keys(6, 8, 11, 4, 9), fading: keys(3, 10), hand: { '8': 'L', '11': 'R' } }, { sub: 'build', left: keys(0, 7, 5), fading: [] }] },
      done: [{ sub: 'scales', keys: keys(4, 3).map((key) => ({ key, extra: false })) }],
    } as unknown as AreaKeys;
    for (const lang of ['he', 'en'] as const) {
      const html = renderToStaticMarkup(h('p', null, h(KeysLeftLine, { k, lang }), h(KeysDoneLine, { k, lang })));
      expect(isolates(html).length).toBeGreaterThan(8);
      expect(faults(html, lang), lang).toEqual([]);
    }
  });
});
