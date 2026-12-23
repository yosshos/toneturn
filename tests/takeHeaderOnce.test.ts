// Owner 2026-12-23: the take header named the exercise twice ("G major: triads…" and "Now: G major: triads…, ♩34"). In the take frame
// the announcement keeps only what the name and the tempo control do not say; its geometry is played in e2e/takeHeader.spec.ts.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { namedOnce } from '../src/ui/coachBar';

describe('the exercise is named once in the take header', () => {
  const T = 'G major: triads on every degree, arpeggiated';
  it('nothing is left of a plain announcement, in both languages', () => {
    expect(namedOnce(`Now: ${T}, ♩34.`, T)).toEqual({ before: '', name: `Now: ${T}, ♩34.`, after: '' });
    const he = 'G מז׳ור: משולשים על כל דרגה, בארפג׳יו';
    expect(namedOnce(`עכשיו: ${he}, ⁦♩34⁩.`, he)).toMatchObject({ before: '', after: '' });
    expect(namedOnce(`עכשיו: ${he}, ♩34.`, he)).toMatchObject({ before: '', after: '' });
  });
  it('what the name does not say stays', () => {
    expect(namedOnce(`Let’s try something harder. Now: ${T}, ♩34.`, T)).toMatchObject({ before: 'Let’s try something harder.', after: '' });
    expect(namedOnce(`Now: ${T}, ♩34, click on 2 and 4.`, T)).toMatchObject({ before: '', after: 'click on 2 and 4.' });
    expect(namedOnce(`Now: ${T}, in free time.`, T)).toMatchObject({ before: '', after: 'in free time.' });
    expect(namedOnce(`Now: ${T}, ♩34. A new shape: slower first.`, T)).toMatchObject({ after: 'A new shape: slower first.' });
  });
  it('a line that does not name it is left as it is', () => {
    expect(namedOnce('Both hands, two octaves. ♩60', T)).toBeNull();
    expect(namedOnce('x', '')).toBeNull();
  });
  it('wiring: one row on a wide screen; the result and its offers are the strip under the score', () => {
    const css = readFileSync('src/kit.css', 'utf8');
    expect(css).toMatch(/\[data-taking\] \.drill-run\.coach-run > \.coach-bar \{[^}]*flex-wrap: nowrap/);
    expect(css).toMatch(/\.coach-key \{[^}]*text-overflow: ellipsis/);
    const d = readFileSync('src/ui/Drills.tsx', 'utf8');
    // (the take on the staff, and the next one announced: the same strip under both)
    expect(d.match(/\{strip\}/g)).toHaveLength(2);
    expect(d).toMatch(/const barText = cLine \? '' :/);
  });
});
