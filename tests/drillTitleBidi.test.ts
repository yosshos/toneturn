// A standard's chart drill in Hebrew (the take screen's header and its "לנגן:" line): the tune title, the form label's
// Latin part, the key and every Latin voicing name each its own <bdi>; no nested parentheses; no isolate holds a "·" list
// (docs/mt-shots/rep2-solotake-he-390.png, 2026-12-17). Rendered with the screens' own BidiText.
import { describe, expect, it } from 'vitest';
import '../src/engine/topics';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { generate } from '../src/engine/drills/generate';
import { taskBriefOf } from '../src/engine/drills/taskBrief';
import { BidiText } from '../src/ui/BidiText';
import { planRoleTake } from '../src/engine/tuneRoleTakes';
import { standardById } from '../src/engine/standardsLib';
import type { StandardRecord } from '../src/content/standards/schema';

const render = (text: string) => renderToStaticMarkup(createElement(BidiText, { text }));
const bdis = (html: string) => [...html.matchAll(/<bdi[^>]*>([^<]*)<\/bdi>/g)].map((m) => m[1]);
/** The text outside every isolate. */
const outside = (html: string) => html.replace(/<bdi[^>]*>[^<]*<\/bdi>/g, '¤').replace(/<[^>]+>/g, '');

describe('a standard\'s chart drill title in Hebrew', () => {
  // What Is This Thing Called Love? in G, rootless voicings in reverse Charleston, the melody in the RH (a Solo take)
  const d = generate({ family: 'voicings', kind: 'chart~std:what-is-this-thing-called-love~rootless~reverse~head~form', key: 7, hands: 'RL' });
  const header = render(d.title.he);
  const play = render(taskBriefOf(d).what.he);
  for (const [name, html] of [['the header', header], ['the instruction line', play]] as const)
    it(`${name}: the title, AABA, the key and A/B each in its own isolate; one pair of parentheses; no isolate over a list`, () => {
      const b = bdis(html);
      expect(b).toEqual(expect.arrayContaining(['What Is This Thing Called Love?', 'AABA', 'G', 'A/B']));
      expect(b.filter((t) => t.includes('·') || t.includes(','))).toEqual([]);
      const out = outside(html);
      expect(out).toContain('(כל הצורה, ¤)');
      expect(out).not.toMatch(/\(\s*[^()]*\([^()]*\)\s*\)/);
      expect(out).not.toMatch(/[A-Za-z]/); // no Latin outside an isolate
    });
  it('English is unchanged: the title and the form label as written', () => {
    expect(d.title.en.startsWith('What Is This Thing Called Love? (Whole form (AABA)) · G')).toBe(true);
  });
  it('the tune Role takes on the improvisation stages: the tune title and the key isolated', () => {
    const rec = standardById('so-what') as StandardRecord;
    const p = planRoleTake({ rec, role: 'improvise', keyPc: 2, W: 5, improvLevel: 5 })!;
    const h = render(p.drill.title.he);
    expect(bdis(h)).toEqual(expect.arrayContaining([rec.title.en]));
    expect(outside(h)).not.toMatch(/[A-Za-z]/);
  });
});
