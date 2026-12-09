import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FSI, isoMeta, PDI } from '../src/engine/drills/isoLatin';
import { questionBadge } from '../src/game/content';
import type { Question } from '../src/engine/lesson';

// Owner 2026-12-09: the Hebrew rhythm-read meta line read "תיבות BPM · 3 54 · 4/4" — the digits of one "·" part joined
// the Latin run of the next and the order scrambled. A Hebrew meta line keeps every Latin run (and every part with no
// Hebrew in it: a meter, a tempo) inside an isolate.

/** The line with its isolated runs removed: what the bidi algorithm still orders as one paragraph. */
const outside = (s: string) => s.replace(new RegExp(`${FSI}[^${PDI}]*${PDI}`, 'g'), '');

describe('isoMeta', () => {
  it('isolates each part without Hebrew, and Latin runs inside Hebrew parts', () => {
    const s = isoMeta('4/4 · 54 BPM · 3 תיבות');
    expect(s).toBe(`${FSI}4/4${PDI} · ${FSI}54 BPM${PDI} · 3 תיבות`);
    expect(outside(s)).not.toMatch(/[A-Za-z]/);
    expect(outside(isoMeta('סולם מ־C · עולה'))).not.toMatch(/[A-Za-z]/);
  });
  it('leaves a part already isolated alone', () => {
    const s = `${FSI}C${PDI} · ♩ 60`;
    expect(isoMeta(s)).toBe(`${FSI}C${PDI} · ${FSI}♩ 60${PDI}`);
  });
});

describe('questionBadge in Hebrew', () => {
  const rr = (meter: string | undefined, swing = false) =>
    ({ kind: 'rhythm-read', bpm: 54, rhythm: { meter, swing, bars: 3, beatsPerBar: 4, cells: [] } }) as unknown as Question;
  for (const [m, sw] of [[undefined, false], ['3/4', false], ['4/4', true], ['6/8', false]] as const) {
    it(`rhythm-read ${m ?? '4/4'}${sw ? ' swing' : ''}: no Latin or tempo digits outside an isolate`, () => {
      const t = questionBadge(rr(m, sw), 'he', 'letter').text;
      expect(outside(t)).not.toMatch(/[A-Za-z]/);
      // the only digits left in the paragraph are the bar count beside its Hebrew word
      expect(outside(t).replace(/\d+ תיבות?/, '')).not.toMatch(/\d/);
    });
  }
  it('English stays plain text', () => {
    expect(questionBadge(rr('4/4'), 'en', 'letter').text).toBe('4/4 · 54 BPM · 3 bars');
  });
});

// The sweep: a UI line that joins parts with "·" and shows "BPM" must isolate it (a <bdi>, <Tempo>, <BidiText> or
// isoMeta). Comments and English-only literals (en:) are not lines on screen in Hebrew.
describe('sweep: BPM in a "·" line is isolated', () => {
  const files: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.tsx?$/.test(f)) files.push(p);
    }
  };
  walk('src/ui');
  walk('src/game');
  it('no bare BPM beside a middle dot', () => {
    const bad: string[] = [];
    for (const f of files) {
      readFileSync(f, 'utf8')
        .split(/\r?\n/)
        .forEach((line, i) => {
          const code = line.replace(/^\s*(\/\/|\*|\/\*).*/, '');
          if (!code.includes('·') || !/(?<!\{)\bBPM\b(?!\})/.test(code)) return;
          if (/<bdi|<Tempo|BidiText|isoMeta|aria-label|en: '[^']*BPM/.test(code)) return;
          bad.push(`${f}:${i + 1}`);
        });
    }
    // content.ts builds the rhythm meta in both languages; questionBadge isolates its Hebrew form (tested above)
    expect(bad.filter((b) => !/content\.ts/.test(b))).toEqual([]);
  });
});
